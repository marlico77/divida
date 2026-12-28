import { ICONS } from '/icons.js';
import { pixKeyError } from '/pix-validation.js';

const app = document.querySelector('#app');
const dialog = document.querySelector('#modal');
const toastEl = document.querySelector('#toast');
const installBanner = document.querySelector('#install-banner');
const installButton = document.querySelector('#install-app');
let deferredInstallPrompt = null;
const state = { groups: [], group: null, screen: 'home', invite: null, inviteError: '', pix: null, transfer: null, editing: null, busy: false };
const pixBanks = [
  ['Agibank', 'agibank.com.br'], ['Banco ABC Brasil', 'abcbrasil.com.br'], ['Banco BMG', 'bancobmg.com.br'],
  ['Banco BV', 'bancobv.com.br'], ['Banco do Brasil', 'bb.com.br'], ['Banco Inter', 'inter.co'],
  ['Banco Original', 'original.com.br'], ['Banco Pan', 'bancopan.com.br'], ['Banco Safra', 'safra.com.br'],
  ['Banco Votorantim', 'bancobv.com.br'], ['Banrisul', 'banrisul.com.br'], ['Bradesco', 'bradesco.com.br'],
  ['BTG Pactual', 'btgpactual.com'], ['Caixa Econômica Federal', 'caixa.gov.br'], ['C6 Bank', 'c6bank.com.br'],
  ['Citi', 'citibank.com.br'], ['Cora', 'cora.com.br'], ['Creditas', 'creditas.com'],
  ['Digio', 'digio.com.br'], ['Itaú Unibanco', 'itau.com.br'], ['Mercado Pago', 'mercadopago.com.br'],
  ['Neon', 'neon.com.br'], ['Nubank', 'nubank.com.br'], ['PagBank', 'pagbank.com.br'],
  ['PicPay', 'picpay.com'], ['Santander', 'santander.com.br'], ['Sicoob', 'sicoob.com.br'],
  ['Sicredi', 'sicredi.com.br'], ['Stone', 'stone.com.br'], ['Will Bank', 'willbank.com.br']
].sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'));
function bankLogo(name) {
  const slug = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `<span class="bank-logo"><img src="/bank-logos/${slug}.png" alt="" loading="lazy"><span>${esc(name.slice(0, 1))}</span></span>`;
}
function bankMatches(query) {
  const normalized = query.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
  return pixBanks.filter(([name]) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').includes(normalized));
}
function updateBankOptions() {
  const input = dialog.querySelector('#field-bankName');
  const list = dialog.querySelector('#bank-options');
  if (!input || !list) return;
  const matches = bankMatches(input.value.trim());
  list.innerHTML = matches.length ? matches.map(([name]) => `<button class="bank-option" type="button" data-bank="${attr(name)}" role="option" aria-selected="${input.value === name}">${bankLogo(name)}<span>${esc(name)}</span></button>`).join('') : '<p class="bank-empty">Nenhum banco encontrado.</p>';
  list.hidden = false;
  input.setAttribute('aria-expanded', 'true');
}
function selectBank(name) {
  const input = dialog.querySelector('#field-bankName');
  const list = dialog.querySelector('#bank-options');
  if (!input || !list) return;
  input.value = name;
  list.hidden = true;
  input.setAttribute('aria-expanded', 'false');
  input.focus();
}
function bankField() {
  return `<div class="field bank-field"><label for="field-bankName">Banco do Pix</label><input id="field-bankName" name="bankName" type="text" placeholder="Busque seu banco" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="bank-options" aria-expanded="false" maxlength="80" required><div id="bank-options" class="bank-options" role="listbox" hidden></div></div>`;
}
const categories = ['Mercado', 'Alimentação', 'Transporte', 'Hospedagem', 'Lazer', 'Outros'];
const categoryIcon = { Mercado: 'ShoppingBasket', Alimentação: 'Utensils', Transporte: 'Car', Hospedagem: 'Wallet', Lazer: 'ReceiptText', Outros: 'ReceiptText' };
let toastTimer;

function isInstalled() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}
function updateInstallBanner() {
  if (!installBanner) return;
  installBanner.hidden = isInstalled() || sessionStorage.getItem('divida-install-dismissed') === '1';
}
function installInstructions() {
  const ua = navigator.userAgent;
  let instructions;
  if (/iphone|ipad|ipod/i.test(ua)) {
    instructions = 'No Safari, toque em Compartilhar e escolha “Adicionar à Tela de Início”.';
  } else if (/android/i.test(ua)) {
    instructions = 'No menu do navegador, toque em “Instalar app” ou “Adicionar à tela inicial”.';
  } else {
    instructions = 'No menu do navegador, escolha “Instalar Divida”. Se essa opção não aparecer, use o ícone de instalação na barra de endereço.';
  }
  openModal('Instale o Divida', `<p class="dialog-copy">${esc(instructions)}</p>`, 'O app fica disponível direto na tela inicial do dispositivo.');
}
installBanner?.querySelector('#dismiss-install')?.addEventListener('click', () => {
  sessionStorage.setItem('divida-install-dismissed', '1');
  installBanner.hidden = true;
});
installButton?.addEventListener('click', async () => {
  if (!deferredInstallPrompt) { installInstructions(); return; }
  deferredInstallPrompt.prompt();
  const choice = await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  if (choice.outcome === 'accepted') installBanner.hidden = true;
});
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  updateInstallBanner();
});
window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  installBanner.hidden = true;
});
updateInstallBanner();

function icon(name, size = 21, className = '') {
  const nodes = ICONS[name] || ICONS.Info;
  return `<svg class="${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${nodes.map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([key, value]) => `${key}="${attr(value)}"`).join(' ')}/>`).join('')}</svg>`;
}
function esc(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
function attr(value = '') { return esc(value); }
function money(cents = 0) { return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100); }
function avatar(person, large = false, index = 0) {
  const colors = [...String(person.id || person.name)].reduce((acc, char) => acc + char.charCodeAt(0), 0) % 4;
  return `<span class="avatar a${colors}${large ? ' avatar-lg' : ''}" aria-hidden="true">${esc((person.name || '?').trim().slice(0, 1).toLocaleUpperCase('pt-BR') || '?')}</span>`;
}
function person(id) { return state.group?.participants.find((item) => item.id === id); }
function participantName(id) { return person(id)?.name || 'Participante'; }
function activeGroupId() {
  const current = sessionStorage.getItem('divida-active-group');
  if (current) return current;
  for (let index = 0; index < sessionStorage.length; index++) {
    const key = sessionStorage.key(index);
    if (key === 'divida-active-group' || !key?.endsWith('-active-group')) continue;
    const value = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    if (value) { sessionStorage.setItem('divida-active-group', value); return value; }
  }
  return null;
}

async function api(url, options = {}) {
  const init = { method: options.method || 'GET', credentials: 'same-origin', headers: { Accept: 'application/json', ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }) } };
  if (options.body !== undefined) init.body = JSON.stringify(options.body);
  const response = await fetch(url, init);
  let data;
  try { data = await response.json(); } catch { data = {}; }
  if (!response.ok) {
    const error = new Error(data.error || 'Não foi possível concluir a operação.');
    error.status = response.status;
    throw error;
  }
  return data;
}
function showToast(message) {
  clearTimeout(toastTimer);
  toastEl.textContent = message;
  toastEl.classList.add('show');
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
}
function showError(error, fallback = 'Tente novamente.') {
  showToast(error.message || fallback);
  if (error.status === 401) {
    state.group = null;
    state.screen = 'home';
    renderHome().catch(() => renderError('Não foi possível carregar seus grupos.'));
  }
}
function openModal(title, content, subtitle = '') {
  dialog.innerHTML = `<div class="modal-heading"><div><h2>${esc(title)}</h2>${subtitle ? `<p class="muted small mt-5">${esc(subtitle)}</p>` : ''}</div><button class="icon-button" type="button" data-action="close-modal" aria-label="Fechar">${icon('X')}</button></div>${content}`;
  dialog.showModal();
  dialog.querySelector('input:not([type=hidden]), select')?.focus({ preventScroll: true });
}
function closeModal() {
  if (dialog.open) dialog.close();
  dialog.innerHTML = '';
}
function button(label, action, iconName = '', style = 'primary', full = false, extra = '') {
  return `<button type="button" class="btn btn-${style}${full ? ' btn-full' : ''}${extra ? ` ${extra}` : ''}" data-action="${attr(action)}">${iconName ? icon(iconName, 19) : ''}${esc(label)}</button>`;
}
function iconButton(name, action, label) {
  return `<button type="button" class="icon-button" data-action="${attr(action)}" aria-label="${attr(label)}">${icon(name)}</button>`;
}
function field(label, name, value = '', options = {}) {
  const type = options.type || 'text';
  const id = options.id || `field-${name}`;
  const required = options.required === false ? '' : ' required';
  const placeholder = options.placeholder ? ` placeholder="${attr(options.placeholder)}"` : '';
  const maxlength = options.maxlength ? ` maxlength="${options.maxlength}"` : '';
  const inputmode = options.inputmode ? ` inputmode="${options.inputmode}"` : '';
  const body = options.options
    ? `<select id="${id}" name="${name}"${required}>${options.options.map((item) => `<option value="${attr(item.value)}"${item.value === value ? ' selected' : ''}>${esc(item.label)}</option>`).join('')}</select>`
    : `<input id="${id}" name="${name}" type="${type}" value="${attr(value)}"${placeholder}${maxlength}${inputmode}${required}>`;
  return `<div class="field"><label for="${id}">${esc(label)}</label>${body}</div>`;
}
function mast() {
  const current = state.group;
  if (state.screen === 'expense' || state.screen === 'pix') {
    return `<header class="mast"><button class="icon-button" data-action="back" aria-label="Voltar">${icon('ArrowLeft')}</button><span class="mast-context muted small">${esc(current?.name || 'Divida')}</span></header>`;
  }
  const name = current?.currentParticipantName || '';
  const groupSwitcher = current ? `<label class="desktop-only small muted" for="group-switch">Grupo</label><select class="group-switch" id="group-switch" aria-label="Trocar de grupo"><option value="${attr(current.id)}">${esc(current.name)}</option>${state.groups.filter((g) => g.id !== current.id).map((g) => `<option value="${attr(g.id)}">${esc(g.name)}</option>`).join('')}</select>` : '';
  return `<header class="mast"><a class="brand" href="/" data-action="home" aria-label="Divida, início"><span class="logo">${icon('ArrowLeftRight', 24)}</span>divida</a><div class="mast-right">${groupSwitcher}${name ? `<button type="button" class="mast-action" data-action="profile" aria-label="Alterar seu nome: ${attr(name)}">${avatar({ id: current?.currentParticipantId || 'self', name })}</button>` : ''}</div></header>`;
}
function nav() {
  const items = [
    ['group', 'House', 'Visão geral'], ['expenses', 'ReceiptText', 'Despesas'], ['people', 'Users', 'Pessoas'], ['settle', 'ArrowLeftRight', 'Acertos']
  ];
  return `<nav class="mobile-nav" aria-label="Navegação do grupo">${items.map(([screen, glyph, label]) => `<button type="button" class="nav-item${state.screen === screen ? ' active' : ''}" data-screen="${screen}"${state.screen === screen ? ' aria-current="page"' : ''}><span class="nav-icon">${icon(glyph)}</span>${label}</button>`).join('')}</nav>`;
}
function sideNav() {
  const entries = [['home', 'House', 'Meus grupos'], ['group', 'Wallet', 'Visão geral'], ['expenses', 'ReceiptText', 'Despesas'], ['people', 'Users', 'Pessoas'], ['settle', 'ArrowLeftRight', 'Acertos']];
  return `<aside class="sidebar">${logoMarkup()}${state.group ? `<div class="side-context"><span class="small muted">Grupo ativo</span><strong>${esc(state.group.name)}</strong><span class="small muted">${state.group.participants.length} participantes</span></div>` : ''}${entries.map(([screen, glyph, label]) => `<button type="button" class="side-button${state.screen === screen ? ' active' : ''}" data-screen="${screen}"${state.screen === screen ? ' aria-current="page"' : ''}>${icon(glyph)}${label}</button>`).join('')}${state.group ? `<div class="side-bottom"><button class="side-button" data-action="profile">${icon('Users')}${esc(state.group.currentParticipantName)}</button></div>` : ''}</aside>`;
}
function logoMarkup() {
  return `<a class="brand" href="/" data-action="home" aria-label="Divida, início"><span class="logo">${icon('ArrowLeftRight', 24)}</span>divida</a>`;
}
function titleBlock(title, sub) {
  return `<div class="page-head"><div><h1>${esc(title)}</h1><p class="muted small">${esc(sub)}</p></div></div>`;
}
function section(title, action = '', label = '') {
  return `<div class="section-head"><h2>${esc(title)}</h2>${action ? `<button class="text-action" data-action="${attr(action)}">${label ? esc(label) : ''}${icon(action === 'new-expense' ? 'Plus' : 'ChevronRight', 16)}</button>` : ''}</div>`;
}
function infoNote(text) { return `<div class="info-note">${icon('Info', 16)}<span>${esc(text)}</span></div>`; }

function homeMarkup() {
  const groups = state.groups;
  const activeId = activeGroupId();
  const userName = state.group?.currentParticipantName || groups.find((group) => group.id === activeId)?.participantName || groups[0]?.participantName || '';
  const cards = groups.map((group) => `<button class="card home-card" data-open-group="${attr(group.id)}"><div class="row"><span class="group-icon">${icon('Wallet', 25)}</span><div class="grow"><h3>${esc(group.name)}</h3><p class="muted small mt-4">${group.participantCount} pessoas</p></div>${icon('ChevronRight', 20)}</div><div class="home-card-foot"><span class="muted small">Total do grupo</span><span class="home-card-amount">${money(group.totalCents)}</span></div></button>`).join('');
  const invite = state.invite ? `<section class="card link-card mt-14"><div class="row"><span class="group-icon">${icon('Link', 22)}</span><div class="grow"><h3>Convite para ${esc(state.invite.name)}</h3><p class="muted small mt-3">${state.invite.participantCount} participantes${state.inviteError ? ' · convite verificado' : ''}</p></div></div><form data-form="join" class="mt-14"><input type="hidden" name="code" value="${attr(state.inviteCode)}">${field('Seu nome', 'name', '', { placeholder: 'Como você se chama?', maxlength: 60 })}<button class="btn btn-primary btn-full" type="submit">Entrar no grupo ${icon('ChevronRight', 18)}</button></form></section>` : state.inviteError ? `<div class="error-box mt-14">${esc(state.inviteError)}</div>` : '';
  return `<div class="intro"><h1>Olá${userName ? `, ${esc(userName)}` : ''}!</h1><p class="muted mt-6">Crie um grupo ou entre por convite.</p></div><section class="home-hero"><span class="home-mark">${icon('ArrowLeftRight', 29)}</span><h1>Divida a conta, não a amizade.</h1><p>Registre as despesas e veja quem paga quem.</p><button class="btn btn-primary btn-full btn-hero-light" data-action="create-group">${icon('Plus', 19)}Criar novo grupo</button></section>${groups.length ? `${section('Meus grupos') }<div class="stack">${cards}</div>` : `<section class="card empty-state mt-15"><span class="empty-icon">${icon('Wallet', 25)}</span><h3>Nenhum grupo por enquanto</h3><p>Crie um grupo para começar ou entre usando um convite compartilhado.</p><button class="btn btn-outline btn-small" data-action="join-by-code">Tenho um código</button></section>`}${invite}<section class="card join-box"><h3>Tem um código de convite?</h3><p class="muted small mt-5">Informe o código para ver o grupo.</p><form class="join-controls" data-form="resolve"><input class="compact-input" name="code" required maxlength="32" placeholder="Código do convite" aria-label="Código do convite"><button class="btn btn-outline btn-small" type="submit">Continuar</button></form></section><p class="subtle-note">${icon('Info', 16)} Você entra com seu nome, sem criar conta ou senha.</p>`;
}
function expenseMarkup(expense, compact = false) {
  return `<button class="expense-row" data-expense="${attr(expense.id)}" aria-label="${attr(`${expense.description}, ${money(expense.amountCents)}, ${participantName(expense.payerId)} pagou`)}"><span class="expense-icon">${icon(categoryIcon[expense.category] || 'ReceiptText', 20)}</span><span class="grow"><span class="expense-label">${esc(expense.description)}</span><span class="expense-meta block">${esc(participantName(expense.payerId))} pagou · ${esc(expense.category)}</span></span><span class="expense-amount">${money(expense.amountCents)}<small>${expense.shares.length} ${expense.shares.length === 1 ? 'pessoa' : 'pessoas'}</small></span></button>`;
}
function expenseList(expenses) {
  if (!expenses.length) return `<div class="card empty-state"><span class="empty-icon">${icon('ReceiptText', 24)}</span><h3>Nenhuma despesa registrada</h3><p>Quando alguém pagar algo para o grupo, adicione aqui.</p><button class="btn btn-primary btn-small" data-action="new-expense">${icon('Plus', 17)}Adicionar despesa</button></div>`;
  return `<div class="card expense-list">${expenses.map((expense) => expenseMarkup(expense)).join('')}</div>`;
}
function memberRow(member, showEdit = false) {
  const mine = member.id === state.group?.currentParticipantId;
  return `<div class="member-row row">${avatar(member, true)}<div class="grow"><strong>${esc(member.name)}${mine ? ' <span class="muted small">(você)</span>' : ''}</strong><span class="member-state">${icon(member.hasPix ? 'CircleCheck' : 'Info', 13)}${member.hasPix ? 'Pix cadastrado' : 'Sem Pix cadastrado'}</span></div><span class="member-totals">${money(member.paidCents)}<small>Total pago</small></span>${showEdit && mine ? iconButton('Pencil', 'edit-pix', 'Editar seus dados Pix') : ''}</div>`;
}
function groupScreen() {
  const group = state.group;
  if (!group) return '<div class="loading">Carregando grupo…</div>';
  const self = person(group.currentParticipantId);
  const share = self?.dueCents || 0;
  const balance = self?.balanceCents || 0;
  const inviteHeaderBtn = group.role === 'admin' ? iconButton('Share2', 'share-invite', 'Compartilhar convite') : '';
  const inviteAsideCard = group.role === 'admin' ? `<section class="card link-card mt-14"><div class="row"><span class="group-icon">${icon('Link', 22)}</span><div><h3>Convide mais pessoas</h3><p class="muted small mt-3">Compartilhe o link do grupo.</p></div></div><button class="btn btn-outline btn-full mt-13" data-action="share-invite">${icon('Share2', 18)}Compartilhar convite</button></section>` : '';
  return `<div class="page-head"><div><h1>${esc(group.name)}</h1><p class="muted small">${group.participants.length} participantes · ${group.expenses.length} despesas</p></div>${inviteHeaderBtn}</div><div class="desktop-grid"><div><section class="hero"><div class="hero-top"><span>Total de despesas</span><span class="pill pill-dark">${icon('Users', 14)}${group.participants.length} pessoas</span></div><div class="hero-total">${money(group.totalCents)}</div><div class="hero-bottom"><div><span class="small">Sua parte</span><div class="value">${money(share)}</div></div><div class="right"><span class="small">Você ${balance >= 0 ? 'recebe' : 'paga'}</span><div class="value">${money(Math.abs(balance))}</div></div></div></section><div class="actions-grid">${button('Nova despesa', 'new-expense', 'Plus')}${button('Ver acertos', 'go-settle', 'ArrowLeftRight', 'outline')}</div>${section('Últimas despesas', 'all-expenses', 'Ver todas')}${expenseList(group.expenses.slice(0, 4))}</div><aside class="desktop-aside">${section('Participantes', 'all-people', 'Ver todos')}<div class="card expense-list">${group.participants.map((entry) => memberRow(entry)).join('')}</div>${inviteAsideCard}</aside></div>`;
}
function expensesScreen() {
  return `<div class="page-head"><div><h1>Despesas</h1><p class="muted small">${state.group.expenses.length} registros · ${money(state.group.totalCents)}</p></div>${iconButton('Plus', 'new-expense', 'Nova despesa')}</div>${expenseList(state.group.expenses)}${state.group.expenses.length ? `<button class="btn btn-primary btn-full mt-14" data-action="new-expense">${icon('Plus', 19)}Adicionar despesa</button>` : ''}`;
}
function peopleScreen() {
  const group = state.group;
  const me = person(group.currentParticipantId);
  const inviteTool = group.role === 'admin' ? `<button class="btn btn-outline btn-small" data-action="share-invite">${icon('Share2', 17)}Compartilhar</button>` : '';
  return `<div class="page-head"><div><h1>Pessoas</h1><p class="muted small">${group.participants.length} participantes neste grupo</p></div>${group.role === 'admin' ? iconButton('UserPlus', 'share-invite', 'Convidar participantes') : ''}</div><section class="card link-card"><div class="row"><span class="group-icon">${icon('Link', 22)}</span><div class="grow"><h3>Convide o grupo</h3><p class="muted small mt-4">Cada pessoa entra com o próprio nome.</p></div></div><div class="row row-between mt-13"><span class="pill pill-invite">Link privado</span>${inviteTool}</div></section>${section('Participantes')}<div class="card expense-list">${group.participants.map((entry) => memberRow(entry, true)).join('')}</div>${section('Seu Pix')}<button class="card row pix-cta" data-action="edit-pix"><span class="group-icon">${icon('CreditCard', 23)}</span><span class="grow"><strong>${esc(me.hasPix ? 'Chave Pix cadastrada' : 'Cadastrar chave Pix')}</strong><span class="muted small block mt-4">${me.hasPix ? 'Toque para editar ou remover os dados.' : 'Adicione os dados para receber.'}</span></span><span class="text-action">Editar</span></button><p class="subtle-note">${icon('Info', 16)} Os dados Pix ficam visíveis às pessoas do grupo.</p>`;
}
function settleScreen() {
  const group = state.group;
  const self = person(group.currentParticipantId);
  const balance = self?.balanceCents || 0;
  const transfers = group.transfers;
  const transferCards = transfers.length ? transfers.map((transfer, index) => {
    const to = person(transfer.toId);
    const from = person(transfer.fromId);
    const pixButton = to?.hasPix ? button('Ver dados Pix', `open-pix:${index}`, 'ArrowUpRight', 'outline', true, '') : button('Solicitar dados Pix', `request-pix:${index}`, 'Share2', 'outline', true, '');
    return `<article class="card transfer-card"><div class="transfer-head"><span class="pill">Transferência ${index + 1}</span><strong class="transfer-amount">${money(transfer.amountCents)}</strong></div><div class="row row-between"><div class="transfer-person">${from ? avatar(from) : ''}<span class="transfer-person-label">${esc(from?.name || 'Participante')}<small>Paga</small></span></div>${icon('ArrowLeftRight', 17, 'transfer-arrow')}<div class="transfer-person">${to ? avatar(to) : ''}<span class="transfer-person-label">${esc(to?.name || 'Participante')}<small>Recebe</small></span></div></div>${pixButton}</article>`;
  }).join('') : `<div class="card empty-state"><span class="empty-icon">${icon('Check', 24)}</span><h3>Tudo acertado</h3><p>Nenhuma transferência é necessária neste momento.</p></div>`;
  const balances = [...group.participants].sort((a, b) => b.balanceCents - a.balanceCents || a.name.localeCompare(b.name));
  return `<div class="page-head"><div><h1>Acertos</h1><p class="muted small">Veja quem paga quem.</p></div>${iconButton('Share2', 'share-summary', 'Compartilhar resumo')}</div><section class="card balance-card"><div class="row row-between"><span class="muted">Seu saldo</span><span class="pill${balance < 0 ? ' pill-debit' : ''}">${icon(balance < 0 ? 'ArrowUpRight' : 'ArrowDownLeft', 14)}${balance > 0 ? 'A receber' : balance < 0 ? 'A pagar' : 'Acertado'}</span></div><div class="balance-amount ${balance > 0 ? 'positive' : balance < 0 ? 'negative' : ''}">${money(Math.abs(balance))}</div><p class="muted small">${balance > 0 ? 'Você pagou mais do que sua parte.' : balance < 0 ? 'Você pagou menos do que sua parte.' : 'Sua parte das despesas está equilibrada.'}</p></section>${section('Quem paga quem', '', `${transfers.length} ${transfers.length === 1 ? 'transferência' : 'transferências'}`)}<div class="stack">${transferCards}</div>${section('Saldo por pessoa')}<div class="card p-0">${balances.map((entry) => `<div class="balance-line"><span>${esc(entry.name)}${entry.id === group.currentParticipantId ? ' (você)' : ''}</span><strong class="${entry.balanceCents > 0 ? 'positive' : entry.balanceCents < 0 ? 'negative' : ''}">${entry.balanceCents > 0 ? '+' : entry.balanceCents < 0 ? '−' : ''}${money(Math.abs(entry.balanceCents))}</strong></div>`).join('')}</div>`;
}
function renderPixLoading() {
  return `<div class="page-head"><div><h1>Dados para Pix</h1><p class="muted small">Confira antes de transferir.</p></div></div><div class="loading">Carregando os dados…</div>`;
}
function pixScreen() {
  const transfer = state.transfer;
  const recipient = transfer ? person(transfer.toId) : person(state.group.currentParticipantId);
  const payer = transfer ? person(transfer.fromId) : null;
  const pix = state.pix;
  if (!recipient) return '<div class="card">Participante não encontrado.</div>';
  if (state.pixLoading) return renderPixLoading();
  const sum = transfer ? `<section class="card pix-summary">${avatar(recipient, true)}<p class="muted">${esc(payer?.name || '')}${payer ? ` paga para ${esc(recipient.name)}` : ''}</p><div class="pix-value">${money(transfer.amountCents)}</div><span class="pill">Valor a transferir</span></section>` : '';
  const data = pix ? `<div class="card"><div class="data-row"><span class="muted">Titular</span><strong>${esc(pix.holderName)}</strong></div><div class="data-row"><span class="muted">Banco</span><strong>${esc(pix.bankName)}</strong></div><div class="data-row"><span class="muted">Tipo de chave</span><strong>${esc(pix.keyType)}</strong></div><div class="pix-key-box"><span class="muted small">Chave Pix</span><strong>${esc(pix.key)}</strong></div><button class="btn btn-primary btn-full" data-action="copy-pix">${icon('Copy', 19)}Copiar chave Pix</button></div>` : `<div class="card empty-state"><span class="empty-icon">${icon('CreditCard', 24)}</span><h3>Chave Pix não cadastrada</h3><p>Peça ao participante para enviar os dados ou cadastrar a chave.</p><button class="btn btn-outline" data-action="request-pix">${icon('Share2', 18)}Solicitar dados</button></div>`;
  return `<div class="page-head"><div><h1>Dados para Pix</h1><p class="muted small">Confira antes de transferir.</p></div></div>${sum}${section('Dados do recebedor')}${data}<p class="subtle-note">${icon('Info', 16)} Faça o pagamento no app do seu banco. Confira o nome do recebedor e o valor antes de confirmar.</p>${pix ? `<button class="btn btn-outline btn-full mt-16" data-action="share-pix">${icon('Share2', 18)}Compartilhar dados</button>` : ''}<p class="muted small mt-18">O Divida organiza valores; não movimenta dinheiro.</p>`;
}
function joinMarkup() {
  return homeMarkup();
}
function renderError(message) {
  app.innerHTML = `${sideNav()}<div class="shell"><header class="mast">${logoMarkup()}</header><main class="main"><div class="card empty-state"><span class="empty-icon">${icon('Info', 24)}</span><h2>Não foi possível abrir</h2><p>${esc(message)}</p><button class="btn btn-outline btn-small" data-action="reload">Tentar novamente</button></div></main></div>`;
}
function render() {
  const screens = { home: homeMarkup, group: groupScreen, expenses: expensesScreen, people: peopleScreen, settle: settleScreen, expense: expenseFormMarkup, pix: pixScreen };
  const content = (screens[state.screen] || homeMarkup)();
  app.innerHTML = `${sideNav()}<div class="shell screen-${state.screen}">${mast()}<main class="main">${content}</main>${state.group && !['expense', 'pix'].includes(state.screen) ? nav() : ''}</div>`;
}
async function refreshGroups() {
  try { state.groups = (await api('/api/session')).groups; }
  catch (error) { if (error.status !== 401) throw error; state.groups = []; }
}
async function openGroup(id, screen = 'group') {
  const data = await api(`/api/groups/${encodeURIComponent(id)}`);
  state.group = data.group;
  state.screen = screen;
  state.transfer = null;
  state.pix = null;
  sessionStorage.setItem('divida-active-group', id);
  render();
}
async function setScreen(screen) {
  if (!state.group && screen !== 'home') return;
  state.screen = screen;
  state.editing = null;
  state.transfer = null;
  state.pix = null;
  if (state.group && screen !== 'home') await openGroup(state.group.id, screen);
  else render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function readInviteFromUrl() {
  const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''));
  const fromHash = hashParams.get('convite');
  const fromQuery = new URL(location.href).searchParams.get('convite');
  const pending = (fromHash || fromQuery || '').trim().toUpperCase();
  if (pending) history.replaceState(null, '', '/');
  return pending;
}
async function renderHome() {
  await refreshGroups();
  const pending = readInviteFromUrl();
  state.inviteCode = pending || '';
  if (pending) {
    try { state.invite = (await api('/api/invites/resolve', { method: 'POST', body: { code: pending } })).invite; state.inviteError = ''; }
    catch (error) { state.invite = null; state.inviteError = error.message; }
  } else { state.invite = null; state.inviteError = ''; }
  const activeId = activeGroupId();
  if (!pending && activeId && state.groups.some((item) => item.id === activeId)) {
    await openGroup(activeId);
    return;
  }
  state.group = null;
  state.screen = 'home';
  render();
}
function moneyToCents(value) {
  const cleaned = String(value).trim().replace(/R\$\s?/gi, '').replace(/\s/g, '');
  let normalized;
  if (cleaned.includes(',')) normalized = cleaned.replace(/\./g, '').replace(',', '.');
  else normalized = cleaned;
  const amount = Number(normalized);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000_000) return null;
  return Math.round(amount * 100);
}
function today() {
  const date = new Date();
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}
function expenseFormMarkup() {
  const group = state.group;
  if (!group) return '<div class="loading">Selecione um grupo primeiro.</div>';
  const existing = state.editing ? group.expenses.find((entry) => entry.id === state.editing) : null;
  const selected = new Set(existing ? existing.shares.map((share) => share.participantId) : group.participants.map((entry) => entry.id));
  const value = existing ? (existing.amountCents / 100).toFixed(2).replace('.', ',') : '';
  const participants = group.participants;
  const shareRows = participants.map((entry, index) => `<label class="check-row"><input type="checkbox" name="participantIds" value="${attr(entry.id)}"${selected.has(entry.id) ? ' checked' : ''}><span class="avatar a${index % 4}">${esc(entry.name.trim().slice(0, 1).toUpperCase())}</span><span class="grow">${esc(entry.name)}${entry.id === group.currentParticipantId ? ' <span class="muted small">(você)</span>' : ''}</span></label>`).join('');
  return `<div class="page-head"><div><h1>${existing ? 'Editar despesa' : 'Nova despesa'}</h1><p class="muted small">Registre o que foi pago.</p></div></div><form data-form="expense"><div class="field"><label for="expense-amount">Valor da despesa</label><div class="money-input"><span class="currency">R$</span><input id="expense-amount" name="amount" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${attr(value)}" required aria-describedby="share-preview"></div></div><div class="card field-card">${field('Descrição', 'description', existing?.description || '', { placeholder: 'Ex.: Compras do mercado', maxlength: 120 })}${field('Categoria', 'category', existing?.category || 'Outros', { options: categories.map((category) => ({ value: category, label: category })) })}${field('Quem pagou?', 'payerId', existing?.payerId || group.currentParticipantId, { options: participants.map((entry) => ({ value: entry.id, label: `${entry.name}${entry.id === group.currentParticipantId ? ' (você)' : ''}` })) })}${field('Data', 'date', existing?.date || today(), { type: 'date' })}</div>${section('Dividir entre')}<div class="card field-card">${shareRows}</div><p class="info-note mt-11" id="share-preview">${icon('Info', 16)}<span>O valor será dividido igualmente entre as pessoas selecionadas.</span></p><div class="form-actions"><button class="btn btn-primary btn-full" type="submit">${icon('Check', 19)}${existing ? 'Salvar alterações' : 'Salvar despesa'}</button>${existing ? `<button class="btn btn-danger btn-full" type="button" data-action="delete-expense:${attr(existing.id)}">${icon('Trash2', 18)}Excluir despesa</button>` : ''}</div></form>`;
}
function updateSharePreview() {
  const preview = document.querySelector('#share-preview');
  const input = document.querySelector('#expense-amount');
  const count = document.querySelectorAll('input[name="participantIds"]:checked').length;
  if (!preview || !input) return;
  const cents = moneyToCents(input.value);
  const note = !count ? 'Selecione pelo menos uma pessoa.' : !cents ? `Dividido igualmente entre ${count} ${count === 1 ? 'pessoa' : 'pessoas'}.` : `${count > 1 && cents % count ? `${money(Math.floor(cents / count))} a ${money(Math.ceil(cents / count))}` : money(Math.floor(cents / count))} por pessoa · ${count} ${count === 1 ? 'pessoa' : 'pessoas'}.`;
  preview.innerHTML = `${icon('Info', 16)}<span>${esc(note)}</span>`;
}
function openCreateGroup() {
  openModal('Criar grupo', `<form data-form="create-group">${field('Nome do grupo', 'name', '', { placeholder: 'Ex.: Viagem de férias', maxlength: 80 })}${field('Seu nome', 'participantName', '', { placeholder: 'Ex.: Marlon', maxlength: 60 })}<p class="muted small">Depois você pode convidar as outras pessoas.</p><div class="modal-actions"><button class="btn btn-primary btn-full" type="submit">${icon('Plus', 18)}Criar grupo</button></div></form>`, 'Comece uma divisão de despesas.');
}
function openProfile() {
  const current = person(state.group.currentParticipantId);
  openModal('Seu nome', `<form data-form="profile">${field('Nome neste grupo', 'name', current.name, { maxlength: 60 })}<div class="modal-actions"><button class="btn btn-primary btn-full" type="submit">${icon('Check', 18)}Salvar nome</button></div></form>`, 'Visível às pessoas deste grupo.');
}
function openJoinByCode() {
  openModal('Entrar por convite', `<form data-form="resolve-modal">${field('Código do convite', 'code', '', { placeholder: 'Cole o código recebido', maxlength: 32 })}<div class="modal-actions"><button class="btn btn-primary btn-full" type="submit">Continuar ${icon('ChevronRight', 18)}</button></div></form>`);
}
function updatePixKeyField(form) {
  const input = form.elements.key;
  const type = form.elements.keyType.value;
  const settings = {
    CPF: ['Ex.: 529.982.247-25', 'numeric', 'text'],
    CNPJ: ['Ex.: 04.252.011/0001-10', 'numeric', 'text'],
    Celular: ['Ex.: (11) 91234-5678', 'tel', 'tel'],
    'E-mail': ['Ex.: nome@exemplo.com', 'email', 'email'],
    'Aleatória': ['Ex.: 123e4567-e89b-12d3-a456-426655440000', 'text', 'text']
  };
  const [placeholder, inputmode, inputType] = settings[type];
  input.type = inputType;
  input.inputMode = inputmode;
  input.placeholder = placeholder;
  updatePixKeyFeedback(form);
}
function updatePixKeyFeedback(form) {
  const input = form.elements.key;
  const feedback = form.querySelector('#pix-key-feedback');
  const error = input.value.trim() ? pixKeyError(form.elements.keyType.value, input.value) : '';
  input.setCustomValidity('');
  input.setAttribute('aria-invalid', String(Boolean(error)));
  feedback.textContent = error;
  feedback.hidden = !error;
  return error;
}
function openPixForm() {
  const me = person(state.group.currentParticipantId);
  state.pixLoading = false;
  openModal(me.hasPix ? 'Editar seu Pix' : 'Cadastrar seu Pix', `<form data-form="pix">${field('Titular da chave', 'holderName', me.name, { maxlength: 100 })}${bankField()}${field('Tipo de chave', 'keyType', 'E-mail', { options: ['CPF', 'CNPJ', 'Celular', 'E-mail', 'Aleatória'].map((type) => ({ value: type, label: type })) })}${field('Chave Pix', 'key', '', { placeholder: 'Informe sua chave', maxlength: 180 })}<p id="pix-key-feedback" class="field-error" role="alert" hidden></p><p class="info-note">${icon('Info', 16)}<span>Seus dados ficam visíveis aos participantes deste grupo. O Divida não pede senha ou token do banco.</span></p><div class="modal-actions"><button class="btn btn-primary btn-full" type="submit"${me.hasPix ? ' disabled' : ''}>${icon('Check', 18)}${me.hasPix ? 'Carregando dados…' : 'Salvar dados Pix'}</button>${me.hasPix ? `<button class="btn btn-danger btn-full" type="button" data-action="delete-pix">Remover chave Pix</button>` : ''}</div></form>`, 'O Pix é opcional.');
  dialog.querySelector('[name="key"]').setAttribute('aria-describedby', 'pix-key-feedback');
  updatePixKeyField(dialog.querySelector('[data-form="pix"]'));
  if (me.hasPix) api(`/api/groups/${encodeURIComponent(state.group.id)}/pix/${encodeURIComponent(me.id)}`).then(({ pix }) => {
    if (!dialog.open || !dialog.querySelector('[data-form="pix"]')) return;
    const form = dialog.querySelector('[data-form="pix"]');
    form.elements.bankName.value = pix.bankName;
    form.elements.keyType.value = pix.keyType;
    form.elements.key.value = pix.key;
    updatePixKeyField(form);
    form.elements.holderName.value = pix.holderName;
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = false;
    submit.innerHTML = `${icon('Check', 18)}Salvar dados Pix`;
  }).catch((error) => { if (error.status !== 404) showError(error); });
}
async function openPixForTransfer(index) {
  const transfer = state.group.transfers[index];
  if (!transfer) return;
  state.transfer = transfer;
  state.screen = 'pix';
  state.pix = null;
  state.pixLoading = true;
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  try { state.pix = (await api(`/api/groups/${encodeURIComponent(state.group.id)}/pix/${encodeURIComponent(transfer.toId)}`)).pix; }
  catch (error) { state.pixError = error; }
  finally { state.pixLoading = false; render(); }
}
async function copyText(value, success = 'Copiado!') {
  try {
    await navigator.clipboard.writeText(value);
    showToast(success);
  } catch {
    openModal('Copie o texto', `<p class="dialog-copy copy-selectable">${esc(value)}</p>`, 'Selecione e copie o conteúdo.');
  }
}
async function shareText(text, title = 'Divida') {
  if (navigator.share) {
    try { await navigator.share({ title, text }); return; }
    catch (error) { if (error.name === 'AbortError') return; }
  }
  await copyText(text, 'Texto copiado para compartilhar.');
}
async function shareInvite() {
  try {
    let code = state.group.inviteCode;
    if (!code) code = (await api(`/api/groups/${encodeURIComponent(state.group.id)}/invites`, { method: 'POST', body: {} })).invite.code;
    state.group.inviteCode = code;
    const link = new URL('/', location.origin);
    link.hash = `convite=${encodeURIComponent(code)}`;
    const text = `Entre no grupo “${state.group.name}” pelo Divida: ${link.href}`;
    await shareText(text, `Convite para ${state.group.name}`);
  } catch (error) { showError(error); }
}
async function requestPix() {
  const transfer = state.transfer;
  const name = person(transfer?.toId)?.name;
  const text = `Oi${name ? `, ${name}` : ''}! Pode enviar sua chave Pix para acertarmos as despesas do grupo “${state.group.name}”?`;
  await shareText(text, 'Solicitar chave Pix');
}
async function deleteExpense(id) {
  if (!confirm('Excluir esta despesa? Os acertos serão atualizados.')) return;
  try {
    await api(`/api/groups/${encodeURIComponent(state.group.id)}/expenses/${encodeURIComponent(id)}`, { method: 'DELETE', body: {} });
    state.screen = 'group';
    await openGroup(state.group.id);
    showToast('Despesa excluída.');
  } catch (error) { showError(error); }
}

document.addEventListener('click', async (event) => {
  const screenButton = event.target.closest('[data-screen]');
  if (screenButton) { await setScreen(screenButton.dataset.screen); return; }
  const groupButton = event.target.closest('[data-open-group]');
  if (groupButton) { try { await openGroup(groupButton.dataset.openGroup); } catch (error) { showError(error); } return; }
  const expenseButton = event.target.closest('[data-expense]');
  if (expenseButton) {
    const entry = state.group.expenses.find((item) => item.id === expenseButton.dataset.expense);
    if (entry && (entry.createdBy === state.group.currentParticipantId || state.group.role === 'admin')) { state.editing = entry.id; state.screen = 'expense'; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    else showToast('Você pode editar as despesas que registrou.');
    return;
  }
  const actionButton = event.target.closest('[data-action]');
  if (!actionButton) return;
  const action = actionButton.dataset.action;
  if (action === 'close-modal') { closeModal(); return; }
  if (action === 'create-group') { openCreateGroup(); return; }
  if (action === 'join-by-code') { openJoinByCode(); return; }
  if (action === 'home') { event.preventDefault(); state.screen = 'home'; state.group = null; sessionStorage.removeItem('divida-active-group'); render(); return; }
  if (action === 'reload') { start(); return; }
  if (action === 'new-expense') { state.editing = null; state.screen = 'expense'; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (action === 'back') { await setScreen('group'); return; }
  if (action === 'all-expenses') { await setScreen('expenses'); return; }
  if (action === 'all-people') { await setScreen('people'); return; }
  if (action === 'go-settle') { await setScreen('settle'); return; }
  if (action === 'edit-pix') { openPixForm(); return; }
  if (action === 'profile') { if (state.group) openProfile(); return; }
  if (action === 'share-invite') { await shareInvite(); return; }
  if (action === 'share-summary') {
    const lines = state.group.transfers.map((item) => `${participantName(item.fromId)} paga ${money(item.amountCents)} para ${participantName(item.toId)}.`);
    await shareText(lines.length ? `${state.group.name}\n${lines.join('\n')}` : `${state.group.name}: tudo acertado.`, `Acertos de ${state.group.name}`);
    return;
  }
  if (action.startsWith('open-pix:')) { await openPixForTransfer(Number(action.split(':')[1])); return; }
  if (action.startsWith('request-pix:')) {
    const item = state.group.transfers[Number(action.split(':')[1])];
    state.transfer = item;
    await requestPix();
    return;
  }
  if (action.startsWith('delete-expense:')) { await deleteExpense(action.split(':')[1]); return; }
  if (action === 'copy-pix') { if (state.pix?.key) await copyText(state.pix.key, 'Chave Pix copiada.'); return; }
  if (action === 'share-pix' && state.pix) {
    const text = `${state.pix.participantName}\n${state.pix.bankName}\n${state.pix.keyType}: ${state.pix.key}${state.transfer ? `\nValor: ${money(state.transfer.amountCents)}` : ''}`;
    await shareText(text, 'Dados para Pix');
    return;
  }
  if (action === 'delete-pix') {
    if (!confirm('Remover sua chave Pix deste grupo?')) return;
    try {
      await api(`/api/groups/${encodeURIComponent(state.group.id)}/pix`, { method: 'DELETE', body: {} });
      closeModal(); await openGroup(state.group.id, 'people'); showToast('Chave Pix removida.');
    } catch (error) { showError(error); }
  }
});

document.addEventListener('change', async (event) => {
  if (event.target.id === 'group-switch') {
    try { await openGroup(event.target.value); } catch (error) { showError(error); }
    return;
  }
  if (event.target.matches('#expense-amount, input[name="participantIds"]')) updateSharePreview();
});
document.addEventListener('input', (event) => {
  if (event.target.id === 'expense-amount') updateSharePreview();
  if (event.target.id === 'field-bankName') updateBankOptions();
  if (event.target.name === 'key' && event.target.form?.dataset.form === 'pix') updatePixKeyFeedback(event.target.form);
  if (event.target.matches('input[name="code"]')) event.target.value = event.target.value.toUpperCase().replace(/[^A-F0-9]/g, '').slice(0, 32);
});
document.addEventListener('change', (event) => {
  if (event.target.name === 'keyType' && event.target.form?.dataset.form === 'pix') updatePixKeyField(event.target.form);
});
document.addEventListener('click', (event) => {
  const option = event.target.closest('[data-bank]');
  if (option && dialog.contains(option)) { selectBank(option.dataset.bank); return; }
  if (event.target.id === 'field-bankName') { updateBankOptions(); return; }
  if (!event.target.closest('.bank-field')) {
    const list = dialog.querySelector('#bank-options');
    const input = dialog.querySelector('#field-bankName');
    if (list) list.hidden = true;
    if (input) input.setAttribute('aria-expanded', 'false');
  }
});
document.addEventListener('focusin', (event) => {
  if (event.target.id === 'field-bankName') updateBankOptions();
});
document.addEventListener('keydown', (event) => {
  if (event.target.id !== 'field-bankName') return;
  const list = dialog.querySelector('#bank-options');
  const options = [...(list?.querySelectorAll('[data-bank]') || [])];
  if (event.key === 'Escape') { list.hidden = true; event.target.setAttribute('aria-expanded', 'false'); return; }
  if (event.key === 'ArrowDown') { event.preventDefault(); if (list.hidden) updateBankOptions(); list.querySelector('[data-bank]')?.focus(); return; }
  if (event.key === 'Enter' && options.length === 1 && !list.hidden) { event.preventDefault(); selectBank(options[0].dataset.bank); }
});
document.addEventListener('keydown', (event) => {
  const option = event.target.closest?.('[data-bank]');
  if (!option) return;
  const options = [...dialog.querySelectorAll('[data-bank]')];
  const index = options.indexOf(option);
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); options[Math.max(0, Math.min(options.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)))]?.focus(); }
  if (event.key === 'Escape') { event.preventDefault(); dialog.querySelector('#field-bankName')?.focus(); dialog.querySelector('#bank-options').hidden = true; }
});
document.addEventListener('submit', async (event) => {
  const form = event.target.closest('form[data-form]');
  if (!form) return;
  event.preventDefault();
  if (state.busy) return;
  state.busy = true;
  const submit = form.querySelector('button[type="submit"]');
  if (submit) submit.disabled = true;
  const data = new FormData(form);
  try {
    if (form.dataset.form === 'create-group') {
      const result = await api('/api/groups', { method: 'POST', body: { name: String(data.get('name')).trim(), participantName: String(data.get('participantName')).trim() } });
      closeModal();
      state.group = result.group;
      state.groups.unshift({ id: result.group.id, name: result.group.name, participantId: result.group.currentParticipantId, participantName: result.group.currentParticipantName, role: 'admin', participantCount: 1, totalCents: 0 });
      state.group.inviteCode = result.invite.code;
      sessionStorage.setItem('divida-active-group', result.group.id);
      state.screen = 'group'; render(); showToast('Grupo criado.');
    } else if (form.dataset.form === 'resolve' || form.dataset.form === 'resolve-modal') {
      const code = String(data.get('code') || '').trim().toUpperCase();
      const result = await api('/api/invites/resolve', { method: 'POST', body: { code } });
      closeModal();
      state.invite = result.invite; state.inviteCode = code; state.inviteError = ''; render();
      document.querySelector('form[data-form="join"] input[name="name"]')?.focus();
    } else if (form.dataset.form === 'join') {
      const result = await api('/api/invites/join', { method: 'POST', body: { code: String(data.get('code')), name: String(data.get('name')).trim() } });
      state.group = result.group; state.groups.unshift({ id: result.group.id, name: result.group.name, participantId: result.group.currentParticipantId, participantName: result.group.currentParticipantName, role: 'member', participantCount: result.group.participants.length, totalCents: result.group.totalCents });
      history.replaceState(null, '', '/'); sessionStorage.setItem('divida-active-group', result.group.id); state.screen = 'group'; render(); showToast('Você entrou no grupo.');
    } else if (form.dataset.form === 'expense') {
      const amountCents = moneyToCents(data.get('amount'));
      if (!amountCents) throw new Error('Informe um valor maior que R$ 0,00.');
      const participantIds = data.getAll('participantIds').map(String);
      if (!participantIds.length) throw new Error('Selecione pelo menos uma pessoa.');
      const payload = { description: String(data.get('description')).trim(), category: String(data.get('category')), payerId: String(data.get('payerId')), amountCents, date: String(data.get('date')), participantIds };
      if (state.editing) await api(`/api/groups/${encodeURIComponent(state.group.id)}/expenses/${encodeURIComponent(state.editing)}`, { method: 'PATCH', body: payload });
      else await api(`/api/groups/${encodeURIComponent(state.group.id)}/expenses`, { method: 'POST', body: payload });
      state.editing = null; await openGroup(state.group.id); showToast('Despesa salva.');
    } else if (form.dataset.form === 'pix') {
      const keyError = updatePixKeyFeedback(form);
      if (keyError) {
        form.elements.key.setCustomValidity(keyError);
        form.elements.key.reportValidity();
        return;
      }
      await api(`/api/groups/${encodeURIComponent(state.group.id)}/pix`, { method: 'PUT', body: { holderName: String(data.get('holderName')).trim(), bankName: String(data.get('bankName')).trim(), keyType: String(data.get('keyType')), key: String(data.get('key')).trim() } });
      closeModal(); await openGroup(state.group.id, 'people'); showToast('Dados Pix salvos.');
    } else if (form.dataset.form === 'profile') {
      await api(`/api/groups/${encodeURIComponent(state.group.id)}/profile`, { method: 'PATCH', body: { name: String(data.get('name')).trim() } });
      closeModal(); await openGroup(state.group.id, state.screen); showToast('Nome atualizado.');
    }
  } catch (error) { showError(error); }
  finally { state.busy = false; if (submit?.isConnected) submit.disabled = false; }
});

async function start() {
  app.innerHTML = `<div class="boot" role="status">Abrindo o Divida…</div>`;
  try { await renderHome(); }
  catch (error) { renderError(error.message); }
}
async function refreshCurrentGroup() {
  if (!state.group || document.hidden || ['home', 'expense', 'pix'].includes(state.screen)) return;
  try {
    const { group } = await api(`/api/groups/${encodeURIComponent(state.group.id)}`);
    state.group = group;
    render();
  } catch (error) {
    if (error.status === 401 || error.status === 403) showError(error);
  }
}
setInterval(refreshCurrentGroup, 20_000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshCurrentGroup(); });
window.addEventListener('focus', refreshCurrentGroup);
if ('serviceWorker' in navigator && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}), { once: true });
}
start();
