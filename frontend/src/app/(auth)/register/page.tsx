'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';

const ROLES = [
  { value: 'student', label: 'Student', icon: '🎒', desc: 'Access courses & assignments' },
  { value: 'teacher', label: 'Teacher', icon: '👩‍🏫', desc: 'Create & manage classes' },
  { value: 'parent', label: 'Parent', icon: '👨‍👩‍👧', desc: "Monitor child's progress" },
];

const cardStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.05)',
  backdropFilter: 'blur(20px)',
  borderRadius: '20px',
  padding: '32px',
  border: '1px solid rgba(255,255,255,0.1)',
  boxShadow: '0 25px 50px rgba(0,0,0,0.4)',
};

export default function RegisterPage() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ name:'', email:'', password:'', role:'student', college:'', department:'', phone:'' });
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const { setAuth } = useAuthStore();
  const router = useRouter();

  const handleGoogleSignUp = async () => {
    setGoogleLoading(true);
    setError('');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken();
      const { data } = await api.post('/auth/google', { idToken, role: form.role });
      setAuth(data.user, data.token);
      router.push('/dashboard');
    } catch (err: any) {
      if (err.code === 'auth/popup-closed-by-user') {
        setError('Sign-in popup was closed. Please try again.');
      } else if (err.code !== 'auth/cancelled-popup-request') {
        setError(err.response?.data?.message || err.message || 'Google sign-up failed.');
      }
    } finally { setGoogleLoading(false); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const { data } = await api.post('/auth/register', form);
      setAuth(data.user, data.token);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Registration failed.');
      setStep(1);
    } finally { setLoading(false); }
  };

  const inpStyle: React.CSSProperties = {
    width:'100%', padding:'12px 16px', borderRadius:'10px',
    background:'rgba(255,255,255,0.07)', border:'1px solid rgba(255,255,255,0.15)',
    color:'white', fontSize:'0.9rem', outline:'none', boxSizing:'border-box',
  };

  return (
    <div style={{ minHeight:'100vh', background:'linear-gradient(135deg,#0f172a,#1e1b4b,#0f172a)', display:'flex', alignItems:'center', justifyContent:'center', padding:'20px' }}>
      <div style={{ width:'100%', maxWidth:'480px' }}>
        <div style={{ textAlign:'center', marginBottom:'24px' }}>
          <div style={{ fontSize:'2.5rem' }}>🎓</div>
          <h1 style={{ fontSize:'1.8rem', fontWeight:800, background:'linear-gradient(135deg,#4f46e5,#06b6d4)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', margin:'6px 0 0' }}>GraamShiksha</h1>
          <p style={{ color:'#94a3b8', fontSize:'0.85rem', margin:'4px 0 0' }}>Create your account</p>
        </div>

        {/* Progress */}
        <div style={{ display:'flex', gap:'8px', marginBottom:'20px' }}>
          {[1,2].map(s => (
            <div key={s} style={{ flex:1, height:'4px', borderRadius:'2px', background: step >= s ? 'linear-gradient(90deg,#4f46e5,#06b6d4)' : 'rgba(255,255,255,0.1)', transition:'background 0.3s' }} />
          ))}
        </div>

        <div style={cardStyle}>
          {error && (
            <div style={{ background:'rgba(239,68,68,0.15)', border:'1px solid rgba(239,68,68,0.4)', borderRadius:'10px', padding:'12px 16px', color:'#fca5a5', fontSize:'0.875rem', marginBottom:'20px' }}>
              ⚠️ {error}
            </div>
          )}

          {/* Google Sign-Up */}
          <button
            id="google-signup"
            type="button"
            onClick={handleGoogleSignUp}
            disabled={googleLoading || loading}
            style={{
              width: '100%', padding: '12px 16px', borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.08)',
              color: 'white', fontSize: '0.95rem', fontWeight: 600,
              cursor: googleLoading ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
              transition: 'all 0.2s ease', opacity: googleLoading ? 0.6 : 1, marginBottom: '20px',
            }}
          >
            {googleLoading ? '⏳ Connecting...' : (
              <>
                <svg width="20" height="20" viewBox="0 0 48 48">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                </svg>
                Sign up with Google
              </>
            )}
          </button>

          {/* Divider */}
          <div style={{ display:'flex', alignItems:'center', gap:'12px', marginBottom:'20px' }}>
            <div style={{ flex:1, height:'1px', background:'rgba(255,255,255,0.12)' }} />
            <span style={{ color:'#64748b', fontSize:'0.78rem', fontWeight:500, letterSpacing:'0.05em' }}>OR REGISTER MANUALLY</span>
            <div style={{ flex:1, height:'1px', background:'rgba(255,255,255,0.12)' }} />
          </div>

          {step === 1 && (
            <div style={{ display:'flex', flexDirection:'column', gap:'16px' }}>
              <h2 style={{ color:'white', fontWeight:700, fontSize:'1.2rem', margin:'0 0 4px' }}>Choose your role</h2>
              {ROLES.map(r => (
                <button key={r.value} type="button" onClick={() => setForm(p => ({ ...p, role: r.value }))}
                  style={{ padding:'14px 16px', borderRadius:'12px', border:`2px solid ${form.role===r.value ? '#4f46e5' : 'rgba(255,255,255,0.1)'}`, background: form.role===r.value ? 'rgba(79,70,229,0.2)' : 'rgba(255,255,255,0.03)', color:'white', cursor:'pointer', textAlign:'left', display:'flex', alignItems:'center', gap:'14px', transition:'all 0.2s' }}>
                  <span style={{ fontSize:'1.5rem' }}>{r.icon}</span>
                  <div>
                    <div style={{ fontWeight:600 }}>{r.label}</div>
                    <div style={{ fontSize:'0.78rem', color:'#94a3b8' }}>{r.desc}</div>
                  </div>
                  {form.role===r.value && <span style={{ marginLeft:'auto', color:'#4f46e5' }}>✓</span>}
                </button>
              ))}
              {form.role === 'teacher' && (
                <div style={{ background:'rgba(245,158,11,0.1)', border:'1px solid rgba(245,158,11,0.3)', borderRadius:'10px', padding:'10px 14px', color:'#fbbf24', fontSize:'0.82rem' }}>
                  ℹ️ Teacher accounts require admin approval before activation.
                </div>
              )}
              <button type="button" onClick={() => setStep(2)}
                style={{ padding:'13px', borderRadius:'10px', border:'none', cursor:'pointer', background:'linear-gradient(135deg,#4f46e5,#6366f1)', color:'white', fontWeight:700, fontSize:'1rem' }}>
                Continue →
              </button>
            </div>
          )}

          {step === 2 && (
            <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:'14px' }}>
              <h2 style={{ color:'white', fontWeight:700, fontSize:'1.2rem', margin:'0 0 4px' }}>Your details</h2>
              {(['name','email','phone','password','college','department'] as const).map(field => (
                <div key={field}>
                  <label style={{ color:'#94a3b8', fontSize:'0.78rem', fontWeight:600, letterSpacing:'0.05em', display:'block', marginBottom:'6px' }}>
                    {field.toUpperCase().replace('_',' ')}
                    {['phone','department'].includes(field) ? ' (optional)' : ''}
                  </label>
                  <input
                    id={`reg-${field}`}
                    type={field === 'password' ? 'password' : field === 'email' ? 'email' : 'text'}
                    required={!['phone','department'].includes(field)}
                    value={form[field]}
                    onChange={e => setForm(p => ({ ...p, [field]: e.target.value }))}
                    placeholder={{ name:'John Doe', email:'you@college.edu', phone:'+91 98765 43210', password:'Min 6 characters', college:'Government Degree College', department:'Computer Science' }[field]}
                    style={inpStyle}
                    onFocus={e => e.target.style.borderColor='#4f46e5'}
                    onBlur={e => e.target.style.borderColor='rgba(255,255,255,0.15)'}
                  />
                </div>
              ))}
              <div style={{ display:'flex', gap:'10px', marginTop:'6px' }}>
                <button type="button" onClick={() => setStep(1)}
                  style={{ flex:1, padding:'12px', borderRadius:'10px', border:'1px solid rgba(255,255,255,0.2)', background:'transparent', color:'white', fontWeight:600, cursor:'pointer' }}>
                  ← Back
                </button>
                <button id="register-submit" type="submit" disabled={loading}
                  style={{ flex:2, padding:'12px', borderRadius:'10px', border:'none', cursor: loading ? 'not-allowed' : 'pointer', background: loading ? 'rgba(79,70,229,0.5)' : 'linear-gradient(135deg,#4f46e5,#6366f1)', color:'white', fontWeight:700, fontSize:'1rem' }}>
                  {loading ? '⏳ Creating...' : '🚀 Create Account'}
                </button>
              </div>
            </form>
          )}
        </div>

        <p style={{ textAlign:'center', color:'#94a3b8', fontSize:'0.875rem', marginTop:'20px' }}>
          Already have an account?{' '}
          <Link href="/login" style={{ color:'#818cf8', fontWeight:600, textDecoration:'none' }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
