// Persistência das salas: PostgreSQL quando há DATABASE_URL (Railway), ficheiro JSON em desenvolvimento.
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';

const url = process.env.DATABASE_URL;
const dir = path.resolve(process.env.DATA_DIR ?? 'data');
let pool: pg.Pool | null = null;
const KEEP_MS = 7 * 24 * 3600 * 1000;

export const store = {
  kind: url ? 'postgres' : 'ficheiro',
  async init() {
    if (url) {
      pool = new pg.Pool({ connectionString: url, ssl: url.includes('railway.internal') || url.includes('localhost') ? false : { rejectUnauthorized: false }, max: 4 });
      await pool.query('create table if not exists rooms (code text primary key, data jsonb not null, updated timestamptz not null default now())');
    } else fs.mkdirSync(dir, { recursive: true });
  },
  async save(code: string, room: unknown) {
    if (pool) await pool.query('insert into rooms (code, data, updated) values ($1, $2, now()) on conflict (code) do update set data = excluded.data, updated = now()', [code, JSON.stringify(room)]);
    else fs.writeFileSync(path.join(dir, `${code}.json`), JSON.stringify(room));
  },
  async loadAll(): Promise<any[]> {
    if (pool) return (await pool.query("select data from rooms where updated > now() - interval '7 days'")).rows.map(r => r.data);
    return fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))).filter(r => Date.now() - r.updated < KEEP_MS);
  },
};
