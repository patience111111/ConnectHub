const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// Get all users (for DMs)
router.get('/', auth, async (req, res) => {
  try {
    const [users] = await db.execute(
      'SELECT id, username, avatar, status FROM users WHERE id != ? ORDER BY username ASC',
      [req.user.id]
    );
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get DM history between two users
router.get('/dm/:userId', auth, async (req, res) => {
  try {
    const [messages] = await db.execute(
      `SELECT dm.*, u.username, u.avatar FROM direct_messages dm
       JOIN users u ON dm.sender_id = u.id
       WHERE (dm.sender_id = ? AND dm.receiver_id = ?)
          OR (dm.sender_id = ? AND dm.receiver_id = ?)
       ORDER BY dm.created_at ASC LIMIT 100`,
      [req.user.id, req.params.userId, req.params.userId, req.user.id]
    );
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
