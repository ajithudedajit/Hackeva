'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';

const DEMO_CREDS = [
  { role: 'Admin', email: 'admin@graamshiksha.in', password: 'admin123', color: '#ef4444' },
  { role: 'Teacher', email: 'teacher@graamshiksha.in', password: 'teacher123', color: '#f59e0b' },
  { role: 'Student', email: 'student@graamshiksha.in', password: 'student123', color: '#10b981' },
  { role: 'Parent', email: 'parent@graamshiksha.in', password: 'parent123', color: '#6366f1' },
];

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPw, setShowPw] = useState(false);
  const { setAuth } = useAuthStore();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/auth/login', form);
      setAuth(data.user, data.token);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setError('');
    try {
      // Sign in with Google via Firebase popup
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken();

      // Send the Firebase ID token to our backend for verification
      const { data } = await api.post('/auth/google', { idToken });
      setAuth(data.user, data.token);
      router.push('/dashboard');
    } catch (err: any) {
      // Handle Firebase-specific errors
      if (err.code === 'auth/popup-closed-by-user') {
        setError('Sign-in popup was closed. Please try again.');
      } else if (err.code === 'auth/cancelled-popup-request') {
        // Ignore — user opened multiple popups
      } else {
        setError(err.response?.data?.message || err.message || 'Google sign-in failed.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const fillDemo = (email: string, password: string) => {
    setForm({ email, password });
    setError('');
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Background orbs */}
      <div style={{ position:'absolute', top:'-100px', left:'-100px', width:'400px', height:'400px', borderRadius:'50%', background:'radial-gradient(circle, rgba(79,70,229,0.15) 0%, transparent 70%)', pointerEvents:'none' }} />
      <div style={{ position:'absolute', bottom:'-100px', right:'-100px', width:'400px', height:'400px', borderRadius:'50%', background:'radial-gradient(circle, rgba(6,182,212,0.15) 0%, transparent 70%)', pointerEvents:'none' }} />

      <div style={{ width:'100%', maxWidth:'440px', position:'relative', zIndex:1 }}>
        {/* Logo */}
        <div style={{ textAlign:'center', marginBottom:'32px' }}>
          <div style={{ fontSize:'3rem', marginBottom:'8px' }}>🎓</div>
          <h1 style={{ fontSize:'2rem', fontWeight:800, background:'linear-gradient(135deg,#4f46e5,#06b6d4)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', margin:0 }}>
            GraamShiksha
          </h1>
          <p style={{ color:'#94a3b8', marginTop:'6px', fontSize:'0.9rem' }}>Education for Every Village</p>
        </div>

        {/* Card */}
        <div style={{ background:'rgba(255,255,255,0.05)', backdropFilter:'blur(20px)', borderRadius:'20px', padding:'32px', border:'1px solid rgba(255,255,255,0.1)', boxShadow:'0 25px 50px rgba(0,0,0,0.4)' }}>
          <h2 style={{ color:'white', fontWeight:700, fontSize:'1.4rem', margin:'0 0 24px 0' }}>Welcome back</h2>

          {error && (
            <div style={{ background:'rgba(239,68,68,0.15)', border:'1px solid rgba(239,68,68,0.4)', borderRadius:'10px', padding:'12px 16px', color:'#fca5a5', fontSize:'0.875rem', marginBottom:'20px' }}>
              ⚠️ {error}
            </div>
          )}

          {/* Google Sign-In Button */}
          <button
            id="google-signin"
            type="button"
            onClick={handleGoogleSignIn}
            disabled={googleLoading || loading}
            style={{
              width: '100%',
              padding: '12px 16px',
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.2)',
              background: 'rgba(255,255,255,0.08)',
              color: 'white',
              fontSize: '0.95rem',
              fontWeight: 600,
              cursor: googleLoading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              transition: 'all 0.2s ease',
              opacity: googleLoading ? 0.6 : 1,
              marginBottom: '20px',
            }}
            onMouseEnter={e => {
              if (!googleLoading) {
                (e.target as HTMLElement).style.background = 'rgba(255,255,255,0.14)';
                (e.target as HTMLElement).style.borderColor = 'rgba(255,255,255,0.35)';
              }
            }}
            onMouseLeave={e => {
              (e.target as HTMLElement).style.background = 'rgba(255,255,255,0.08)';
              (e.target as HTMLElement).style.borderColor = 'rgba(255,255,255,0.2)';
            }}
          >
            {googleLoading ? (
              '⏳ Connecting...'
            ) : (
              <>
                <svg width="20" height="20" viewBox="0 0 48 48">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                </svg>
                Continue with Google
              </>
            )}
          </button>

          {/* Divider */}
          <div style={{ display:'flex', alignItems:'center', gap:'12px', marginBottom:'20px' }}>
            <div style={{ flex:1, height:'1px', background:'rgba(255,255,255,0.12)' }} />
            <span style={{ color:'#64748b', fontSize:'0.78rem', fontWeight:500, letterSpacing:'0.05em' }}>OR</span>
            <div style={{ flex:1, height:'1px', background:'rgba(255,255,255,0.12)' }} />
          </div>

          <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:'16px' }}>
            <div>
              <label style={{ color:'#94a3b8', fontSize:'0.8rem', fontWeight:600, letterSpacing:'0.05em', display:'block', marginBottom:'6px' }}>EMAIL ADDRESS</label>
              <input
                id="login-email"
                type="email"
                required
                value={form.email}
                onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                placeholder="you@college.edu"
                style={{
                  width:'100%', padding:'12px 16px', borderRadius:'10px',
                  background:'rgba(255,255,255,0.07)', border:'1px solid rgba(255,255,255,0.15)',
                  color:'white', fontSize:'0.95rem', outline:'none', boxSizing:'border-box',
                  transition:'border-color 0.2s',
                }}
                onFocus={e => e.target.style.borderColor='#4f46e5'}
                onBlur={e => e.target.style.borderColor='rgba(255,255,255,0.15)'}
              />
            </div>

            <div>
              <label style={{ color:'#94a3b8', fontSize:'0.8rem', fontWeight:600, letterSpacing:'0.05em', display:'block', marginBottom:'6px' }}>PASSWORD</label>
              <div style={{ position:'relative' }}>
                <input
                  id="login-password"
                  type={showPw ? 'text' : 'password'}
                  required
                  value={form.password}
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  placeholder="••••••••"
                  style={{
                    width:'100%', padding:'12px 48px 12px 16px', borderRadius:'10px',
                    background:'rgba(255,255,255,0.07)', border:'1px solid rgba(255,255,255,0.15)',
                    color:'white', fontSize:'0.95rem', outline:'none', boxSizing:'border-box',
                  }}
                  onFocus={e => e.target.style.borderColor='#4f46e5'}
                  onBlur={e => e.target.style.borderColor='rgba(255,255,255,0.15)'}
                />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  style={{ position:'absolute', right:'12px', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'#94a3b8', cursor:'pointer', fontSize:'1rem' }}>
                  {showPw ? '🙈' : '👁️'}
                </button>
              </div>
            </div>

            <button id="login-submit" type="submit" disabled={loading || googleLoading}
              style={{
                padding:'13px', borderRadius:'10px', border:'none', cursor: loading ? 'not-allowed' : 'pointer',
                background: loading ? 'rgba(79,70,229,0.5)' : 'linear-gradient(135deg,#4f46e5,#6366f1)',
                color:'white', fontWeight:700, fontSize:'1rem', marginTop:'4px',
                boxShadow:'0 4px 15px rgba(79,70,229,0.4)', transition:'all 0.2s',
              }}>
              {loading ? '⏳ Signing in...' : '→ Sign In'}
            </button>
          </form>

          <p style={{ textAlign:'center', color:'#94a3b8', fontSize:'0.875rem', marginTop:'24px' }}>
            Don't have an account?{' '}
            <Link href="/register" style={{ color:'#818cf8', fontWeight:600, textDecoration:'none' }}>
              Register here
            </Link>
          </p>
        </div>

        {/* Demo Credentials */}
        <div style={{ marginTop:'20px', background:'rgba(255,255,255,0.03)', borderRadius:'16px', padding:'20px', border:'1px solid rgba(255,255,255,0.08)' }}>
          <p style={{ color:'#94a3b8', fontSize:'0.78rem', fontWeight:600, letterSpacing:'0.05em', margin:'0 0 12px 0', textAlign:'center' }}>DEMO ACCOUNTS — CLICK TO FILL</p>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'8px' }}>
            {DEMO_CREDS.map(c => (
              <button key={c.role} onClick={() => fillDemo(c.email, c.password)}
                style={{
                  padding:'8px 12px', borderRadius:'8px', border:`1px solid ${c.color}40`,
                  background:`${c.color}15`, color:c.color, fontSize:'0.8rem', fontWeight:600,
                  cursor:'pointer', transition:'all 0.2s', textAlign:'center',
                }}>
                {c.role}
              </button>
            ))}
          </div>
        </div>

        <p style={{ textAlign:'center', marginTop:'20px' }}>
          <Link href="/" style={{ color:'#64748b', fontSize:'0.85rem', textDecoration:'none' }}>← Back to Home</Link>
        </p>
      </div>
    </div>
  );
}
