'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/lib/store';
import { useRouter } from 'next/navigation';

const features = [
  { icon: '📡', title: 'Works Offline', desc: 'Download notes and access them without internet. Perfect for areas with spotty connectivity.' },
  { icon: '🤖', title: 'AI Study Assistant', desc: 'Get instant answers to doubts, auto-generated summaries, and personalized study tips.' },
  { icon: '📱', title: 'Mobile-First Design', desc: 'Built for low-end Android phones. Lightweight, fast, and easy to navigate.' },
  { icon: '👪', title: 'Parent Dashboard', desc: 'Parents can track attendance, grades, and get alerts directly – no app needed.' },
  { icon: '📝', title: 'Assignments & Quizzes', desc: 'Submit work, take auto-graded quizzes, and track deadlines with reminders.' },
  { icon: '💬', title: 'Real-Time Chat', desc: 'Instant messaging between students, teachers, and parents via Socket.IO.' },
  { icon: '🗓️', title: 'Attendance Tracking', desc: 'QR-code, GPS, or manual attendance with parent notifications for absences.' },
  { icon: '🌐', title: 'Multi-Language', desc: 'Full support for English, Kannada, and Hindi so no student is left behind.' },
];

const steps = [
  { n: '1', title: 'Sign Up', desc: 'Create an account as a student, teacher, or parent in minutes.' },
  { n: '2', title: 'Join Your College', desc: 'Connect with your courses, classmates, and teachers instantly.' },
  { n: '3', title: 'Learn Anywhere', desc: 'Download content for offline use and study even without internet.' },
];

const stats = [
  { value: '10,000+', label: 'Students Enrolled' },
  { value: '500+', label: 'Teachers' },
  { value: '200+', label: 'Colleges' },
  { value: '98%', label: 'Offline Success Rate' },
];

const testimonials = [
  { name: 'Priya S.', role: 'Student, Gulbarga', text: 'I study even when there is no signal. This app changed my life!', avatar: '👩‍🎓' },
  { name: 'Rajan K.', role: 'Teacher, Bidar', text: 'Tracking attendance and sending notes to 60 students is now effortless.', avatar: '👨‍🏫' },
  { name: 'Meena D.', role: 'Parent, Raichur', text: "I get instant alerts when my daughter is absent. Very helpful.", avatar: '👩' },
];

export default function LandingPage() {
  const { isAuthenticated, user } = useAuthStore();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOnline(navigator.onLine);
      window.addEventListener('online', () => setOnline(true));
      window.addEventListener('offline', () => setOnline(false));
      // Register service worker
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
      }
    }
  }, []);

  const getDashboardRoute = () => {
    if (!user) return '/login';
    return '/dashboard';
  };

  return (
    <div style={{ fontFamily: 'Inter, sans-serif' }}>
      {!online && (
        <div className="offline-banner">⚠️ You are offline – cached content is available</div>
      )}

      {/* NAVBAR */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 100,
        background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(10px)',
        borderBottom: '1px solid #e2e8f0', padding: '0 24px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        height: '64px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '1.6rem' }}>🎓</span>
          <span style={{ fontWeight: 800, fontSize: '1.2rem', background: 'linear-gradient(135deg,#4f46e5,#06b6d4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            GraamShiksha
          </span>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {isAuthenticated ? (
            <Link href={getDashboardRoute()} className="btn btn-primary btn-sm">
              Go to Dashboard →
            </Link>
          ) : (
            <>
              <Link href="/login" className="btn btn-secondary btn-sm">Login</Link>
              <Link href="/register" className="btn btn-primary btn-sm">Get Started</Link>
            </>
          )}
        </div>
      </nav>

      {/* HERO */}
      <section className="hero-gradient" style={{ padding: '80px 24px', textAlign: 'center', color: 'white', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'0.04\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")', opacity: 0.3 }} />
        <div style={{ maxWidth: '800px', margin: '0 auto', position: 'relative' }}>
          <div style={{ display: 'inline-block', background: 'rgba(255,255,255,0.15)', borderRadius: '999px', padding: '6px 18px', fontSize: '0.82rem', marginBottom: '24px', border: '1px solid rgba(255,255,255,0.3)' }}>
            🌾 Designed for Rural India
          </div>
          <h1 style={{ fontSize: 'clamp(2rem, 6vw, 3.5rem)', fontWeight: 800, lineHeight: 1.15, marginBottom: '20px', fontFamily: 'Poppins, sans-serif' }}>
            Quality Education<br />
            <span style={{ color: '#67e8f9' }}>For Every Village</span>
          </h1>
          <p style={{ fontSize: '1.1rem', opacity: 0.85, maxWidth: '580px', margin: '0 auto 36px', lineHeight: 1.7 }}>
            A complete digital classroom built for rural colleges — works offline, runs on cheap phones, and connects students, teachers, and parents.
          </p>
          <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/register" className="btn btn-primary" style={{ background: 'white', color: '#4f46e5', fontSize: '1rem', padding: '14px 32px' }}>
              🚀 Start Learning Free
            </Link>
            <Link href="#features" className="btn btn-secondary" style={{ background: 'rgba(255,255,255,0.15)', color: 'white', border: '1px solid rgba(255,255,255,0.3)', fontSize: '1rem', padding: '14px 32px' }}>
              Explore Features
            </Link>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section style={{ background: '#f8fafc', padding: '40px 24px' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '24px' }}>
          {stats.map((s) => (
            <div key={s.label} style={{ textAlign: 'center', padding: '20px' }}>
              <div style={{ fontSize: '2.2rem', fontWeight: 800, color: '#4f46e5' }}>{s.value}</div>
              <div style={{ color: '#64748b', fontSize: '0.9rem', marginTop: '4px' }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* PROBLEM STATEMENT */}
      <section style={{ padding: '70px 24px', maxWidth: '900px', margin: '0 auto', textAlign: 'center' }}>
        <h2 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '16px' }}>The Rural Education Gap</h2>
        <p style={{ color: '#64748b', lineHeight: 1.8, fontSize: '1rem' }}>
          Over <strong>65% of India</strong> lives in rural areas, yet quality education remains inaccessible due to poor internet, lack of devices, and distance from institutions. GraamShiksha bridges this gap with technology built <em>specifically</em> for these constraints.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginTop: '48px' }}>
          {[['🛜', 'Poor Connectivity', 'Works offline with cached content and auto-syncs when back online'],
            ['📱', 'Low-End Devices', 'Lightweight bundle, minimal animations, optimized for 2GB RAM phones'],
            ['🌐', 'Language Barriers', 'Full support for English, Kannada, and Hindi']].map(([icon, title, desc]) => (
            <div key={String(title)} className="card" style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '2rem', marginBottom: '12px' }}>{icon}</div>
              <h3 style={{ fontWeight: 700, marginBottom: '8px' }}>{title}</h3>
              <p style={{ color: '#64748b', fontSize: '0.88rem' }}>{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" style={{ background: '#f8fafc', padding: '70px 24px' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <h2 style={{ textAlign: 'center', fontSize: '2rem', fontWeight: 700, marginBottom: '8px' }}>Everything You Need</h2>
          <p style={{ textAlign: 'center', color: '#64748b', marginBottom: '48px' }}>A complete ecosystem for rural digital education</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px' }}>
            {features.map((f) => (
              <div key={f.title} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <span style={{ fontSize: '1.8rem' }}>{f.icon}</span>
                <h3 style={{ fontWeight: 700, fontSize: '1rem' }}>{f.title}</h3>
                <p style={{ color: '#64748b', fontSize: '0.85rem', lineHeight: 1.6 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section style={{ padding: '70px 24px', maxWidth: '900px', margin: '0 auto' }}>
        <h2 style={{ textAlign: 'center', fontSize: '2rem', fontWeight: 700, marginBottom: '48px' }}>How It Works</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '24px' }}>
          {steps.map((s) => (
            <div key={s.n} style={{ textAlign: 'center', padding: '30px 20px' }}>
              <div style={{ width: '56px', height: '56px', background: 'linear-gradient(135deg,#4f46e5,#6366f1)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 800, fontSize: '1.3rem', margin: '0 auto 16px' }}>{s.n}</div>
              <h3 style={{ fontWeight: 700, marginBottom: '8px' }}>{s.title}</h3>
              <p style={{ color: '#64748b', fontSize: '0.88rem' }}>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section style={{ background: '#f8fafc', padding: '70px 24px' }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <h2 style={{ textAlign: 'center', fontSize: '2rem', fontWeight: 700, marginBottom: '48px' }}>Voices from the Field</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px' }}>
            {testimonials.map((t) => (
              <div key={t.name} className="card">
                <p style={{ color: '#475569', lineHeight: 1.7, marginBottom: '16px', fontStyle: 'italic' }}>"{t.text}"</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '2rem' }}>{t.avatar}</span>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{t.name}</div>
                    <div style={{ color: '#94a3b8', fontSize: '0.8rem' }}>{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="hero-gradient" style={{ padding: '70px 24px', textAlign: 'center', color: 'white' }}>
        <h2 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '12px', fontFamily: 'Poppins,sans-serif' }}>
          Ready to Transform Education?
        </h2>
        <p style={{ opacity: 0.85, marginBottom: '32px' }}>Join thousands of students, teachers, and parents already on GraamShiksha.</p>
        <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href="/register" className="btn" style={{ background: 'white', color: '#4f46e5', padding: '14px 36px', fontSize: '1rem', fontWeight: 700 }}>
            Get Started Free →
          </Link>
          <Link href="/login" className="btn" style={{ background: 'rgba(255,255,255,0.15)', color: 'white', border: '1px solid rgba(255,255,255,0.3)', padding: '14px 36px', fontSize: '1rem' }}>
            Login
          </Link>
        </div>
        <p style={{ marginTop: '24px', opacity: 0.6, fontSize: '0.82rem' }}>📲 Install as a PWA — works offline on any device</p>
      </section>

      {/* FOOTER */}
      <footer style={{ background: '#0f172a', color: '#94a3b8', padding: '30px 24px', textAlign: 'center', fontSize: '0.85rem' }}>
        <div style={{ marginBottom: '8px' }}>
          <span style={{ fontWeight: 700, color: 'white' }}>🎓 GraamShiksha</span> — Bridging the Rural Education Gap
        </div>
        <div>© 2025 GraamShiksha. Built with ❤️ for rural India.</div>
      </footer>
    </div>
  );
}
