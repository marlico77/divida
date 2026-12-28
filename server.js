import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash, randomBytes, randomUUID, createCipheriv, createDecipheriv } from 'node:crypto';
import { openDatabase } from './src/database.js';
import { pixKeyError } from './public/pix-validation.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
const DATA = path.join(ROOT, 'data');
fs.mkdirSync(DATA, { recursive: true, mode: 0o700 });

function encryptionKey() {
  const supplied = process.env.DIVIDA_ENCRYPTION_KEY;
  if (supplied) {
    if (!/^[0-9a-f]{64}$/i.test(supplied)) throw new Error('DIVIDA_ENCRYPTION_KEY precisa ter exatamente 64 caracteres hexadecimais.');
    return Buffer.from(supplied, 'hex');
  }
  if (process.env.NODE_ENV === 'production') throw new Error('Defina DIVIDA_ENCRYPTION_KEY antes de iniciar em producao.');
  const keyPath = path.join(DATA, '.encryption-key');
  try { return Buffer.from(fs.readFileSync(keyPath, 'utf8').trim(), 'hex'); }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    const key = randomBytes(32);
    try {
      const fd = fs.openSync(keyPath, 'wx', 0o600);
      fs.writeFileSync(fd, key.toString('hex'));
      fs.closeSync(fd);
      return key;
    } catch (writeError) {
      if (writeError.code !== 'EEXIST') throw writeError;
      return Buffer.from(fs.readFileSync(keyPath, 'utf8').trim(), 'hex');
    }
  }
}
const DATA_KEY = encryptionKey();
let db;
const dbReady = openDatabase(ROOT).then((instance) => {
  db = instance;
  return instance;
});
dbReady.catch((error) => {
  console.error('Erro ao iniciar banco de dados:', error);
  process.exit(1);
});

const categories = new Set(['Mercado', 'Alimentação', 'Transporte', 'Hospedagem', 'Lazer', 'Outros']);
const keyTypes = new Set(['CPF', 'CNPJ', 'Celular', 'E-mail', 'Aleatória']);
const now = () => new Date().toISOString();
const digest = (value) => createHash('sha256').update(value).digest('hex');
const newToken = (length = 32) => randomBytes(length).toString('base64url');
const inviteCode = () => randomBytes(9).toString('hex').toUpperCase();
const requestIsHttps = (req) => Boolean(req.socket.encrypted) || (process.env.TRUST_PROXY === '1' && String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase() === 'https');
const clampText = (value, min, max, label) => {
  if (typeof value !== 'string') throw httpError(400, `${label} e obrigatorio.`);
  const result = value.trim();
  if (result.length < min || result.length > max) throw httpError(400, `${label} precisa ter de ${min} a ${max} caracteres.`);
  return result;
};
function httpError(status, message) { const error = new Error(message); error.status = status; return error; }
function encrypt(value) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', DATA_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return `v1.${iv.toString('base64url')}.${cipher.getAuthTag().toString('base64url')}.${encrypted.toString('base64url')}`;
}
function decrypt(value) {
  const [version, iv, tag, data] = value.split('.');
  if (version !== 'v1' || !iv || !tag || !data) throw new Error('Registro Pix criptografado invalido.');
  const decipher = createDecipheriv('aes-256-gcm', DATA_KEY, Buffer.from(iv, 'base64url'));
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64url')), decipher.final()]).toString('utf8');
}
const transact = (callback) => db.transact(callback);

const ipWindows = new Map();
function clientIp(req) {
  if (process.env.TRUST_PROXY === '1') {
    const cf = req.headers['cf-connecting-ip'];
    if (typeof cf === 'string' && cf.trim()) return cf.trim();
    const xff = req.headers['x-forwarded-for'];
    if (typeof xff === 'string' && xff.trim()) return xff.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'local';
}
function rateLimit(req, key, max = 30) {
  const time = Date.now();
  const ip = clientIp(req);
  const bucketKey = `${ip}:${key}`;
  let bucket = ipWindows.get(bucketKey);
  if (!bucket || time - bucket.start > 60_000) bucket = { start: time, count: 0 };
  bucket.count += 1;
  ipWindows.set(bucketKey, bucket);
  if (bucket.count > max) throw httpError(429, 'Muitas tentativas. Aguarde um minuto e tente novamente.');
  if (ipWindows.size > 2000) for (const [id, item] of ipWindows) if (time - item.start > 120_000) ipWindows.delete(id);
}
function cookies(req) {
  const result = {};
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) { const key = part.slice(0, i).trim(); try { result[key] = decodeURIComponent(part.slice(i + 1).trim()); } catch { /* malformed cookie */ } }
  }
  return result;
}
function setSessionCookie(req, res, token, previousName = '') {
  const secure = requestIsHttps(req) ? '; Secure' : '';
  const headers = [`divida_sid=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${secure}`];
  if (previousName && previousName !== 'divida_sid' && /^[A-Za-z0-9_-]+$/.test(previousName))
    headers.push(`${previousName}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`);
  res.setHeader('Set-Cookie', headers);
}
async function readSession(req, res) {
  const jar = cookies(req);
  const candidates = [['divida_sid', jar.divida_sid], ...Object.entries(jar).filter(([name]) => name !== 'divida_sid')];
  for (const [name, token] of candidates) {
    if (!token || token.length > 128) continue;
    const hash = digest(token);
    const row = await db.prepare('SELECT token_hash FROM device_sessions WHERE token_hash = ? AND expires_at > ?').get(hash, now());
    if (!row) continue;
    if (name !== 'divida_sid' && res) setSessionCookie(req, res, token, name);
    return { hash };
  }
  return null;
}
async function ensureSession(req, res) {
  const old = await readSession(req, res);
  if (old) return old;
  const token = newToken();
  const hash = digest(token);
  const timestamp = now();
  await db.prepare('INSERT INTO device_sessions (token_hash, created_at, expires_at) VALUES (?,?,?)').run(hash, timestamp, new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString());
  setSessionCookie(req, res, token);
  return { hash };
}
async function requireDevice(req, res) {
  const session = await readSession(req, res);
  if (!session) throw httpError(401, 'Sua sessão não está disponível. Entre no grupo novamente pelo convite.');
  return session;
}
async function requireMember(session, groupId) {
  const member = await db.prepare(`SELECT p.id, p.name, p.role, p.group_id AS groupId
    FROM device_participants dp JOIN participants p ON p.id = dp.participant_id
    JOIN groups g ON g.id = p.group_id
    WHERE dp.device_token_hash = ? AND p.group_id = ? AND g.archived_at IS NULL`).get(session.hash, groupId);
  if (!member) throw httpError(403, 'Este dispositivo não tem acesso a esse grupo.');
  return member;
}
function requireAdmin(member) { if (member.role !== 'admin') throw httpError(403, 'Somente o administrador pode fazer isso.'); }
function isSameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  const host = req.headers.host;
  const protocol = requestIsHttps(req) ? 'https:' : 'http:';
  try { return new URL(origin).host === host && new URL(origin).protocol === protocol; }
  catch { return false; }
}
async function readJson(req) {
  const type = req.headers['content-type'] || '';
  if (!type.toLowerCase().startsWith('application/json')) throw httpError(415, 'Envie os dados como application/json.');
  const chunks = []; let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 64 * 1024) throw httpError(413, 'A requisição excede o tamanho permitido.');
    chunks.push(chunk);
  }
  try { const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8')); if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') throw new Error(); return parsed; }
  catch { throw httpError(400, 'Os dados enviados não formam um JSON válido.'); }
}
function json(res, status, body) {
  const encoded = Buffer.from(JSON.stringify(body));
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': encoded.length, 'Cache-Control': 'no-store' });
  res.end(encoded);
}
function buildSettlement(participants, expenses) {
  const balances = new Map(participants.map((person) => [person.id, { paidCents: 0, dueCents: 0, balanceCents: 0 }]));
  let totalCents = 0;
  for (const expense of expenses) {
    const payer = balances.get(expense.payerId);
    if (!payer) continue;
    payer.paidCents += expense.amountCents;
    totalCents += expense.amountCents;
    const shares = [...expense.shares].filter((share) => balances.has(share.participantId)).sort((a, b) => a.participantId.localeCompare(b.participantId));
    if (!shares.length) continue;
    const base = Math.floor(expense.amountCents / shares.length);
    const remainder = expense.amountCents % shares.length;
    shares.forEach((share, index) => { balances.get(share.participantId).dueCents += base + (index < remainder ? 1 : 0); });
  }
  for (const balance of balances.values()) balance.balanceCents = balance.paidCents - balance.dueCents;
  const debtors = participants.filter((p) => balances.get(p.id).balanceCents < 0)
    .map((p) => ({ id: p.id, remaining: -balances.get(p.id).balanceCents }))
    .sort((a, b) => b.remaining - a.remaining || a.id.localeCompare(b.id));
  const creditors = participants.filter((p) => balances.get(p.id).balanceCents > 0)
    .map((p) => ({ id: p.id, remaining: balances.get(p.id).balanceCents }))
    .sort((a, b) => b.remaining - a.remaining || a.id.localeCompare(b.id));
  const transfers = []; let debtor = 0; let creditor = 0;
  while (debtor < debtors.length && creditor < creditors.length) {
    const amountCents = Math.min(debtors[debtor].remaining, creditors[creditor].remaining);
    transfers.push({ fromId: debtors[debtor].id, toId: creditors[creditor].id, amountCents });
    debtors[debtor].remaining -= amountCents;
    creditors[creditor].remaining -= amountCents;
    if (debtors[debtor].remaining === 0) debtor += 1;
    if (creditors[creditor].remaining === 0) creditor += 1;
  }
  return { totalCents, balances: Object.fromEntries(balances), transfers };
}
async function groupDetail(groupId, current) {
  const group = await db.prepare('SELECT id, name, created_at AS createdAt FROM groups WHERE id = ? AND archived_at IS NULL').get(groupId);
  if (!group) throw httpError(404, 'Grupo não encontrado.');
  const participants = (await db.prepare(`SELECT p.id, p.name, p.role, p.created_at AS createdAt,
    EXISTS(SELECT 1 FROM pix_details px WHERE px.participant_id = p.id) AS hasPix
    FROM participants p WHERE p.group_id = ? ORDER BY p.created_at, p.id`).all(groupId))
    .map((person) => ({ ...person, hasPix: Boolean(person.hasPix) }));
  const rawExpenses = await db.prepare(`SELECT e.id, e.payer_id AS payerId, e.created_by AS createdBy,
    e.description, e.category, e.amount_cents AS amountCents, e.expense_date AS date,
    e.created_at AS createdAt, e.updated_at AS updatedAt
    FROM expenses e WHERE e.group_id = ? ORDER BY e.expense_date DESC, e.created_at DESC`).all(groupId);
  const shares = await db.prepare(`SELECT s.expense_id AS expenseId, s.participant_id AS participantId, s.share_cents AS shareCents
    FROM expense_shares s JOIN expenses e ON e.id = s.expense_id WHERE e.group_id = ?`).all(groupId);
  const sharesByExpense = new Map();
  for (const share of shares) {
    if (!sharesByExpense.has(share.expenseId)) sharesByExpense.set(share.expenseId, []);
    sharesByExpense.get(share.expenseId).push(share);
  }
  const expenses = rawExpenses.map((expense) => ({ ...expense, shares: sharesByExpense.get(expense.id) || [] }));
  const settlement = buildSettlement(participants, expenses);
  return { ...group, currentParticipantId: current.id, currentParticipantName: current.name, role: current.role,
    participants: participants.map((person) => ({ ...person, ...settlement.balances[person.id] })),
    expenses: expenses.slice(0, 100), ...settlement };
}
async function makeInvite(groupId, creatorId) {
  const code = inviteCode();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  await db.prepare('INSERT INTO invites (code_hash, group_id, created_by, expires_at, created_at) VALUES (?,?,?,?,?)')
    .run(digest(code), groupId, creatorId, expiresAt, now());
  return { code, expiresAt };
}
async function parseExpense(body, groupId) {
  const description = clampText(body.description, 1, 120, 'A descrição');
  const category = clampText(body.category, 1, 32, 'A categoria');
  if (!categories.has(category)) throw httpError(400, 'Escolha uma categoria válida.');
  const amountCents = body.amountCents;
  if (!Number.isSafeInteger(amountCents) || amountCents < 1 || amountCents > 100_000_000_000) throw httpError(400, 'Informe um valor em centavos válido.');
  if (typeof body.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.date) || Number.isNaN(Date.parse(`${body.date}T00:00:00.000Z`)) || new Date(`${body.date}T00:00:00.000Z`).toISOString().slice(0, 10) !== body.date) throw httpError(400, 'Informe uma data válida.');
  const payerId = typeof body.payerId === 'string' ? body.payerId : '';
  const participantIds = Array.isArray(body.participantIds) ? [...new Set(body.participantIds.filter((id) => typeof id === 'string'))] : [];
  if (!payerId || participantIds.length < 1 || participantIds.length > 100) throw httpError(400, 'Selecione quem pagou e pelo menos uma pessoa para dividir.');
  const valid = (await db.prepare('SELECT id FROM participants WHERE group_id = ? AND id IN (' + [...new Set([payerId, ...participantIds])].map(() => '?').join(',') + ')')
    .all(groupId, ...new Set([payerId, ...participantIds]))).map((row) => row.id);
  if (valid.length !== new Set([payerId, ...participantIds]).size) throw httpError(400, 'Uma das pessoas selecionadas não pertence a este grupo.');
  participantIds.sort((a, b) => a.localeCompare(b));
  const base = Math.floor(amountCents / participantIds.length);
  const remainder = amountCents % participantIds.length;
  return { description, category, amountCents, date: body.date, payerId,
    shares: participantIds.map((participantId, index) => ({ participantId, shareCents: base + (index < remainder ? 1 : 0) })) };
}

async function handleApi(req, res, url) {
  const method = req.method || 'GET';
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && !isSameOrigin(req)) throw httpError(403, 'Origem não autorizada.');
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) rateLimit(req, 'writes', 120);
  const parts = url.pathname.split('/').filter(Boolean).map((part) => decodeURIComponent(part));
  const body = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) ? await readJson(req) : {};
  const session = method === 'POST' && ['/api/groups', '/api/invites/join', '/api/invites/resolve'].includes(url.pathname) ? null : await requireDevice(req, res);

  if (method === 'GET' && url.pathname === '/api/session') {
    const groups = await db.prepare(`SELECT g.id, g.name, g.created_at AS createdAt, p.id AS participantId, p.name AS participantName, p.role,
      (SELECT COUNT(*) FROM participants countp WHERE countp.group_id = g.id) AS participantCount,
      (SELECT COALESCE(SUM(e.amount_cents), 0) FROM expenses e WHERE e.group_id = g.id) AS totalCents
      FROM device_participants dp JOIN participants p ON p.id = dp.participant_id
      JOIN groups g ON g.id = p.group_id
      WHERE dp.device_token_hash = ? AND g.archived_at IS NULL
      ORDER BY g.created_at DESC`).all(session.hash);
    return json(res, 200, { groups });
  }
  if (method === 'POST' && url.pathname === '/api/groups') {
    const name = clampText(body.name, 2, 80, 'O nome do grupo');
    const participantName = clampText(body.participantName, 1, 60, 'Seu nome');
    const device = await ensureSession(req, res);
    const groupId = randomUUID(); const participantId = randomUUID(); const timestamp = now();
    const invite = await transact(async () => {
      await db.prepare('INSERT INTO groups (id, name, created_at) VALUES (?,?,?)').run(groupId, name, timestamp);
      await db.prepare('INSERT INTO participants (id, group_id, name, role, created_at) VALUES (?,?,?,\'admin\',?)').run(participantId, groupId, participantName, timestamp);
      await db.prepare('INSERT INTO device_participants (device_token_hash, participant_id) VALUES (?,?)').run(device.hash, participantId);
      return await makeInvite(groupId, participantId);
    });
    return json(res, 201, { group: await groupDetail(groupId, { id: participantId, name: participantName, role: 'admin' }), invite });
  }
  if (method === 'POST' && url.pathname === '/api/invites/resolve') {
    rateLimit(req, 'invite-resolve', 25);
    const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
    if (!/^[A-F0-9]{18}$/.test(code)) throw httpError(404, 'Convite inválido ou expirado.');
    const invite = await db.prepare(`SELECT i.group_id AS groupId, g.name,
      (SELECT COUNT(*) FROM participants p WHERE p.group_id = g.id) AS participantCount
      FROM invites i JOIN groups g ON g.id = i.group_id
      WHERE i.code_hash = ? AND i.expires_at > ? AND i.revoked_at IS NULL AND g.archived_at IS NULL`).get(digest(code), now());
    if (!invite) throw httpError(404, 'Convite inválido ou expirado.');
    return json(res, 200, { invite });
  }
  if (method === 'POST' && url.pathname === '/api/invites/join') {
    rateLimit(req, 'invite-join', 12);
    const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
    const participantName = clampText(body.name, 1, 60, 'Seu nome');
    if (!/^[A-F0-9]{18}$/.test(code)) throw httpError(404, 'Convite inválido ou expirado.');
    const invite = await db.prepare(`SELECT i.group_id AS groupId FROM invites i JOIN groups g ON g.id = i.group_id
      WHERE i.code_hash = ? AND i.expires_at > ? AND i.revoked_at IS NULL AND g.archived_at IS NULL`).get(digest(code), now());
    if (!invite) throw httpError(404, 'Convite inválido ou expirado.');
    const device = await ensureSession(req, res);
    const existingParticipant = await db.prepare(`SELECT p.id, p.name FROM device_participants dp
      JOIN participants p ON p.id = dp.participant_id WHERE dp.device_token_hash = ? AND p.group_id = ?`)
      .get(device.hash, invite.groupId);
    if (existingParticipant) throw httpError(409, `Este dispositivo já participa do grupo como ${existingParticipant.name}.`);
    const participantId = randomUUID();
    const group = await transact(async () => {
      await db.prepare('INSERT INTO participants (id, group_id, name, role, created_at) VALUES (?,?,?,\'member\',?)').run(participantId, invite.groupId, participantName, now());
      await db.prepare('INSERT INTO device_participants (device_token_hash, participant_id) VALUES (?,?)').run(device.hash, participantId);
      return await groupDetail(invite.groupId, { id: participantId, name: participantName, role: 'member' });
    });
    return json(res, 201, { group });
  }
  if (parts[0] !== 'api' || parts[1] !== 'groups' || !parts[2]) throw httpError(404, 'Rota não encontrada.');
  const groupId = parts[2];
  const member = await requireMember(session, groupId);

  if (method === 'GET' && parts.length === 3) return json(res, 200, { group: await groupDetail(groupId, member) });
  if (method === 'POST' && parts.length === 4 && parts[3] === 'invites') {
    requireAdmin(member);
    const invite = await transact(async () => {
      const active = await db.prepare('SELECT code_hash FROM invites WHERE group_id = ? AND revoked_at IS NULL AND expires_at > ? ORDER BY created_at').all(groupId, now());
      if (active.length >= 5) await db.prepare('UPDATE invites SET revoked_at = ? WHERE code_hash = ?').run(now(), active[0].code_hash);
      return await makeInvite(groupId, member.id);
    });
    return json(res, 201, { invite });
  }
  if (method === 'PATCH' && parts.length === 4 && parts[3] === 'profile') {
    const name = clampText(body.name, 1, 60, 'Seu nome');
    await db.prepare('UPDATE participants SET name = ? WHERE id = ? AND group_id = ?').run(name, member.id, groupId);
    return json(res, 200, { participant: { id: member.id, name } });
  }
  if (method === 'POST' && parts.length === 4 && parts[3] === 'expenses') {
    const expense = await parseExpense(body, groupId); const id = randomUUID(); const timestamp = now();
    await transact(async () => {
      await db.prepare(`INSERT INTO expenses (id, group_id, payer_id, created_by, description, category, amount_cents, expense_date, created_at, updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?)`).run(id, groupId, expense.payerId, member.id, expense.description, expense.category, expense.amountCents, expense.date, timestamp, timestamp);
      const insertShare = await db.prepare('INSERT INTO expense_shares (expense_id, participant_id, share_cents) VALUES (?,?,?)');
      for (const share of expense.shares) await insertShare.run(id, share.participantId, share.shareCents);
    });
    return json(res, 201, { expense: { id, ...expense } });
  }
  if (parts[3] === 'expenses' && parts.length === 5 && method === 'PATCH') {
    const expenseId = parts[4];
    const existing = await db.prepare('SELECT id, created_by AS createdBy FROM expenses WHERE id = ? AND group_id = ?').get(expenseId, groupId);
    if (!existing) throw httpError(404, 'Despesa não encontrada.');
    if (existing.createdBy !== member.id && member.role !== 'admin') throw httpError(403, 'Você só pode editar despesas que registrou.');
    const expense = await parseExpense(body, groupId); const timestamp = now();
    await transact(async () => {
      await db.prepare(`UPDATE expenses SET payer_id = ?, description = ?, category = ?, amount_cents = ?, expense_date = ?, updated_at = ? WHERE id = ?`)
        .run(expense.payerId, expense.description, expense.category, expense.amountCents, expense.date, timestamp, expenseId);
      await db.prepare('DELETE FROM expense_shares WHERE expense_id = ?').run(expenseId);
      const insertShare = await db.prepare('INSERT INTO expense_shares (expense_id, participant_id, share_cents) VALUES (?,?,?)');
      for (const share of expense.shares) await insertShare.run(expenseId, share.participantId, share.shareCents);
    });
    return json(res, 200, { expense: { id: expenseId, ...expense } });
  }
  if (parts[3] === 'expenses' && parts.length === 5 && method === 'DELETE') {
    const expense = await db.prepare('SELECT id, created_by AS createdBy FROM expenses WHERE id = ? AND group_id = ?').get(parts[4], groupId);
    if (!expense) throw httpError(404, 'Despesa não encontrada.');
    if (expense.createdBy !== member.id && member.role !== 'admin') throw httpError(403, 'Você só pode excluir despesas que registrou.');
    await db.prepare('DELETE FROM expenses WHERE id = ?').run(expense.id);
    return json(res, 200, { deleted: true });
  }
  if (parts[3] === 'pix' && parts.length === 5 && method === 'GET') {
    const recipient = await db.prepare('SELECT id, name FROM participants WHERE id = ? AND group_id = ?').get(parts[4], groupId);
    if (!recipient) throw httpError(404, 'Participante não encontrado.');
    const pix = await db.prepare(`SELECT holder_name AS holderName, bank_name AS bankName, key_type AS keyType, encrypted_key AS encryptedKey
      FROM pix_details WHERE participant_id = ?`).get(recipient.id);
    if (!pix) throw httpError(404, 'Este participante ainda não cadastrou uma chave Pix.');
    return json(res, 200, { pix: { ...pix, key: decrypt(pix.encryptedKey), encryptedKey: undefined, participantName: recipient.name } });
  }
  if (method === 'PUT' && parts.length === 4 && parts[3] === 'pix') {
    const holderName = clampText(body.holderName, 1, 100, 'O nome do titular');
    const bankName = clampText(body.bankName, 1, 80, 'O nome do banco');
    const keyType = clampText(body.keyType, 1, 20, 'O tipo da chave');
    const key = clampText(body.key, 1, 180, 'A chave Pix');
    if (!keyTypes.has(keyType)) throw httpError(400, 'Escolha um tipo de chave válido.');
    const keyError = pixKeyError(keyType, key);
    if (keyError) throw httpError(400, keyError);
    const timestamp = now();
    await db.prepare(`REPLACE INTO pix_details (participant_id, holder_name, bank_name, key_type, encrypted_key, updated_at)
      VALUES (?,?,?,?,?,?)`)
      .run(member.id, holderName, bankName, keyType, encrypt(key), timestamp);
    return json(res, 200, { saved: true });
  }
  if (method === 'DELETE' && parts.length === 4 && parts[3] === 'pix') {
    await db.prepare('DELETE FROM pix_details WHERE participant_id = ?').run(member.id);
    return json(res, 200, { deleted: true });
  }
  throw httpError(404, 'Rota não encontrada.');
}

const MIME = new Map([
  ['.html', 'text/html; charset=utf-8'], ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'], ['.mjs', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'], ['.webmanifest', 'application/manifest+json; charset=utf-8'],
  ['.png', 'image/png'], ['.svg', 'image/svg+xml'], ['.ico', 'image/x-icon'],
  ['.woff2', 'font/woff2'], ['.ttf', 'font/ttf'], ['.txt', 'text/plain; charset=utf-8']
]);
function serveStatic(req, res, url) {
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch { throw httpError(400, 'Caminho inválido.'); }
  if (pathname === '/') pathname = '/index.html';
  const target = path.resolve(PUBLIC, `.${pathname}`);
  if (!target.startsWith(PUBLIC + path.sep) && target !== PUBLIC) throw httpError(403, 'Acesso negado.');
  if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
    if (pathname.startsWith('/api/')) throw httpError(404, 'Rota não encontrada.');
    pathname = '/index.html';
  }
  const file = path.resolve(PUBLIC, `.${pathname}`);
  const headers = {
    'Content-Type': MIME.get(path.extname(file)) || 'application/octet-stream',
    'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'DENY', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
    'Cache-Control': path.extname(file) === '.html' ? 'no-cache' : 'public, max-age=3600'
  };
  res.writeHead(200, headers);
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file).pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    if (url.pathname.startsWith('/api/')) {
      await dbReady;
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return await handleApi(req, res, url);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') throw httpError(405, 'Método não permitido.');
    return serveStatic(req, res, url);
  } catch (error) {
    if (!res.headersSent) json(res, error.status || 500, { error: error.status ? error.message : 'Não foi possível concluir esta operação.' });
    else res.end();
    if (!error.status) console.error(error);
  }
});
server.requestTimeout = 15_000;
server.headersTimeout = 10_000;
server.keepAliveTimeout = 5_000;
const port = Number(process.env.PORT || 3000);
server.listen(port, process.env.HOST || '0.0.0.0', () => {
  console.log(`Divida em http://localhost:${port}`);
  dbReady.then((instance) => {
    console.log(instance.kind === 'sqlite' ? `SQLite: ${instance.path}` : 'MariaDB conectado.');
  }).catch(() => {});
  if (process.env.NODE_ENV !== 'production') console.warn('Modo local: proteja o computador e a pasta data/ com backup.');
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => {
  server.close(async () => { if (db) await db.close(); process.exit(0); });
  setTimeout(() => process.exit(1), 5000).unref();
});
