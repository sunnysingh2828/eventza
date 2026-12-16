import {readFile} from 'node:fs/promises';
import {pool} from './db.js';
try {await pool.query(await readFile(new URL('./migrations/001_initial.sql',import.meta.url),'utf8'));console.log('Migration complete');} finally {await pool.end()}
