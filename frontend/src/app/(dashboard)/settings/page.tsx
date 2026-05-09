'use client';
import { useState } from 'react';
import { useAuthStore, useLangStore } from '@/lib/store';
import api from '@/lib/api';

const LANGS = [
  { value: 'en' as const, label: 'English', flag: '🇬🇧' },
  { value: 'hi' as const, label: 'हिंदी (Hindi)', flag: '🇮🇳' },
  { value: 'kn' as const, label: 'ಕನ್ನಡ (Kannada)', flag: '🇮🇳' },
];

export default function SettingsPage() {
  const { user, updateUser, logout } = useAuthStore();
  const { lang, setLang } = useLangStore();
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    college: user?.college || '',
    department: user?.department || '',
    phone: (user as any)?.phone || '',
    bio: (user as any)?.bio || '',
  });
  const [passwordForm, setPasswordForm] = useState({ current: '', new: '', confirm: '' });
  const [profileLoading, setProfileLoading] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [activeTab, setActiveTab] = useState<'profile' | 'password' | 'notifications' | 'appearance' | 'about'>('profile');
  const [notifPrefs, setNotifPrefs] = useState({ email: true, assignments: true, attendance: true, chat: true, announcements: true });

  const showSuccess = (msg: string) => { setSuccessMsg(msg); setErrorMsg(''); setTimeout(() => setSuccessMsg(''), 3000); };
  const showError = (msg: string) => { setErrorMsg(msg); setSuccessMsg(''); setTimeout(() => setErrorMsg(''), 4000); };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileLoading(true);
    try {
      const { data } = await api.put('/auth/profile', profileForm);
      updateUser(data.user || profileForm);
      showSuccess('Profile updated successfully!');
    } catch (err: any) {
      showError(err.response?.data?.message || 'Failed to update profile.');
    }
    setProfileLoading(false);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.new !== passwordForm.confirm) { showError('New passwords do not match.'); return; }
    if (passwordForm.new.length < 6) { showError('Password must be at least 6 characters.'); return; }
    setPwLoading(true);
    try {
      await api.put('/auth/password', { currentPassword: passwordForm.current, newPassword: passwordForm.new });
      setPasswordForm({ current: '', new: '', confirm: '' });
      showSuccess('Password changed successfully!');
    } catch (err: any) {
      showError(err.response?.data?.message || 'Failed to change password.');
    }
    setPwLoading(false);
  };

  const tabs = [
    { key: 'profile' as const, icon: '👤', label: 'Edit Profile' },
    { key: 'password' as const, icon: '🔒', label: 'Security' },
    { key: 'notifications' as const, icon: '🔔', label: 'Notifications' },
    { key: 'appearance' as const, icon: '🎨', label: 'Appearance' },
    { key: 'about' as const, icon: 'ℹ️', label: 'About' },
  ];

  const labelStyle: React.CSSProperties = { color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', display: 'block', marginBottom: 6 };
  const inputStyle: React.CSSProperties = { width: '100%', padding: '11px 14px', borderRadius: 12, background: 'var(--card-light)', border: '1.5px solid var(--border-light)', color: 'var(--text-light)', fontSize: '0.9rem', outline: 'none', transition: 'border-color 0.2s, box-shadow 0.2s', boxSizing: 'border-box' };

  const ToggleSwitch = ({ checked, onChange }: { checked: boolean; onChange: () => void }) => (
    <button onClick={onChange} style={{ width: 44, height: 24, borderRadius: 12, border: 'none', background: checked ? 'linear-gradient(135deg, #6366f1, #4f46e5)' : 'var(--border-light)', cursor: 'pointer', position: 'relative', transition: 'background 0.3s', flexShrink: 0 }}>
      <div style={{ width: 18, height: 18, borderRadius: '50%', background: 'white', position: 'absolute', top: 3, left: checked ? 23 : 3, transition: 'left 0.3s cubic-bezier(0.4,0,0.2,1)', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
    </button>
  );

  return (
    <div style={{ maxWidth: 1100 }}>
      {/* Page Header */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
          <div style={{ width: 44, height: 44, borderRadius: 14, background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>⚙️</div>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>Settings</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0 }}>Manage your account, preferences & security</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      {successMsg && (
        <div style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: 14, padding: '14px 18px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: '1.1rem' }}>✅</span>
          <span style={{ fontWeight: 600, fontSize: '0.9rem', color: '#059669' }}>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 14, padding: '14px 18px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: '1.1rem' }}>❌</span>
          <span style={{ fontWeight: 600, fontSize: '0.9rem', color: '#dc2626' }}>{errorMsg}</span>
        </div>
      )}

      {/* Two-Column Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 24, alignItems: 'start' }}>

        {/* Left: Sidebar Tabs */}
        <div className="card" style={{ padding: 8, position: 'sticky', top: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {tabs.map(tab => (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                style={{
                  padding: '11px 14px', borderRadius: 12, border: 'none', textAlign: 'left',
                  background: activeTab === tab.key ? 'linear-gradient(135deg, rgba(99,102,241,0.1), rgba(6,182,212,0.06))' : 'transparent',
                  color: activeTab === tab.key ? '#6366f1' : 'var(--text-secondary)',
                  cursor: 'pointer', fontWeight: activeTab === tab.key ? 700 : 500, fontSize: '0.88rem',
                  transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: 10,
                }}>
                <span style={{ fontSize: '1.05rem' }}>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Content */}
        <div className="animate-fadeIn" key={activeTab}>

          {/* ==================== PROFILE TAB ==================== */}
          {activeTab === 'profile' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {/* Avatar Card */}
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.08), rgba(6,182,212,0.05))', padding: '28px 28px 24px', display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
                  <div style={{ width: 80, height: 80, borderRadius: 20, background: 'linear-gradient(135deg, #6366f1, #06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 800, fontSize: '2rem', flexShrink: 0, boxShadow: '0 4px 15px rgba(99,102,241,0.3)' }}>
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 800, fontSize: '1.25rem', marginBottom: 2 }}>{user?.name}</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 6 }}>{user?.email}</div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <span className="badge badge-primary" style={{ textTransform: 'capitalize' }}>🎭 {user?.role}</span>
                      <span className="badge badge-success">🟢 Active</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Profile Form */}
              <div className="card">
                <h3 style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 4, height: 18, borderRadius: 2, background: 'linear-gradient(180deg, #6366f1, #06b6d4)', display: 'inline-block' }} />
                  Personal Information
                </h3>
                <form onSubmit={handleProfileUpdate}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
                    <div>
                      <label style={labelStyle}>Full Name</label>
                      <input id="settings-name" value={profileForm.name} onChange={e => setProfileForm(p => ({ ...p, name: e.target.value }))} style={inputStyle} required placeholder="Your full name" />
                    </div>
                    <div>
                      <label style={labelStyle}>Email Address</label>
                      <input value={user?.email || ''} disabled style={{ ...inputStyle, opacity: 0.6, cursor: 'not-allowed' }} />
                    </div>
                    <div>
                      <label style={labelStyle}>Phone Number</label>
                      <input id="settings-phone" value={profileForm.phone} onChange={e => setProfileForm(p => ({ ...p, phone: e.target.value }))} style={inputStyle} placeholder="+91 98765 43210" />
                    </div>
                    <div>
                      <label style={labelStyle}>Role</label>
                      <input value={user?.role || ''} disabled style={{ ...inputStyle, opacity: 0.6, cursor: 'not-allowed', textTransform: 'capitalize' }} />
                    </div>
                    <div>
                      <label style={labelStyle}>College / Institution</label>
                      <input id="settings-college" value={profileForm.college} onChange={e => setProfileForm(p => ({ ...p, college: e.target.value }))} style={inputStyle} placeholder="Your college name" />
                    </div>
                    <div>
                      <label style={labelStyle}>Department</label>
                      <input id="settings-department" value={profileForm.department} onChange={e => setProfileForm(p => ({ ...p, department: e.target.value }))} style={inputStyle} placeholder="e.g. Computer Science" />
                    </div>
                  </div>
                  <div style={{ marginTop: 18 }}>
                    <label style={labelStyle}>Bio</label>
                    <textarea id="settings-bio" value={profileForm.bio} onChange={e => setProfileForm(p => ({ ...p, bio: e.target.value }))} rows={3}
                      style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }} placeholder="Tell us a bit about yourself..." />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 22 }}>
                    <button id="save-profile-btn" type="submit" disabled={profileLoading} className="btn btn-primary">
                      {profileLoading ? '⏳ Saving...' : '💾 Save Changes'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ==================== SECURITY TAB ==================== */}
          {activeTab === 'password' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div className="card">
                <h3 style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 4, height: 18, borderRadius: 2, background: 'linear-gradient(180deg, #f59e0b, #ef4444)', display: 'inline-block' }} />
                  Change Password
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: 22 }}>Ensure your account stays secure by using a strong password.</p>
                <form onSubmit={handlePasswordChange}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 480 }}>
                    {[
                      { label: 'Current Password', key: 'current', placeholder: 'Enter current password' },
                      { label: 'New Password', key: 'new', placeholder: 'Minimum 6 characters' },
                      { label: 'Confirm New Password', key: 'confirm', placeholder: 'Re-enter new password' },
                    ].map(f => (
                      <div key={f.key}>
                        <label style={labelStyle}>{f.label}</label>
                        <input type="password" value={passwordForm[f.key as keyof typeof passwordForm]}
                          onChange={e => setPasswordForm(p => ({ ...p, [f.key]: e.target.value }))}
                          placeholder={f.placeholder} required style={inputStyle} />
                      </div>
                    ))}
                  </div>
                  <div style={{ marginTop: 22 }}>
                    <button id="change-password-btn" type="submit" disabled={pwLoading} className="btn" style={{ background: pwLoading ? 'rgba(245,158,11,0.5)' : 'linear-gradient(135deg, #f59e0b, #f97316)', color: 'white', fontWeight: 700, border: 'none' }}>
                      {pwLoading ? '⏳ Changing...' : '🔑 Update Password'}
                    </button>
                  </div>
                </form>
              </div>

              {/* Danger Zone */}
              <div style={{ padding: 24, borderRadius: 18, border: '1px solid rgba(239,68,68,0.2)', background: 'rgba(239,68,68,0.03)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
                  <div>
                    <h3 style={{ color: '#ef4444', fontWeight: 700, margin: '0 0 4px', fontSize: '0.95rem' }}>⚠️ Danger Zone</h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', margin: 0 }}>Logging out will clear your local session.</p>
                  </div>
                  <button id="logout-btn" onClick={() => { logout(); window.location.href = '/login'; }} className="btn btn-danger btn-sm">🚪 Logout</button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== NOTIFICATIONS TAB ==================== */}
          {activeTab === 'notifications' && (
            <div className="card">
              <h3 style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 4, height: 18, borderRadius: 2, background: 'linear-gradient(180deg, #8b5cf6, #06b6d4)', display: 'inline-block' }} />
                Notification Preferences
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: 24 }}>Choose what notifications you want to receive.</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                {[
                  { key: 'email', icon: '✉️', label: 'Email Notifications', desc: 'Receive important updates via email' },
                  { key: 'assignments', icon: '📝', label: 'Assignment Alerts', desc: 'New assignments and deadline reminders' },
                  { key: 'attendance', icon: '📅', label: 'Attendance Updates', desc: 'Get notified about attendance records' },
                  { key: 'chat', icon: '💬', label: 'Chat Messages', desc: 'Notifications for new messages' },
                  { key: 'announcements', icon: '📢', label: 'Announcements', desc: 'Course and platform announcements' },
                ].map((item, i, arr) => (
                  <div key={item.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 0', borderBottom: i < arr.length - 1 ? '1px solid var(--border-light)' : 'none', gap: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(99,102,241,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', flexShrink: 0 }}>{item.icon}</div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{item.label}</div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{item.desc}</div>
                      </div>
                    </div>
                    <ToggleSwitch checked={notifPrefs[item.key as keyof typeof notifPrefs]} onChange={() => setNotifPrefs(p => ({ ...p, [item.key]: !p[item.key as keyof typeof notifPrefs] }))} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==================== APPEARANCE TAB ==================== */}
          {activeTab === 'appearance' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {/* Language */}
              <div className="card">
                <h3 style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 4, height: 18, borderRadius: 2, background: 'linear-gradient(180deg, #6366f1, #06b6d4)', display: 'inline-block' }} />
                  Language
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: 18 }}>Choose your preferred interface language.</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
                  {LANGS.map(l => (
                    <button key={l.value} onClick={() => setLang(l.value)}
                      style={{
                        padding: '16px 18px', borderRadius: 14, cursor: 'pointer', textAlign: 'left',
                        border: `2px solid ${lang === l.value ? '#6366f1' : 'var(--border-light)'}`,
                        background: lang === l.value ? 'rgba(99,102,241,0.06)' : 'transparent',
                        color: 'inherit', display: 'flex', alignItems: 'center', gap: 14, transition: 'all 0.2s',
                      }}>
                      <span style={{ fontSize: '1.6rem' }}>{l.flag}</span>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{l.label}</div>
                        {lang === l.value && <div style={{ color: '#6366f1', fontSize: '0.72rem', fontWeight: 700 }}>Active</div>}
                      </div>
                      {lang === l.value && <span style={{ marginLeft: 'auto', color: '#6366f1', fontWeight: 800, fontSize: '1.1rem' }}>✓</span>}
                    </button>
                  ))}
                </div>
              </div>

              {/* Theme Info */}
              <div className="card">
                <h3 style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 4, height: 18, borderRadius: 2, background: 'linear-gradient(180deg, #f59e0b, #ef4444)', display: 'inline-block' }} />
                  Theme
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: 18 }}>Toggle between light and dark mode using the button in the sidebar.</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  <div style={{ padding: 20, borderRadius: 14, border: '2px solid var(--border-light)', textAlign: 'center', background: '#f8fafc' }}>
                    <div style={{ fontSize: '2rem', marginBottom: 6 }}>☀️</div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1e293b' }}>Light Mode</div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Clean & bright</div>
                  </div>
                  <div style={{ padding: 20, borderRadius: 14, border: '2px solid var(--border-light)', textAlign: 'center', background: '#1e293b' }}>
                    <div style={{ fontSize: '2rem', marginBottom: 6 }}>🌙</div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#f1f5f9' }}>Dark Mode</div>
                    <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Easy on the eyes</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== ABOUT TAB ==================== */}
          {activeTab === 'about' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div className="card" style={{ textAlign: 'center', padding: '40px 28px 32px' }}>
                <div style={{ width: 72, height: 72, borderRadius: 20, background: 'linear-gradient(135deg, #6366f1, #06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', fontSize: '2rem', boxShadow: '0 4px 15px rgba(99,102,241,0.3)' }}>🎓</div>
                <h2 style={{ fontWeight: 800, fontSize: '1.6rem', margin: '0 0 4px', background: 'linear-gradient(135deg,#6366f1,#06b6d4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>GraamShiksha</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: '0 0 4px' }}>Education for Every Village</p>
                <span className="badge badge-primary">Version 1.0.0</span>
              </div>

              <div className="card">
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.7, marginBottom: 20 }}>
                  GraamShiksha is a remote classroom platform designed specifically for rural colleges. It supports
                  offline-first learning, AI-powered study assistance, and works efficiently on low-bandwidth
                  connections and low-end devices.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
                  {[
                    { icon: '📡', text: 'Offline-First PWA' },
                    { icon: '🤖', text: 'AI Study Assistant' },
                    { icon: '💬', text: 'Real-time Chat' },
                    { icon: '📊', text: 'Attendance Tracking' },
                    { icon: '📝', text: 'Assignments & Quizzes' },
                    { icon: '🌐', text: 'Multi-language Support' },
                    { icon: '📹', text: 'Live Classrooms' },
                    { icon: '🏆', text: 'Gamification & XP' },
                  ].map(f => (
                    <div key={f.text} style={{ padding: '12px 14px', borderRadius: 12, background: 'rgba(99,102,241,0.04)', border: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.85rem', fontWeight: 500 }}>
                      <span style={{ fontSize: '1.1rem' }}>{f.icon}</span> {f.text}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
