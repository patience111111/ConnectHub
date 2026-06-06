import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

export default function ChatPage() {
  const { user, logout } = useAuth();
  const { socket, onlineUsers } = useSocket();
  const [rooms, setRooms] = useState([]);
  const [users, setUsers] = useState([]);
  const [active, setActive] = useState(null); // { type:'room'|'dm', id, name }
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState([]);
  const [newRoom, setNewRoom] = useState('');
  const [showNewRoom, setShowNewRoom] = useState(false);
  const [sideTab, setSideTab] = useState('rooms');
  const messagesEndRef = useRef(null);
  const typingTimer = useRef(null);

  useEffect(() => {
    axios.get('/api/rooms').then(r => setRooms(r.data));
    axios.get('/api/users').then(r => setUsers(r.data));
  }, []);

  useEffect(() => {
    if (messagesEndRef.current) messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!socket) return;
    const handleRoomMsg = (msg) => {
      if (active?.type === 'room' && msg.room_id === active.id)
        setMessages(m => [...m, msg]);
    };
    const handleDmMsg = (msg) => {
      if (active?.type === 'dm' && (msg.sender_id === active.id || msg.receiver_id === active.id))
        setMessages(m => [...m, msg]);
    };
    const handleTypingStart = ({ username: uname, roomId, receiverId }) => {
      if ((active?.type === 'room' && roomId === active.id) || (active?.type === 'dm' && receiverId === user.id))
        setTyping(t => t.includes(uname) ? t : [...t, uname]);
    };
    const handleTypingStop = ({ username: uname }) => setTyping(t => t.filter(u => u !== uname));

    socket.on('room:message', handleRoomMsg);
    socket.on('dm:message', handleDmMsg);
    socket.on('typing:start', handleTypingStart);
    socket.on('typing:stop', handleTypingStop);
    return () => {
      socket.off('room:message', handleRoomMsg);
      socket.off('dm:message', handleDmMsg);
      socket.off('typing:start', handleTypingStart);
      socket.off('typing:stop', handleTypingStop);
    };
  }, [socket, active, user]);

  const selectRoom = useCallback(async (room) => {
    setActive({ type: 'room', id: room.id, name: room.name });
    setMessages([]);
    setTyping([]);
    const res = await axios.get(`/api/rooms/${room.id}/messages`);
    setMessages(res.data);
    socket?.emit('room:join', room.id);
  }, [socket]);

  const selectDm = useCallback(async (u) => {
    setActive({ type: 'dm', id: u.id, name: u.username, avatar: u.avatar });
    setMessages([]);
    setTyping([]);
    const res = await axios.get(`/api/users/dm/${u.id}`);
    setMessages(res.data);
  }, []);

  const send = () => {
    if (!input.trim() || !active || !socket) return;
    if (active.type === 'room') socket.emit('room:message', { roomId: active.id, content: input });
    else socket.emit('dm:message', { receiverId: active.id, content: input });
    setInput('');
    socket.emit('typing:stop', active.type === 'room' ? { roomId: active.id } : { receiverId: active.id });
  };

  const handleInputChange = (e) => {
    setInput(e.target.value);
    if (!socket || !active) return;
    const payload = active.type === 'room' ? { roomId: active.id } : { receiverId: active.id };
    socket.emit('typing:start', payload);
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => socket.emit('typing:stop', payload), 2000);
  };

  const handleKey = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } };

  const createRoom = async () => {
    if (!newRoom.trim()) return;
    const res = await axios.post('/api/rooms', { name: newRoom });
    setRooms(r => [...r, res.data]);
    setNewRoom('');
    setShowNewRoom(false);
    selectRoom(res.data);
  };

  const isOnline = (userId) => onlineUsers.some(u => u.userId === userId);

  const formatTime = (ts) => {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div style={S.app}>
      {/* Sidebar */}
      <div style={S.sidebar}>
        <div style={S.sideHeader}>
          <div style={S.brandRow}>
            <span style={S.brandIcon}>⬡</span>
            <span style={S.brandName}>ConnectHub</span>
          </div>
          <div style={S.userRow}>
            <span style={S.avatar}>{user.avatar}</span>
            <div>
              <div style={S.userName}>{user.username}</div>
              <div style={S.userStatus}>● Online</div>
            </div>
            <button onClick={logout} style={S.logoutBtn} title="Logout">⏻</button>
          </div>
        </div>

        <div style={S.tabs}>
          <button onClick={() => setSideTab('rooms')} style={{ ...S.tab, ...(sideTab === 'rooms' ? S.tabActive : {}) }}>Rooms</button>
          <button onClick={() => setSideTab('dms')} style={{ ...S.tab, ...(sideTab === 'dms' ? S.tabActive : {}) }}>Direct</button>
        </div>

        <div style={S.sideContent}>
          {sideTab === 'rooms' ? (
            <>
              <div style={S.sectionHeader}>
                <span>CHANNELS</span>
                <button onClick={() => setShowNewRoom(v => !v)} style={S.addBtn}>+</button>
              </div>
              {showNewRoom && (
                <div style={S.newRoomRow}>
                  <input value={newRoom} onChange={e => setNewRoom(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && createRoom()}
                    placeholder="room-name" style={S.newRoomInput} autoFocus />
                  <button onClick={createRoom} style={S.createBtn}>Create</button>
                </div>
              )}
              {rooms.map(r => (
                <button key={r.id} onClick={() => selectRoom(r)}
                  style={{ ...S.item, ...(active?.type === 'room' && active.id === r.id ? S.itemActive : {}) }}>
                  <span style={S.hashIcon}>#</span>
                  <span>{r.name}</span>
                </button>
              ))}
            </>
          ) : (
            <>
              <div style={S.sectionHeader}><span>PEOPLE ({users.length})</span></div>
              {users.map(u => (
                <button key={u.id} onClick={() => selectDm(u)}
                  style={{ ...S.item, ...(active?.type === 'dm' && active.id === u.id ? S.itemActive : {}) }}>
                  <span style={S.dmAvatar}>{u.avatar}</span>
                  <span style={{ flex: 1, textAlign: 'left' }}>{u.username}</span>
                  <span style={{ ...S.dot, background: isOnline(u.id) ? 'var(--green)' : 'var(--text3)' }} />
                </button>
              ))}
            </>
          )}
        </div>

        <div style={S.onlineBar}>
          <span style={S.onlineLabel}>Online now: {onlineUsers.length}</span>
          <div style={S.onlineAvatars}>
            {onlineUsers.slice(0, 6).map((u, i) => (
              <span key={i} style={S.onlineAvatar} title={u.username}>{u.avatar}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Main */}
      <div style={S.main}>
        {active ? (
          <>
            <div style={S.chatHeader}>
              <div style={S.chatTitle}>
                {active.type === 'room' ? <span style={S.hashBig}>#</span> : <span style={S.dmAvatarBig}>{active.avatar}</span>}
                <span style={S.chatName}>{active.name}</span>
              </div>
              {active.type === 'dm' && (
                <span style={{ ...S.statusPill, background: isOnline(active.id) ? 'rgba(62,207,142,0.15)' : 'rgba(90,100,120,0.2)', color: isOnline(active.id) ? 'var(--green)' : 'var(--text3)' }}>
                  {isOnline(active.id) ? '● Online' : '○ Offline'}
                </span>
              )}
            </div>

            <div style={S.messages}>
              {messages.length === 0 && (
                <div style={S.empty}>
                  <div style={S.emptyIcon}>{active.type === 'room' ? '💬' : active.avatar}</div>
                  <div style={S.emptyText}>Start of {active.type === 'room' ? `#${active.name}` : `your chat with ${active.name}`}</div>
                </div>
              )}
              {messages.map((m, i) => {
                const isMine = m.sender_id === user.id;
                const showHeader = i === 0 || messages[i-1].sender_id !== m.sender_id;
                return (
                  <div key={m.id} style={{ ...S.msgWrap, ...(isMine ? S.msgWrapMine : {}) }}>
                    {!isMine && showHeader && <div style={S.msgMeta}><span style={S.msgAvatar}>{m.avatar}</span><span style={S.msgUsername}>{m.username}</span><span style={S.msgTime}>{formatTime(m.created_at)}</span></div>}
                    <div style={{ ...S.bubble, ...(isMine ? S.bubbleMine : S.bubbleOther) }}>
                      {m.content}
                      {isMine && <span style={S.myTime}>{formatTime(m.created_at)}</span>}
                    </div>
                  </div>
                );
              })}
              {typing.length > 0 && (
                <div style={S.typingIndicator}>{typing.join(', ')} {typing.length === 1 ? 'is' : 'are'} typing<span style={S.dots}>...</span></div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div style={S.inputArea}>
              <input value={input} onChange={handleInputChange} onKeyDown={handleKey}
                placeholder={`Message ${active.type === 'room' ? '#' : ''}${active.name}`}
                style={S.textInput} />
              <button onClick={send} disabled={!input.trim()} style={{ ...S.sendBtn, opacity: input.trim() ? 1 : 0.4 }}>
                ➤
              </button>
            </div>
          </>
        ) : (
          <div style={S.welcome}>
            <div style={S.welcomeIcon}>⬡</div>
            <h2 style={S.welcomeTitle}>Welcome to ConnectHub</h2>
            <p style={S.welcomeSub}>Select a channel or person to start chatting</p>
          </div>
        )}
      </div>
    </div>
  );
}

const S = {
  app: { display: 'flex', height: '100vh', width: '100vw', overflow: 'hidden', background: 'var(--bg)' },
  sidebar: { width: 260, minWidth: 220, background: 'var(--surface)', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', flexShrink: 0 },
  sideHeader: { padding: '18px 16px 12px', borderBottom: '1px solid var(--border)' },
  brandRow: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 },
  brandIcon: { fontSize: 22, color: 'var(--accent)' },
  brandName: { fontFamily: 'var(--mono)', fontWeight: 700, fontSize: 16, color: 'var(--text)' },
  userRow: { display: 'flex', alignItems: 'center', gap: 10 },
  avatar: { fontSize: 26, lineHeight: 1 },
  userName: { fontSize: 13, fontWeight: 600, color: 'var(--text)' },
  userStatus: { fontSize: 11, color: 'var(--green)' },
  logoutBtn: { marginLeft: 'auto', background: 'transparent', color: 'var(--text3)', fontSize: 16, padding: '4px 6px', borderRadius: 6 },
  tabs: { display: 'flex', borderBottom: '1px solid var(--border)' },
  tab: { flex: 1, padding: '10px', background: 'transparent', color: 'var(--text2)', fontSize: 13, fontWeight: 600 },
  tabActive: { color: 'var(--accent)', borderBottom: '2px solid var(--accent)' },
  sideContent: { flex: 1, overflowY: 'auto', padding: '8px 0' },
  sectionHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 16px 4px', color: 'var(--text3)', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em' },
  addBtn: { background: 'transparent', color: 'var(--text2)', fontSize: 18, padding: '0 2px', borderRadius: 4, lineHeight: 1 },
  newRoomRow: { display: 'flex', gap: 6, padding: '6px 12px' },
  newRoomInput: { flex: 1, background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 6, padding: '6px 10px', color: 'var(--text)', fontSize: 13 },
  createBtn: { background: 'var(--accent)', color: '#fff', borderRadius: 6, padding: '6px 10px', fontSize: 12, fontWeight: 600 },
  item: { display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '8px 16px', background: 'transparent', color: 'var(--text2)', fontSize: 14, textAlign: 'left', borderRadius: 0, transition: 'all 0.15s' },
  itemActive: { background: 'rgba(79,142,247,0.12)', color: 'var(--accent)' },
  hashIcon: { color: 'var(--text3)', fontWeight: 700, fontSize: 15, width: 16, textAlign: 'center' },
  dmAvatar: { fontSize: 18 },
  dot: { width: 8, height: 8, borderRadius: '50%', flexShrink: 0 },
  onlineBar: { padding: '12px 16px', borderTop: '1px solid var(--border)' },
  onlineLabel: { display: 'block', fontSize: 11, color: 'var(--text3)', marginBottom: 6, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' },
  onlineAvatars: { display: 'flex', gap: 4 },
  onlineAvatar: { fontSize: 20 },
  main: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' },
  chatHeader: { padding: '14px 24px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12, background: 'var(--surface)', flexShrink: 0 },
  chatTitle: { display: 'flex', alignItems: 'center', gap: 8 },
  hashBig: { color: 'var(--accent)', fontWeight: 700, fontSize: 20 },
  dmAvatarBig: { fontSize: 24 },
  chatName: { fontSize: 16, fontWeight: 700, color: 'var(--text)' },
  statusPill: { fontSize: 12, padding: '3px 10px', borderRadius: 20, fontWeight: 600 },
  messages: { flex: 1, overflowY: 'auto', padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: 2 },
  empty: { margin: 'auto', textAlign: 'center', padding: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { color: 'var(--text2)', fontSize: 15 },
  msgWrap: { display: 'flex', flexDirection: 'column', maxWidth: '70%', alignSelf: 'flex-start', marginBottom: 4 },
  msgWrapMine: { alignSelf: 'flex-end' },
  msgMeta: { display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3, padding: '0 2px' },
  msgAvatar: { fontSize: 16 },
  msgUsername: { fontSize: 12, fontWeight: 700, color: 'var(--text2)' },
  msgTime: { fontSize: 11, color: 'var(--text3)' },
  bubble: { padding: '9px 14px', borderRadius: 14, fontSize: 14, lineHeight: 1.5, wordBreak: 'break-word', position: 'relative' },
  bubbleOther: { background: 'var(--surface2)', color: 'var(--text)', borderTopLeftRadius: 4 },
  bubbleMine: { background: 'var(--accent)', color: '#fff', borderTopRightRadius: 4, paddingBottom: 18 },
  myTime: { position: 'absolute', bottom: 4, right: 10, fontSize: 10, opacity: 0.7 },
  typingIndicator: { fontSize: 12, color: 'var(--text2)', fontStyle: 'italic', padding: '4px 0' },
  dots: { display: 'inline-block', animation: 'blink 1s infinite' },
  inputArea: { padding: '14px 20px', borderTop: '1px solid var(--border)', display: 'flex', gap: 10, alignItems: 'center', background: 'var(--surface)', flexShrink: 0 },
  textInput: { flex: 1, background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 10, padding: '11px 16px', color: 'var(--text)', fontSize: 15 },
  sendBtn: { background: 'var(--accent)', color: '#fff', width: 42, height: 42, borderRadius: 10, fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.15s' },
  welcome: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, padding: 40 },
  welcomeIcon: { fontSize: 64, color: 'var(--accent)', marginBottom: 20 },
  welcomeTitle: { fontSize: 26, fontWeight: 700, color: 'var(--text)', marginBottom: 10 },
  welcomeSub: { color: 'var(--text2)', fontSize: 16 },
};
