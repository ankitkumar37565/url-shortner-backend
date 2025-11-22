const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { nanoid } = require('nanoid');
const pool = require('./db');

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());

const getUserId = (req, res) => {
  let userId = req.cookies.user_id;
  if (!userId) {
    userId = nanoid();
    res.cookie('user_id', userId, { httpOnly: true, maxAge: 10 * 365 * 24 * 60 * 60 * 1000 });
  }
  return userId;
};

// Shorten URL
app.post('/api/shorten', async (req, res) => {
  const { url, customCode } = req.body;
  const userId = getUserId(req, res);

  if (!url || !url.startsWith('http')) return res.status(400).json({ error: 'Invalid URL' });

  const code = customCode || nanoid(8);

  try {
    const result = await pool.query(
      'INSERT INTO links (url, code, user_id) VALUES ($1, $2, $3) RETURNING *',
      [url, code, userId]
    );
    res.json({ shortUrl: `${process.env.BASE_URL}/${code}`, code });
  } catch (err) {
    if (err.code === '23505') {
      res.status(409).json({ error: 'Custom code already taken' });
    } else {
      res.status(500).json({ error: 'Server error' });
    }
  }
});

// Get user's links
app.get('/api/links', async (req, res) => {


  const result = await pool.query(
    'SELECT * FROM links ORDER BY created_at DESC',
   
  );
  res.json(result.rows);
});

// Delete link
app.delete('/api/links/:id', async (req, res) => {

  await pool.query('DELETE FROM links WHERE id = $1 AND user_id = $2', [req.params.id]);
  res.json({ success: true });
});

// Track click
app.post('/api/click/:code', async (req, res) => {
  await pool.query(
    `UPDATE links SET clicks = clicks + 1, last_clicked = NOW() WHERE code = $1`,
    [req.params.code]
  );
  res.json({ success: true });
});

// Redirect
app.get('/:code', async (req, res) => {
  const { code } = req.params;
  const result = await pool.query('SELECT url FROM links WHERE code = $1', [code]);

  if (result.rows.length === 0) {
    return res.status(404).send('Link not found');
  }

  const url = result.rows[0].url;

  // Track click async
  pool.query(
    `UPDATE links SET clicks = clicks + 1, last_clicked = NOW() WHERE code = $1`,
    [code]
  );

  res.redirect(url);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`API running on port ${PORT}`));