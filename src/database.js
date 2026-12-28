import fs from 'node:fs';
import path from 'node:path';
import { AsyncLocalStorage } from 'node:async_hooks';

export async function openDatabase(root) {
  if (process.env.DIVIDA_DB_HOST) {
    const mysql = await import('mysql2/promise');
    const pool = mysql.createPool({
      host: process.env.DIVIDA_DB_HOST,
      port: Number(process.env.DIVIDA_DB_PORT || 3306),
      user: process.env.DIVIDA_DB_USER,
      password: process.env.DIVIDA_DB_PASSWORD,
      database: process.env.DIVIDA_DB_NAME,
      charset: 'utf8mb4',
      timezone: 'Z',
      dateStrings: true,
      decimalNumbers: true,
      connectionLimit: 5
    });
    const context = new AsyncLocalStorage();
    const schema = fs.readFileSync(path.join(root, 'src', 'schema-mariadb.sql'), 'utf8');
    for (const statement of schema.split(';').map((part) => part.trim()).filter(Boolean)) await pool.query(statement);
    const query = async (sql, values) => {
      const [result] = await (context.getStore() || pool).execute(sql, values);
      return result;
    };
    return {
      kind: 'mariadb',
      prepare: (sql) => ({ get: async (...values) => (await query(sql, values))[0], all: (...values) => query(sql, values), run: (...values) => query(sql, values) }),
      transact: async (callback) => {
        const connection = await pool.getConnection();
        try {
          await connection.beginTransaction();
          const result = await context.run(connection, callback);
          await connection.commit();
          return result;
        } catch (error) { await connection.rollback(); throw error; }
        finally { connection.release(); }
      },
      close: () => pool.end()
    };
  }
  const data = path.join(root, 'data');
  fs.mkdirSync(data, { recursive: true, mode: 0o700 });
  const dbPath = process.env.DIVIDA_DB_PATH || path.join(data, 'divida.sqlite');
  fs.mkdirSync(path.dirname(path.resolve(dbPath)), { recursive: true, mode: 0o700 });
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(dbPath);
  db.exec(fs.readFileSync(path.join(root, 'src', 'schema.sql'), 'utf8'));
  return {
    kind: 'sqlite',
    path: dbPath,
    prepare: (sql) => {
      const statement = db.prepare(sql);
      return { get: async (...values) => statement.get(...values), all: async (...values) => statement.all(...values), run: async (...values) => statement.run(...values) };
    },
    transact: async (callback) => {
      db.exec('BEGIN IMMEDIATE');
      try { const result = await callback(); db.exec('COMMIT'); return result; }
      catch (error) { db.exec('ROLLBACK'); throw error; }
    },
    close: () => db.close()
  };
}
