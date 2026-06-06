import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const AVATARS = ['😊','😎','🚀','🦁','🐼','🦊','🐸','🌙','⚡','🎯','🎮','🌺'];

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ username: '', email: '', password: '', avatar: '😊' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') await login(form.email, form.password);
      else await register(form.username, form.email, form.password, form.avatar);
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong');
    } finally { setLoading(false); }
  };

  return (
    <div style={styles.page}>
      <div style={styles.bg} />
      <div style={styles.card}>
        <div style={styles.logo}>
          <span style={styles.logoIcon}>⬡</span>
          <span style={styles.logoText}>ConnectHub</span>
        </div>
        <h2 style={styles.title}>{mode === 'login' ? 'Welcome back' : 'Create account'}</h2>
        <p style={styles.sub}>{mode === 'login' ? 'Sign in to your workspace' : 'Join the conversation'}</p>

        {error && <div style={styles.error}>{error}</div>}

        <form onSubmit={submit} style={styles.form}>
          {mode === 'register' && (
            <>
              <label style={styles.label}>Username</label>
              <input name="username" value={form.username} onChange={handle} placeholder="cooluser123" required style={styles.input} />
              <label style={styles.label}>Choose your avatar</label>
              <div style={styles.avatarGrid}>
                {AVATARS.map(a => (
                  <button key={a} type="button" onClick={() => setForm(f => ({ ...f, avatar: a }))}
                    style={{ ...styles.avatarBtn, ...(form.avatar === a ? styles.avatarActive : {}) }}>
                    {a}
                  </button>
                ))}
              </div>
            </>
          )}
          <label style={styles.label}>Email</label>
          <input name="email" type="email" value={form.email} onChange={handle} placeholder="you@example.com" required style={styles.input} />
          <label style={styles.label}>Password</label>
          <input name="password" type="password" value={form.password} onChange={handle} placeholder="••••••••" required style={styles.input} />

          <button type="submit" disabled={loading} style={styles.submitBtn}>
            {loading ? '...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <p style={styles.switch}>
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <span onClick={() => { setMode(m => m === 'login' ? 'register' : 'login'); setError(''); }} style={styles.link}>
            {mode === 'login' ? 'Sign up' : 'Sign in'}
          </span>
        </p>
      </div>
    </div>
  );
}

const styles = {
  page: { display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: 'var(--bg)', position: 'relative', overflow: 'hidden' },
  bg: { position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 30% 20%, rgba(79,142,247,0.12) 0%, transparent 60%), radial-gradient(ellipse at 70% 80%, rgba(124,94,244,0.1) 0%, transparent 60%)' },
  card: { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: '40px 44px', width: 420, maxWidth: '92vw', position: 'relative', zIndex: 1, boxShadow: '0 24px 64px rgba(0,0,0,0.4)' },
  logo: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28 },
  logoIcon: { fontSize: 28, color: 'var(--accent)' },
  logoText: { fontFamily: 'var(--mono)', fontSize: 20, fontWeight: 700, color: 'var(--text)', letterSpacing: '-0.5px' },
  title: { fontSize: 24, fontWeight: 700, color: 'var(--text)', marginBottom: 6 },
  sub: { color: 'var(--text2)', fontSize: 14, marginBottom: 28 },
  error: { background: 'rgba(247,90,90,0.12)', border: '1px solid rgba(247,90,90,0.3)', color: 'var(--red)', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: 14 },
  form: { display: 'flex', flexDirection: 'column', gap: 4 },
  label: { fontSize: 12, fontWeight: 600, color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '0.06em', marginTop: 12, marginBottom: 6 },
  input: { background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px', color: 'var(--text)', fontSize: 15, width: '100%', transition: 'border-color 0.2s' },
  avatarGrid: { display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  avatarBtn: { width: 40, height: 40, borderRadius: 8, background: 'var(--surface2)', border: '2px solid transparent', fontSize: 20, cursor: 'pointer', transition: 'all 0.15s' },
  avatarActive: { border: '2px solid var(--accent)', background: 'rgba(79,142,247,0.15)' },
  submitBtn: { marginTop: 22, background: 'var(--accent)', color: '#fff', padding: '12px', borderRadius: 10, fontWeight: 700, fontSize: 15, width: '100%' },
  switch: { marginTop: 20, textAlign: 'center', color: 'var(--text2)', fontSize: 14 },
  link: { color: 'var(--accent)', cursor: 'pointer', fontWeight: 600 },
};
