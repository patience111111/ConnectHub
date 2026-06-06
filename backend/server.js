const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const db = require('./db');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: 'http://localhost:3000', methods: ['GET', 'POST'] }
});

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'connecthub_secret';

app.use(cors({ origin: 'http://localhost:3000' }));
app.use(express.json());

app.use('/api/auth', require('./routes/auth'));
app.use('/api/rooms', require('./routes/rooms'));
app.use('/api/users', require('./routes/users'));
app.get('/api/health', (req, res) => res.json({ status: 'ok', app: 'ConnectHub' }));

const onlineUsers = new Map();

io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error('Authentication error'));
  try {
    socket.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    next(new Error('Invalid token'));
  }
});

io.on('connection', async (socket) => {
  const { id: userId, username } = socket.user;
  let avatar = '😊';
  try {
    const [rows] = await db.execute('SELECT avatar FROM users WHERE id = ?', [userId]);
    if (rows.length) avatar = rows[0].avatar;
  } catch {}

  onlineUsers.set(socket.id, { userId, username, avatar });
  await db.execute('UPDATE users SET status = ? WHERE id = ?', ['online', userId]);
  io.emit('users:online', Array.from(onlineUsers.values()));
  console.log(`Connected: ${username}`);

  socket.on('room:join', (roomId) => socket.join(`room:${roomId}`));

  socket.on('room:message', async ({ roomId, content }) => {
    if (!content?.trim()) return;
    try {
      const [result] = await db.execute(
        'INSERT INTO messages (room_id, sender_id, content) VALUES (?, ?, ?)',
        [roomId, userId, content.trim()]
      );
      const msg = { id: result.insertId, room_id: roomId, sender_id: userId, username, avatar, content: content.trim(), created_at: new Date().toISOString() };
      io.to(`room:${roomId}`).emit('room:message', msg);
    } catch { socket.emit('error', { message: 'Failed to send message' }); }
  });

  socket.on('dm:message', async ({ receiverId, content }) => {
    if (!content?.trim()) return;
    try {
      const [result] = await db.execute(
        'INSERT INTO direct_messages (sender_id, receiver_id, content) VALUES (?, ?, ?)',
        [userId, receiverId, content.trim()]
      );
      const msg = { id: result.insertId, sender_id: userId, receiver_id: receiverId, username, avatar, content: content.trim(), created_at: new Date().toISOString() };
      socket.emit('dm:message', msg);
      for (const [sId, user] of onlineUsers) {
        if (user.userId === parseInt(receiverId)) { io.to(sId).emit('dm:message', msg); break; }
      }
    } catch { socket.emit('error', { message: 'Failed to send DM' }); }
  });

  socket.on('typing:start', ({ roomId, receiverId }) => {
    if (roomId) socket.to(`room:${roomId}`).emit('typing:start', { username, roomId });
    else if (receiverId) {
      for (const [sId, user] of onlineUsers) {
        if (user.userId === parseInt(receiverId)) { io.to(sId).emit('typing:start', { username, receiverId }); break; }
      }
    }
  });

  socket.on('typing:stop', ({ roomId, receiverId }) => {
    if (roomId) socket.to(`room:${roomId}`).emit('typing:stop', { username, roomId });
    else if (receiverId) {
      for (const [sId, user] of onlineUsers) {
        if (user.userId === parseInt(receiverId)) { io.to(sId).emit('typing:stop', { username, receiverId }); break; }
      }
    }
  });

  socket.on('disconnect', async () => {
    onlineUsers.delete(socket.id);
    await db.execute('UPDATE users SET status = ? WHERE id = ?', ['offline', userId]);
    io.emit('users:online', Array.from(onlineUsers.values()));
    console.log(`Disconnected: ${username}`);
  });
});

server.listen(PORT, () => console.log(`ConnectHub running on port ${PORT}`));
