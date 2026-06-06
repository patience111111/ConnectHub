# ⬡ ConnectHub — Real-time Chat App

A full-stack real-time chat application with React frontend, Node.js/Express backend, Socket.IO, and MySQL.

---

## 🚀 Quick Start (3 Steps)

### Step 1 — Set up MySQL Database

Make sure MySQL is running, then run:

```bash
mysql -u root -p < backend/schema.sql
```

This creates the `connecthub` database with all tables and 3 default channels.

---

### Step 2 — Configure & Start Backend

```bash
cd backend

# Copy env file and edit your DB password
cp .env.example .env
# Edit .env: set DB_PASSWORD=your_mysql_password

# Install dependencies
npm install

# Start backend (port 5000)
npm start
```

✅ You should see: `ConnectHub running on port 5000`

---

### Step 3 — Start Frontend

Open a **new terminal**:

```bash
cd frontend

# Install dependencies
npm install

# Start frontend (port 3000)
npm start
```

✅ Browser opens at `http://localhost:3000`

---

## 👥 Adding Users (up to 10 people)

1. Open `http://localhost:3000` in a browser
2. Click **Sign up** → pick a username, avatar emoji, enter email + password
3. Each person does the same (can use different browser tabs or different devices on same network)
4. To use on same network: change `localhost` to your IP address in:
   - `frontend/src/context/SocketContext.js` (line 10)
   - `frontend/package.json` (proxy field)

---

## 💬 Features

- **Room Channels** — #General, #Random, #Tech Talk (create more with + button)
- **Direct Messages** — Click any user in the Direct tab for private chat
- **Online Presence** — See who's online in real time
- **Typing Indicators** — See when someone is typing
- **Message History** — Last 100 messages saved in MySQL

---

## 📁 Project Structure

```
connecthub/
├── backend/
│   ├── server.js          # Main server + Socket.IO
│   ├── db.js              # MySQL connection pool
│   ├── schema.sql         # Database setup
│   ├── .env.example       # Config template
│   ├── routes/
│   │   ├── auth.js        # Login/Register
│   │   ├── rooms.js       # Chat rooms + messages
│   │   └── users.js       # Users + DMs
│   └── middleware/
│       └── auth.js        # JWT verification
└── frontend/
    └── src/
        ├── App.js
        ├── index.css
        ├── context/
        │   ├── AuthContext.js    # Login state
        │   └── SocketContext.js  # WebSocket
        └── pages/
            ├── AuthPage.js       # Login/Register UI
            └── ChatPage.js       # Main chat UI
```

---

## 🔧 Requirements

- Node.js 16+
- MySQL 5.7+ or 8.x
- npm

---

## 🌐 Use on Local Network (10 people)

Replace `localhost` with your computer's IP (e.g. `192.168.1.5`):

**frontend/package.json:**
```json
"proxy": "http://192.168.1.5:5000"
```

**frontend/src/context/SocketContext.js:**
```js
const s = io('http://192.168.1.5:5000', ...)
```

Then each person visits `http://192.168.1.5:3000` from their device.
