'use client';
import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';

interface Submission { student: { _id: string; name: string } | string; submittedAt: string; marks?: number; feedback?: string; isGraded?: boolean; }
interface Assignment {
  _id: string; title: string; description: string; type: 'assignment' | 'quiz';
  course: { _id: string; title: string }; dueDate: string; totalMarks: number;
  submissions?: Submission[]; questions?: { question: string; options: string[]; correctAnswer: number; marks: number }[];
  teacher?: { name: string };
}

const getDueStatus = (due: string) => {
  const diff = new Date(due).getTime() - Date.now();
  if (diff < 0) return { label: 'Overdue', color: '#ef4444' };
  if (diff < 86400000) return { label: 'Due today', color: '#f59e0b' };
  if (diff < 86400000 * 3) return { label: 'Due soon', color: '#f97316' };
  return { label: new Date(due).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), color: '#10b981' };
};

export default function AssignmentsPage() {
  const { user } = useAuthStore();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'assignment' | 'quiz'>('all');
  const [showCreate, setShowCreate] = useState(false);
  const [showSubmit, setShowSubmit] = useState<Assignment | null>(null);
  const [createForm, setCreateForm] = useState({ title: '', description: '', type: 'assignment', courseId: '', dueDate: '', totalMarks: '100' });
  const [submitText, setSubmitText] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);
  const [courses, setCourses] = useState<{ _id: string; title: string }[]>([]);
  const [successMsg, setSuccessMsg] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const [aRes, cRes] = await Promise.all([
        api.get('/assignments'),
        api.get('/courses'),
      ]);
      setAssignments(aRes.data.assignments || []);
      setCourses(cRes.data.courses || []);
    } catch { setAssignments([]); }
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Auto-refresh every 10 seconds
  useEffect(() => {
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/assignments', {
        ...createForm, course: createForm.courseId, totalMarks: Number(createForm.totalMarks),
      });
      setShowCreate(false);
      setCreateForm({ title: '', description: '', type: 'assignment', courseId: '', dueDate: '', totalMarks: '100' });
      setSuccessMsg('Assignment created successfully!');
      fetchData();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: any) {
      setSuccessMsg(`❌ ${err?.response?.data?.message || 'Failed to create'}`);
      setTimeout(() => setSuccessMsg(''), 3000);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showSubmit) return;
    setSubmitLoading(true);
    try {
      await api.post(`/assignments/${showSubmit._id}/submit`, { text: submitText });
      setShowSubmit(null);
      setSubmitText('');
      setSuccessMsg('Submitted successfully!');
      fetchData();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: any) {
      setSuccessMsg(`❌ ${err?.response?.data?.message || 'Submission failed'}`);
      setTimeout(() => setSuccessMsg(''), 3000);
    }
    setSubmitLoading(false);
  };

  // Check if current user has submitted — matches against populated student object OR student id string
  const hasSubmitted = (a: Assignment) => {
    if (!user?.id) return false;
    return a.submissions?.some(s => {
      const id = typeof s.student === 'string' ? s.student : s.student?._id;
      return id === user.id;
    }) || false;
  };

  // Get my submission grade
  const mySubmission = (a: Assignment) => {
    if (!user?.id) return null;
    return a.submissions?.find(s => {
      const id = typeof s.student === 'string' ? s.student : s.student?._id;
      return id === user.id;
    }) || null;
  };

  const filtered = assignments.filter(a => filter === 'all' || a.type === filter);
  const isTeacherOrAdmin = user?.role === 'teacher' || user?.role === 'admin';

  const overlayStyle: React.CSSProperties = { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' };
  const modalStyle: React.CSSProperties = { background: '#1e293b', borderRadius: '20px', padding: '28px', border: '1px solid rgba(255,255,255,0.1)', width: '100%', maxWidth: '520px', maxHeight: '90vh', overflowY: 'auto' };
  const inpStyle: React.CSSProperties = { width: '100%', padding: '10px 14px', borderRadius: '8px', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.15)', color: 'white', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box' };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Assignments &amp; Quizzes</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: '4px 0 0' }}>Track your tasks and deadlines</p>
        </div>
        {isTeacherOrAdmin && (
          <button id="create-assignment-btn" onClick={() => setShowCreate(true)}
            style={{ padding: '10px 20px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg,#4f46e5,#6366f1)', color: 'white', fontWeight: 600, cursor: 'pointer' }}>
            ➕ Create
          </button>
        )}
      </div>

      {successMsg && (
        <div style={{ background: successMsg.startsWith('❌') ? 'rgba(239,68,68,0.12)' : 'rgba(16,185,129,0.15)', border: `1px solid ${successMsg.startsWith('❌') ? 'rgba(239,68,68,0.4)' : 'rgba(16,185,129,0.4)'}`, borderRadius: '10px', padding: '12px 16px', color: successMsg.startsWith('❌') ? '#fca5a5' : '#34d399', marginBottom: '16px', fontWeight: 600 }}>
          {successMsg.startsWith('❌') ? successMsg : `✅ ${successMsg}`}
        </div>
      )}

      {/* Filters */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
        {(['all', 'assignment', 'quiz'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            style={{ padding: '7px 18px', borderRadius: '20px', border: `1px solid ${filter === f ? '#4f46e5' : 'rgba(255,255,255,0.15)'}`, background: filter === f ? 'rgba(79,70,229,0.2)' : 'transparent', color: filter === f ? '#818cf8' : 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem', transition: 'all 0.2s' }}>
            {f === 'all' ? '📋 All' : f === 'assignment' ? '📝 Assignments' : '🧠 Quizzes'}
          </button>
        ))}
        <span style={{ marginLeft: 'auto', color: 'var(--text-secondary)', fontSize: '0.8rem', alignSelf: 'center' }}>
          Auto-refreshing every 10s
        </span>
      </div>

      {/* List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-secondary)' }}>
          <div className="spinner" style={{ margin: '0 auto 16px', width: 36, height: 36, borderWidth: 4 }} />
          <p>Loading assignments...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px', background: 'var(--bg-card)', borderRadius: '16px', color: 'var(--text-secondary)' }}>
          <div style={{ fontSize: '3rem', marginBottom: '12px' }}>📭</div>
          <p style={{ fontWeight: 600 }}>No assignments found</p>
          <p style={{ fontSize: '0.85rem' }}>
            {isTeacherOrAdmin ? 'Create your first assignment!' : 'Check back later for new tasks.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filtered.map(a => {
            const due = getDueStatus(a.dueDate);
            const submitted = hasSubmitted(a);
            const mySub = mySubmission(a);
            return (
              <div key={a._id} className="card" style={{ padding: '20px', display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
                <div style={{ fontSize: '2rem', flexShrink: 0 }}>{a.type === 'quiz' ? '🧠' : '📝'}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                    <h3 style={{ color: 'var(--text-primary)', fontWeight: 700, margin: 0, fontSize: '1rem' }}>{a.title}</h3>
                    <span style={{ background: a.type === 'quiz' ? 'rgba(139,92,246,0.2)' : 'rgba(59,130,246,0.2)', color: a.type === 'quiz' ? '#a78bfa' : '#60a5fa', borderRadius: '20px', padding: '2px 8px', fontSize: '0.72rem', fontWeight: 700 }}>
                      {a.type.toUpperCase()}
                    </span>
                    {submitted && (
                      <span style={{ background: 'rgba(16,185,129,0.2)', color: '#34d399', borderRadius: '20px', padding: '2px 8px', fontSize: '0.72rem', fontWeight: 700 }}>
                        {mySub?.isGraded ? `✅ GRADED ${mySub.marks}/${a.totalMarks}` : '✅ SUBMITTED'}
                      </span>
                    )}
                  </div>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0 0 10px' }}>{a.description}</p>
                  <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    <span>📚 {a.course?.title || 'N/A'}</span>
                    <span style={{ color: due.color, fontWeight: 600 }}>⏰ {due.label}</span>
                    <span>🏆 {a.totalMarks} marks</span>
                    {a.teacher && <span>👨‍🏫 {a.teacher.name}</span>}
                    {isTeacherOrAdmin && <span>📬 {a.submissions?.length || 0} submissions</span>}
                  </div>
                </div>
                {user?.role === 'student' && !submitted && (
                  <button onClick={() => setShowSubmit(a)}
                    style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: 'rgba(79,70,229,0.2)', color: '#818cf8', fontWeight: 600, cursor: 'pointer', flexShrink: 0, whiteSpace: 'nowrap', fontSize: '0.85rem' }}>
                    Submit →
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create Modal */}
      {showCreate && (
        <div style={overlayStyle} onClick={e => e.target === e.currentTarget && setShowCreate(false)}>
          <div style={modalStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h2 style={{ color: 'white', fontWeight: 700, margin: 0 }}>Create Assignment</h2>
              <button onClick={() => setShowCreate(false)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '1.2rem' }}>✕</button>
            </div>
            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {[['TITLE', 'title'], ['DESCRIPTION', 'description']].map(([l, k]) => (
                <div key={k}>
                  <label style={{ color: '#94a3b8', fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: '5px' }}>{l}</label>
                  {k === 'description'
                    ? <textarea value={createForm[k as keyof typeof createForm]} onChange={e => setCreateForm(p => ({ ...p, [k]: e.target.value }))} rows={3} required style={{ ...inpStyle, resize: 'vertical' }} />
                    : <input value={createForm[k as keyof typeof createForm]} onChange={e => setCreateForm(p => ({ ...p, [k]: e.target.value }))} required style={inpStyle} />
                  }
                </div>
              ))}
              <div>
                <label style={{ color: '#94a3b8', fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: '5px' }}>TYPE</label>
                <select value={createForm.type} onChange={e => setCreateForm(p => ({ ...p, type: e.target.value }))} style={inpStyle}>
                  <option value="assignment">📝 Assignment</option>
                  <option value="quiz">🧠 Quiz</option>
                </select>
              </div>
              <div>
                <label style={{ color: '#94a3b8', fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: '5px' }}>COURSE</label>
                <select value={createForm.courseId} onChange={e => setCreateForm(p => ({ ...p, courseId: e.target.value }))} required style={inpStyle}>
                  <option value="">Select course...</option>
                  {courses.map(c => <option key={c._id} value={c._id}>{c.title}</option>)}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ color: '#94a3b8', fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: '5px' }}>DUE DATE</label>
                  <input type="datetime-local" value={createForm.dueDate} onChange={e => setCreateForm(p => ({ ...p, dueDate: e.target.value }))} required style={inpStyle} />
                </div>
                <div>
                  <label style={{ color: '#94a3b8', fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: '5px' }}>TOTAL MARKS</label>
                  <input type="number" value={createForm.totalMarks} onChange={e => setCreateForm(p => ({ ...p, totalMarks: e.target.value }))} required style={inpStyle} />
                </div>
              </div>
              <button type="submit" style={{ padding: '12px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg,#4f46e5,#6366f1)', color: 'white', fontWeight: 700, cursor: 'pointer', marginTop: '4px' }}>
                ✅ Create Assignment
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Submit Modal */}
      {showSubmit && (
        <div style={overlayStyle} onClick={e => e.target === e.currentTarget && setShowSubmit(null)}>
          <div style={modalStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h2 style={{ color: 'white', fontWeight: 700, margin: 0, fontSize: '1.1rem' }}>Submit: {showSubmit.title}</h2>
              <button onClick={() => setShowSubmit(null)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '1.2rem' }}>✕</button>
            </div>
            <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '16px' }}>{showSubmit.description}</p>
            <form onSubmit={handleSubmit}>
              <label style={{ color: '#94a3b8', fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: '6px' }}>YOUR ANSWER</label>
              <textarea value={submitText} onChange={e => setSubmitText(e.target.value)} required rows={6}
                placeholder="Write your answer here..."
                style={{ ...inpStyle, resize: 'vertical', marginBottom: '16px' }} />
              <button type="submit" disabled={submitLoading}
                style={{ width: '100%', padding: '12px', borderRadius: '10px', border: 'none', background: submitLoading ? 'rgba(79,70,229,0.5)' : 'linear-gradient(135deg,#4f46e5,#6366f1)', color: 'white', fontWeight: 700, cursor: submitLoading ? 'not-allowed' : 'pointer' }}>
                {submitLoading ? '⏳ Submitting...' : '📤 Submit Assignment'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
