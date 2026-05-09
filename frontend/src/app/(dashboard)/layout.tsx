'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore, useLangStore } from '@/lib/store';
import { t } from '@/lib/i18n';

const navItems = [
  { href: '/dashboard', icon: '🏠', key: 'dashboard', roles: ['admin','teacher','student','parent'] },
  { href: '/courses', icon: '📚', key: 'courses', roles: ['admin','teacher','student','parent'] },
  { href: '/assignments', icon: '📝', key: 'assignments', roles: ['teacher','student'] },
  { href: '/quizzes', icon: '🧠', key: 'quizzes', roles: ['teacher','student'] },
  { href: '/attendance', icon: '🗓️', key: 'attendance', roles: ['admin','teacher','student','parent'] },
  { href: '/chat', icon: '💬', key: 'chat', roles: ['admin','teacher','student','parent'] },
  { href: '/ai-assistant', icon: '🤖', key: 'aiAssistant', roles: ['teacher','student'] },
  { href: '/reports', icon: '📊', key: 'reports', label: 'Reports', roles: ['teacher','admin'] },
  { href: '/notifications', icon: '🔔', key: 'notifications', roles: ['admin','teacher','student','parent'] },
  { href: '/settings', icon: '⚙️', key: 'settings', roles: ['admin','teacher','student','parent'] },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, logout } = useAuthStore();
  const { lang } = useLangStore();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) router.push('/login');
  }, [isAuthenticated]);

  useEffect(() => {
    document.body.classList.toggle('dark', dark);
  }, [dark]);

  if (!isAuthenticated || !user) return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center' }}>
      <div className="spinner" style={{ width:40, height:40, borderWidth:4 }} />
    </div>
  );

  const filteredNav = navItems.filter(n => n.roles.includes(user.role));

  return (
    <div>
      {/* Mobile overlay */}
      <div className={`mobile-overlay ${sidebarOpen ? 'show' : ''}`} onClick={() => setSidebarOpen(false)} />

      {/* SIDEBAR */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        {/* Logo */}
        <div style={{ padding: '20px 16px', borderBottom: '1px solid var(--border-light)' }}>
          <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
            <span style={{ fontSize:'1.5rem' }}>🎓</span>
            <span style={{ fontWeight:800, fontSize:'1.1rem', background:'linear-gradient(135deg,#4f46e5,#06b6d4)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>
              GraamShiksha
            </span>
          </div>
          <div style={{ marginTop:'12px', display:'flex', alignItems:'center', gap:'10px' }}>
            <div style={{ width:36, height:36, borderRadius:'50%', background:'linear-gradient(135deg,#4f46e5,#06b6d4)', display:'flex', alignItems:'center', justifyContent:'center', color:'white', fontWeight:700, fontSize:'0.9rem' }}>
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div style={{ fontWeight:600, fontSize:'0.85rem', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', maxWidth:'140px' }}>{user.name}</div>
              <div style={{ fontSize:'0.72rem', color:'#94a3b8', textTransform:'capitalize' }}>{user.role}</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ padding:'12px 0', flex:1 }}>
          {filteredNav.map((item) => (
            <Link key={item.href} href={item.href}
              className={`sidebar-link ${pathname === item.href || pathname.startsWith(item.href+'/') ? 'active' : ''}`}
              onClick={() => setSidebarOpen(false)}>
              <span>{item.icon}</span>
              <span>{t(lang, item.key as any)}</span>
            </Link>
          ))}
        </nav>

        {/* Footer controls */}
        <div style={{ padding:'16px', borderTop:'1px solid var(--border-light)', display:'flex', flexDirection:'column', gap:'8px' }}>
          <button onClick={() => setDark(!dark)} className="btn btn-secondary btn-sm" style={{ width:'100%', justifyContent:'center' }}>
            {dark ? '☀️ Light Mode' : '🌙 Dark Mode'}
          </button>
          <button onClick={() => { logout(); router.push('/login'); }} className="btn btn-danger btn-sm" style={{ width:'100%', justifyContent:'center' }}>
            🚪 {t(lang, 'logout')}
          </button>
        </div>
      </aside>

      {/* MAIN */}
      <main className="main-content">
        {/* Top bar (mobile) */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'24px' }}>
          <button onClick={() => setSidebarOpen(true)} style={{ display:'none', background:'none', border:'none', fontSize:'1.4rem', cursor:'pointer' }} className="mobile-menu-btn">
            ☰
          </button>
          <div />
        </div>
        <div className="animate-fadeIn">{children}</div>
      </main>

      <style>{`
        @media(max-width:768px){
          .mobile-menu-btn { display:block !important; }
        }
      `}</style>
    </div>
  );
}
