const mysql = require('mysql2/promise');

let pool;
let ready = false;

function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      uri: process.env.DATABASE_URL,
      ssl: process.env.DB_SSL === 'false' ? undefined : { rejectUnauthorized: true },
      connectionLimit: 1,
      maxPacketSize: 16 * 1024 * 1024,
    });
  }
  return pool;
}

async function init() {
  if (ready) return;
  await getPool().query(`CREATE TABLE IF NOT EXISTS files (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(255) NOT NULL,
    size INT NOT NULL,
    data LONGBLOB NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);
  ready = true;
}

module.exports = async (req, res) => {
  try {
    if (!process.env.DATABASE_URL) {
      return res.status(500).json({ error: 'DATABASE_URL is not set' });
    }
    await init();
    const db = getPool();

    if (req.method === 'GET') {
      const id = req.query.id;
      if (id) {
        const [rows] = await db.query('SELECT name, type, data FROM files WHERE id = ?', [id]);
        if (!rows.length) return res.status(404).send('Not found');
        const f = rows[0];
        res.setHeader('Content-Type', f.type || 'application/octet-stream');
        res.setHeader('Content-Disposition', 'attachment; filename="' + encodeURIComponent(f.name) + '"');
        return res.send(f.data);
      }
      const [rows] = await db.query('SELECT id, name, type, size, created_at FROM files ORDER BY id DESC');
      return res.json(rows);
    }

    if (req.method === 'POST') {
      const { name, type, data } = req.body || {};
      if (!name || !data) return res.status(400).json({ error: 'name and data required' });
      const buf = Buffer.from(data, 'base64');
      if (buf.length > 3 * 1024 * 1024) return res.status(413).json({ error: 'File too large (3MB max)' });
      const [r] = await db.query(
        'INSERT INTO files (name, type, size, data) VALUES (?, ?, ?, ?)',
        [name, type || 'application/octet-stream', buf.length, buf]
      );
      return res.json({ id: r.insertId });
    }

    if (req.method === 'DELETE') {
      const id = req.query.id;
      if (!id) return res.status(400).json({ error: 'id required' });
      await db.query('DELETE FROM files WHERE id = ?', [id]);
      return res.json({ ok: true });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};
