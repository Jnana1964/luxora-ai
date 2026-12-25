// Creates the tables and loads the 16 hotels into the MySQL server named in .env.
// Usage: npm run setup            (skips loading if hotels already exist, so it never wipes users or bookings)
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

(async () => {
  const db = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
    multipleStatements: true
  });
  const name = process.env.DB_NAME || 'luxora_ai';
  const sql = (file) => fs.readFileSync(path.join(__dirname, '..', 'database', file), 'utf8').replace(/\bluxora_ai\b/g, name);

  await db.query(sql('schema.sql'));
  const [[{ n }]] = await db.query('SELECT COUNT(*) AS n FROM hotels');
  if (n > 0) {
    console.log(`Database is ready: ${n} hotels already loaded, nothing changed.`);
  } else {
    await db.query(sql('seed.sql'));
    const [[c]] = await db.query('SELECT (SELECT COUNT(*) FROM hotels) AS hotels, (SELECT COUNT(*) FROM rooms) AS rooms');
    console.log(`Database is ready: ${c.hotels} hotels and ${c.rooms} rooms loaded.`);
  }
  await db.end();
})().catch((err) => {
  console.error('Database setup failed:', err.code || '', err.message);
  if (err.code === 'ER_ACCESS_DENIED_ERROR') console.error('Fix: put your MySQL password in backend/.env as DB_PASSWORD');
  if (err.code === 'ECONNREFUSED') console.error('Fix: start the MySQL service, then run this again');
  process.exit(1);
});
