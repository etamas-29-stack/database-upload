const mysql = require('mysql2/promise');

let pool;
let ready = false;

const COLS = {
  era: "VARCHAR(100) NOT NULL DEFAULT 'Other'",
  region: "VARCHAR(100) NOT NULL DEFAULT 'Other'",
  kind: "VARCHAR(100) NOT NULL DEFAULT 'Document'",
  title: "VARCHAR(255) NOT NULL DEFAULT ''",
  notes: 'TEXT NULL',
};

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
  const db = getPool();
  await db.query(`CREATE TABLE IF NOT EXISTS files (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(255) NOT NULL,
    size INT NOT NULL,
    data LONGBLOB NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);
  for (const [col, def] of Object.entries(COLS)) {
    try {
      await db.query(`ALTER TABLE files ADD COLUMN ${col} ${def}`);
    } catch (e) {
      if (e.code !== 'ER_DUP_FIELDNAME') throw e;
    }
  }
  ready = true;
}

const clean = (v, n, d) => String(v || d || '').slice(0, n);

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
      const [rows] = await db.query(
        'SELECT id, name, type, size, kind, title, notes, era, region, created_at FROM files ORDER BY id DESC'
      );
      return res.json(rows);
    }

    if (req.method === 'POST') {
      const { name, type, data, kind, title, notes, era, region } = req.body || {};
      if (!name || !data) return res.status(400).json({ error: 'name and data required' });
      const buf = Buffer.from(data, 'base64');
      if (buf.length > 3 * 1024 * 1024) return res.status(413).json({ error: 'File too large (3MB max)' });
      const [r] = await db.query(
        'INSERT INTO files (name, type, size, data, kind, title, notes, era, region) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          name,
          type || 'application/octet-stream',
          buf.length,
          buf,
          clean(kind, 100, 'Document'),
          clean(title, 255, ''),
          clean(notes, 5000, ''),
          clean(era, 100, 'Other'),
          clean(region, 100, 'Other'),
        ]
      );
      return res.json({ id: r.insertId });
    }

    if (req.method === 'PUT') {
      const id = req.query.id;
      if (!id) return res.status(400).json({ error: 'id required' });
      const { kind, title, notes, era, region } = req.body || {};
      await db.query(
        'UPDATE files SET kind = ?, title = ?, notes = ?, era = ?, region = ? WHERE id = ?',
        [
          clean(kind, 100, 'Document'),
          clean(title, 255, ''),
          clean(notes, 5000, ''),
          clean(era, 100, 'Other'),
          clean(region, 100, 'Other'),
          id,
        ]
      );
      return res.json({ ok: true });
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
