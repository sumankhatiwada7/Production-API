import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';

const { Pool } = pg;
const sql = new Pool({ connectionString: process.env.database_url });
const db = drizzle(sql);

export { db, sql };