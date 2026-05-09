'use client';
import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import Link from 'next/link';

interface Course {
  _id: string; title: string; subject: string; description: string;
  department: string; teacher?: { _id?: string; name: string; avatar?: string };
  students?: { _id: string; name: string }[]; semester: number; isActive: boolean;
}

export default function CoursesPage() {
  const { user } = useAuthStore();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', subject: '', department: '', semester: '1' });
  const [saving, setSaving] = useState(false);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState('');

  const fetchCourses = useCallback(async () => {
    try {
      const { data } = await api.get('/courses');
      setCourses(data.courses || []);
    } catch { }
    setLoading(false);
  }, []);

  // Initial load
  useEffect(() => { fetchCourses(); }, [fetchCourses]);

  // Auto-refresh every 10 seconds
  useEffect(() => {
    const interval = setInterval(fetchCourses, 10000);
    return () => clearInterval(interval);
  }, [fetchCourses]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true);
    try {
      await api.post('/courses', { ...form, semester: Number(form.semester) });
      setShowForm(false);
      setForm({ title: '', description: '', subject: '', department: '', semester: '1' });
      setSuccessMsg('Course created successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);
      fetchCourses();
    } catch { } finally { setSaving(false); }
  };

  const handleEnroll = async (courseId: string) => {
    setEnrollingId(courseId);
    try {
      await api.post(`/courses/${courseId}/enroll`);
      setSuccessMsg('Enrolled successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);
      fetchCourses();
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Enroll failed';
      setSuccessMsg(msg === 'Already enrolled' ? '✅ Already enrolled!' : `❌ ${msg}`);
      setTimeout(() => setSuccessMsg(''), 3000);
    }
    setEnrollingId(null);
  };

  const isEnrolled = (course: Course) =>
    course.students?.some(s => s._id === user?.id) ||
    user?.enrolledCourses?.includes(course._id);

  const filtered = courses.filter(c =>
    c.title.toLowerCase().includes(search.toLowerCase()) ||
    (c.subject || '').toLowerCase().includes(search.toLowerCase())
  );

  const colors = ['#4f46e5', '#0891b2', '#059669', '#d97706', '#dc2626', '#7c3aed'];
  const inpStyle: React.CSSProperties = { width: '100%', padding: '10px 14px', borderRadius: '8px', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.15)', color: 'var(--text-primary)', outline: 'none', boxSizing: 'border-box', fontSize: '0.9rem' };

  return (
    <div style={{ maxWidth: '1100px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>📚 Courses</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>{filtered.length} course{filtered.length !== 1 ? 's' : ''} available</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <input placeholder="Search courses…" value={search} onChange={e => setSearch(e.target.value)}
            style={{ ...inpStyle, width: '220px' }} />
          {(user?.role === 'teacher' || user?.role === 'admin') && (
            <button onClick={() => setShowForm(true)}
              style={{ padding: '9px 18px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg,#4f46e5,#6366f1)', color: 'white', fontWeight: 600, cursor: 'pointer' }}>
              + New Course
            </button>
          )}
        </div>
      </div>

      {successMsg && (
        <div style={{ background: successMsg.startsWith('❌') ? 'rgba(239,68,68,0.12)' : 'rgba(16,185,129,0.12)', border: `1px solid ${successMsg.startsWith('❌') ? 'rgba(239,68,68,0.4)' : 'rgba(16,185,129,0.4)'}`, borderRadius: '10px', padding: '12px 16px', color: successMsg.startsWith('❌') ? '#fca5a5' : '#34d399', marginBottom: '16px', fontWeight: 600 }}>
          {successMsg.startsWith('❌') ? successMsg : `✅ ${successMsg}`}
        </div>
      )}

      {/* Create form modal */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}
          onClick={e => e.target === e.currentTarget && setShowForm(false)}>
          <div style={{ background: '#1e293b', borderRadius: '20px', padding: '28px', border: '1px solid rgba(255,255,255,0.1)', width: '100%', maxWidth: '480px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h2 style={{ color: 'white', fontWeight: 700, margin: 0 }}>Create New Course</h2>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '1.2rem' }}>✕</button>
            </div>
            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {[['Course Title *', 'title'], ['Subject (e.g. Mathematics) *', 'subject'], ['Department', 'department']].map(([ph, k]) => (
                <div key={k}>
                  <label style={{ color: '#94a3b8', fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: '5px' }}>{ph.replace(' *', '').toUpperCase()}</label>
                  <input value={form[k as keyof typeof form]} onChange={e => setForm({ ...form, [k]: e.target.value })}
                    required={ph.includes('*')} placeholder={ph} style={inpStyle} />
                </div>
              ))}
              <div>
                <label style={{ color: '#94a3b8', fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: '5px' }}>DESCRIPTION</label>
                <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
                  rows={3} placeholder="Course description..." style={{ ...inpStyle, resize: 'vertical' }} />
              </div>
              <div>
                <label style={{ color: '#94a3b8', fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: '5px' }}>SEMESTER</label>
                <select value={form.semester} onChange={e => setForm({ ...form, semester: e.target.value })} style={inpStyle}>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map(s => <option key={s} value={s}>Semester {s}</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '8px' }}>
                <button type="button" onClick={() => setShowForm(false)}
                  style={{ padding: '10px 18px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#94a3b8', cursor: 'pointer', fontWeight: 600 }}>Cancel</button>
                <button type="submit" disabled={saving}
                  style={{ padding: '10px 18px', borderRadius: '8px', border: 'none', background: 'linear-gradient(135deg,#4f46e5,#6366f1)', color: 'white', fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer' }}>
                  {saving ? 'Creating…' : '✅ Create Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}>
          <div className="spinner" style={{ width: 40, height: 40, borderWidth: 4 }} />
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px', color: 'var(--text-secondary)', background: 'var(--bg-card)', borderRadius: '16px' }}>
          <div style={{ fontSize: '4rem', marginBottom: '12px' }}>📭</div>
          <h3>No courses found</h3>
          <p style={{ fontSize: '0.88rem' }}>
            {(user?.role === 'teacher' || user?.role === 'admin') ? 'Create your first course!' : 'No courses available yet.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(290px,1fr))', gap: '20px' }}>
          {filtered.map((c, i) => {
            const color = colors[i % colors.length];
            const enrolled = isEnrolled(c);
            return (
              <div key={c._id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ height: '6px', background: color }} />
                <div style={{ padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                    <span style={{ background: `${color}22`, color, border: `1px solid ${color}40`, borderRadius: '20px', padding: '3px 10px', fontSize: '0.75rem', fontWeight: 600 }}>{c.subject}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Sem {c.semester}</span>
                  </div>
                  <h3 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '6px', color: 'var(--text-primary)' }}>{c.title}</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', marginBottom: '12px', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {c.description || 'No description'}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '16px', paddingTop: '12px', borderTop: '1px solid var(--border-light)' }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      👨‍🏫 {c.teacher?.name || 'TBD'} · 👥 {c.students?.length ?? 0}
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <Link href={`/courses/${c._id}`}
                        style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.15)', background: 'transparent', color: 'var(--text-secondary)', textDecoration: 'none', fontSize: '0.8rem', fontWeight: 600 }}>
                        View
                      </Link>
                      {user?.role === 'student' && !enrolled && (
                        <button onClick={() => handleEnroll(c._id)} disabled={enrollingId === c._id}
                          style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', background: enrollingId === c._id ? 'rgba(79,70,229,0.3)' : 'linear-gradient(135deg,#4f46e5,#6366f1)', color: 'white', fontWeight: 600, cursor: enrollingId === c._id ? 'not-allowed' : 'pointer', fontSize: '0.8rem' }}>
                          {enrollingId === c._id ? '...' : 'Enroll'}
                        </button>
                      )}
                      {user?.role === 'student' && enrolled && (
                        <span style={{ padding: '6px 12px', borderRadius: '8px', background: 'rgba(16,185,129,0.15)', color: '#34d399', fontSize: '0.8rem', fontWeight: 600 }}>✓ Enrolled</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
