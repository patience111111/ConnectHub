const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// Get all rooms
router.get('/', auth, async (req, res) => {
  try {
    const [rooms] = await db.execute('SELECT * FROM rooms ORDER BY created_at ASC');
    res.json(rooms);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create room
router.post('/', auth, async (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'Room name required' });
  try {
    const [result] = await db.execute(
      'INSERT INTO rooms (name, description, created_by) VALUES (?, ?, ?)',
      [name, description || '', req.user.id]
    );
    const [rows] = await db.execute('SELECT * FROM rooms WHERE id = ?', [result.insertId]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get room messages
router.get('/:id/messages', auth, async (req, res) => {
  try {
    const [messages] = await db.execute(
      `SELECT m.*, u.username, u.avatar FROM messages m
       JOIN users u ON m.sender_id = u.id
       WHERE m.room_id = ?
       ORDER BY m.created_at ASC LIMIT 100`,
      [req.params.id]
    );
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
