import {readFile} from 'node:fs/promises';
import {pool} from './db.js';
try {await pool.query(await readFile(new URL('./migrations/001_initial.sql',import.meta.url),'utf8'));if(process.env.EVENTZA_SAMPLE_DATA==='true'){await pool.query(await readFile(new URL('./sample-listings.sql',import.meta.url),'utf8'));console.log('Fictional sample listings ready');}console.log('Migration complete');} finally {await pool.end()}
