const { Pool } = require('pg');

const pool = new Pool({
    host: 'ep-mute-sea-ahr89763-pooler.c-3.us-east-1.aws.neon.tech',
    database: 'neondb',
    password: 'npg_fvxmzV4F9atK',
    user: 'neondb_owner',
    ssl: { rejectUnauthorized: false }
});

const init = async () => {
    await pool.query(`
    CREATE TABLE IF NOT EXISTS links (
      id SERIAL PRIMARY KEY,
      url TEXT NOT NULL,
      code TEXT UNIQUE NOT NULL,
      clicks INTEGER DEFAULT 0,
      last_clicked TIMESTAMP,
      user_id TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `);
};

init();

module.exports = pool;