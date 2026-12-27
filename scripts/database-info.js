import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const databasePath = process.env.REPARTE_DB_PATH || path.join(root, 'data', 'reparte.sqlite');
if (!fs.existsSync(databasePath)) {
  console.log('Banco ainda não criado. Inicie o aplicativo com npm start.');
  process.exit(0);
}
const db = new DatabaseSync(databasePath, { readOnly: true });
const version = db.prepare('SELECT sqlite_version() AS version').get().version;
const counts = Object.fromEntries(['groups', 'participants', 'expenses', 'pix_details'].map((table) => [table, db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get().count]));
console.log(`SQLite ${version}`);
console.log(`Arquivo: ${databasePath}`);
for (const [table, count] of Object.entries(counts)) console.log(`${table}: ${count}`);
db.close();
