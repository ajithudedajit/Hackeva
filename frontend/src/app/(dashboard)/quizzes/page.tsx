'use client';
import { useEffect, useState, useCallback, useRef } from 'react';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';

interface Question { question: string; options: string[]; correctAnswer: number; marks: number; }
interface Quiz {
  _id: string; title: string; description: string; course: { _id: string; title: string };
  teacher?: { name: string }; dueDate: string; totalMarks: number; timeLimit: number;
  questions: Question[]; submissions?: { student: any; marks?: number; isGraded?: boolean; text?: string }[];
}

export default function QuizzesPage() {
  const { user } = useAuthStore();
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [courses, setCourses] = useState<{ _id: string; title: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [quizDone, setQuizDone] = useState(false);
  const [result, setResult] = useState<{ score: number; total: number; percentage: number } | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const timerRef = useRef<any>(null);

  // Create form
  const [form, setForm] = useState({ title: '', description: '', courseId: '', dueDate: '', timeLimit: '10' });
  const [questions, setQuestions] = useState<Question[]>([{ question: '', options: ['', '', '', ''], correctAnswer: 0, marks: 1 }]);

  const isTeacher = user?.role === 'teacher' || user?.role === 'admin';

  const fetchData = useCallback(async () => {
    try {
      const [aR, cR] = await Promise.all([api.get('/assignments'), api.get('/courses')]);
      setQuizzes((aR.data.assignments || []).filter((a: any) => a.type === 'quiz'));
      setCourses(cR.data.courses || []);
    } catch {} setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Timer
  useEffect(() => {
    if (activeQuiz && timeLeft > 0 && !quizDone) {
      timerRef.current = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) { clearInterval(timerRef.current); handleSubmitQuiz(); return 0; }
          return t - 1;
        });
      }, 1000);
      return () => clearInterval(timerRef.current);
    }
  }, [activeQuiz, quizDone]);

  const startQuiz = (quiz: Quiz) => {
    setActiveQuiz(quiz);
    setAnswers(new Array(quiz.questions.length).fill(-1));
    setTimeLeft(quiz.timeLimit > 0 ? quiz.timeLimit * 60 : 0);
    setQuizDone(false);
    setResult(null);
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz || submitLoading) return;
    clearInterval(timerRef.current);
    setSubmitLoading(true);
    try {
      const r = await api.post(`/assignments/${activeQuiz._id}/quiz-submit`, { answers });
      setResult(r.data);
      setQuizDone(true);
      setSuccessMsg(`Quiz submitted! Score: ${r.data.score}/${r.data.total}`);
      setTimeout(() => setSuccessMsg(''), 4000);
      fetchData();
    } catch (e: any) {
      setSuccessMsg(`❌ ${e?.response?.data?.message || 'Failed'}`);
      setTimeout(() => setSuccessMsg(''), 3000);
      setQuizDone(true);
    }
    setSubmitLoading(false);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/assignments', {
        title: form.title, description: form.description, course: form.courseId,
        dueDate: form.dueDate, totalMarks: questions.reduce((s, q) => s + q.marks, 0),
        type: 'quiz', timeLimit: Number(form.timeLimit), questions,
      });
      setShowCreate(false);
      setForm({ title: '', description: '', courseId: '', dueDate: '', timeLimit: '10' });
      setQuestions([{ question: '', options: ['', '', '', ''], correctAnswer: 0, marks: 1 }]);
      setSuccessMsg('Quiz created!');
      setTimeout(() => setSuccessMsg(''), 3000);
      fetchData();
    } catch (e: any) {
      setSuccessMsg(`❌ ${e?.response?.data?.message || 'Failed'}`);
      setTimeout(() => setSuccessMsg(''), 3000);
    }
  };

  const hasSubmitted = (q: Quiz) => q.submissions?.some(s => {
    const id = typeof s.student === 'string' ? s.student : s.student?._id;
    return id === user?.id;
  });

  const myScore = (q: Quiz) => {
    const sub = q.submissions?.find(s => {
      const id = typeof s.student === 'string' ? s.student : s.student?._id;
      return id === user?.id;
    });
    return sub?.marks !== undefined ? `${sub.marks}/${q.totalMarks}` : null;
  };

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;



  // Active quiz UI
  if (activeQuiz && !quizDone) {
    const q = activeQuiz.questions;
    return (
      <div style={{ maxWidth: 700 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h1 style={{ fontSize: '1.3rem', fontWeight: 800, margin: 0 }}>🧠 {activeQuiz.title}</h1>
          {timeLeft > 0 && (
            <div style={{ padding: '8px 18px', borderRadius: 10, background: timeLeft < 60 ? 'rgba(239,68,68,0.15)' : 'rgba(99,102,241,0.12)', color: timeLeft < 60 ? '#ef4444' : '#818cf8', fontWeight: 800, fontSize: '1.1rem' }}>
              ⏱ {formatTime(timeLeft)}
            </div>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {q.map((question, qi) => (
            <div key={qi} className="card" style={{ padding: 20 }}>
              <div style={{ fontWeight: 700, marginBottom: 12 }}>Q{qi + 1}. {question.question} <span style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>({question.marks} marks)</span></div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {question.options.map((opt, oi) => (
                  <button key={oi} onClick={() => { const a = [...answers]; a[qi] = oi; setAnswers(a); }}
                    style={{ padding: '12px 16px', borderRadius: 10, border: `2px solid ${answers[qi] === oi ? '#6366f1' : 'var(--border-light)'}`, background: answers[qi] === oi ? 'rgba(99,102,241,0.12)' : 'transparent', color: 'var(--text-primary)', cursor: 'pointer', textAlign: 'left', fontWeight: answers[qi] === oi ? 700 : 400, fontSize: '0.88rem', transition: 'all 0.15s' }}>
                    <span style={{ fontWeight: 700, marginRight: 8, color: answers[qi] === oi ? '#6366f1' : 'var(--text-secondary)' }}>{String.fromCharCode(65 + oi)}.</span> {opt}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
          <button onClick={() => { clearInterval(timerRef.current); setActiveQuiz(null); }} style={{ padding: '12px 24px', borderRadius: 10, border: '1px solid var(--border-light)', background: 'transparent', color: 'var(--text-secondary)', fontWeight: 600, cursor: 'pointer' }}>Cancel</button>
          <button onClick={handleSubmitQuiz} disabled={submitLoading} style={{ flex: 1, padding: '12px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg,#6366f1,#4f46e5)', color: 'white', fontWeight: 700, cursor: 'pointer' }}>
            {submitLoading ? '⏳ Submitting...' : '✅ Submit Quiz'}
          </button>
        </div>
      </div>
    );
  }

  // Quiz result
  if (activeQuiz && quizDone && result) {
    return (
      <div style={{ maxWidth: 500, margin: '0 auto', textAlign: 'center' }}>
        <div className="card" style={{ padding: 40 }}>
          <div style={{ fontSize: '4rem', marginBottom: 12 }}>{result.percentage >= 80 ? '🏆' : result.percentage >= 50 ? '👍' : '📚'}</div>
          <h2 style={{ fontWeight: 800, marginBottom: 8 }}>Quiz Complete!</h2>
          <div style={{ fontSize: '2.5rem', fontWeight: 800, color: result.percentage >= 80 ? '#10b981' : result.percentage >= 50 ? '#f59e0b' : '#ef4444', marginBottom: 8 }}>{result.score}/{result.total}</div>
          <div style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', marginBottom: 20 }}>{result.percentage}% Score</div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <button onClick={() => { setActiveQuiz(null); setResult(null); }} style={{ padding: '10px 24px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg,#6366f1,#4f46e5)', color: 'white', fontWeight: 700, cursor: 'pointer' }}>Back to Quizzes</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0 }}>🧠 Quizzes</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>{quizzes.length} quiz{quizzes.length !== 1 ? 'zes' : ''} available</p>
        </div>
        {isTeacher && <button onClick={() => setShowCreate(true)} style={{ padding: '10px 20px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg,#8b5cf6,#6366f1)', color: 'white', fontWeight: 700, cursor: 'pointer' }}>+ Create Quiz</button>}
      </div>

      {successMsg && (
        <div style={{ background: successMsg.startsWith('❌') ? 'rgba(239,68,68,0.12)' : 'rgba(16,185,129,0.12)', border: `1px solid ${successMsg.startsWith('❌') ? 'rgba(239,68,68,0.4)' : 'rgba(16,185,129,0.4)'}`, borderRadius: 10, padding: '12px 16px', color: successMsg.startsWith('❌') ? '#fca5a5' : '#34d399', marginBottom: 16, fontWeight: 600 }}>
          {successMsg.startsWith('❌') ? successMsg : `✅ ${successMsg}`}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: 60 }}><div className="spinner" style={{ margin: '0 auto', width: 36, height: 36, borderWidth: 4 }} /></div>
      ) : quizzes.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 60 }}>
          <div style={{ fontSize: '3.5rem', marginBottom: 12 }}>🧠</div>
          <h3 style={{ fontWeight: 700 }}>No quizzes yet</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>{isTeacher ? 'Create your first quiz!' : 'Check back later.'}</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {quizzes.map(q => {
            const done = hasSubmitted(q);
            const score = myScore(q);
            return (
              <div key={q._id} className="card" style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{ width: 48, height: 48, borderRadius: 14, background: 'linear-gradient(135deg,#8b5cf6,#6366f1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '1.3rem', flexShrink: 0 }}>🧠</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                    <h3 style={{ fontWeight: 700, margin: 0, fontSize: '1rem' }}>{q.title}</h3>
                    {done && <span style={{ background: 'rgba(16,185,129,0.15)', color: '#34d399', padding: '2px 8px', borderRadius: 20, fontSize: '0.72rem', fontWeight: 700 }}>✅ {score || 'Done'}</span>}
                  </div>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', margin: '0 0 6px' }}>{q.description}</p>
                  <div style={{ display: 'flex', gap: 14, fontSize: '0.78rem', color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                    <span>📚 {q.course?.title}</span>
                    <span>❓ {q.questions?.length} questions</span>
                    <span>🏆 {q.totalMarks} marks</span>
                    {q.timeLimit > 0 && <span>⏱ {q.timeLimit} min</span>}
                    {isTeacher && <span>📬 {q.submissions?.length || 0} attempts</span>}
                  </div>
                </div>
                {user?.role === 'student' && !done && (
                  <button onClick={() => startQuiz(q)} style={{ padding: '10px 20px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg,#8b5cf6,#6366f1)', color: 'white', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap', fontSize: '0.85rem' }}>Start Quiz</button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create Quiz Modal */}
      {showCreate && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(6px)', zIndex: 1000, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '30px 20px 20px', overflowY: 'auto' }} onClick={e => e.target === e.currentTarget && setShowCreate(false)}>
          <div className="card" style={{ borderRadius: 22, padding: 0, width: '100%', maxWidth: 580, marginBottom: 20, flexShrink: 0, animation: 'fadeIn 0.3s ease' }}>
            {/* Modal Header */}
            <div style={{ padding: '24px 28px 20px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: 'linear-gradient(135deg, #8b5cf6, #6366f1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem' }}>🧠</div>
                <div>
                  <h2 style={{ fontWeight: 700, margin: 0, fontSize: '1.1rem' }}>Create Quiz</h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', margin: 0 }}>Add questions with multiple choice answers</p>
                </div>
              </div>
              <button onClick={() => setShowCreate(false)} style={{ background: 'rgba(0,0,0,0.05)', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '1.1rem', width: 32, height: 32, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleCreate} style={{ padding: '20px 28px 28px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.06em', display: 'block', marginBottom: 6 }}>Quiz Title</label>
                <input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Chapter 5 - Unit Test" required />
              </div>
              <div>
                <label style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.06em', display: 'block', marginBottom: 6 }}>Description</label>
                <textarea className="input" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Brief description of this quiz" rows={2} style={{ resize: 'vertical', fontFamily: 'inherit' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.06em', display: 'block', marginBottom: 6 }}>Course</label>
                  <select className="input" value={form.courseId} onChange={e => setForm({ ...form, courseId: e.target.value })} required>
                    <option value="">Select Course</option>
                    {courses.map(c => <option key={c._id} value={c._id}>{c.title}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.06em', display: 'block', marginBottom: 6 }}>Time Limit (min)</label>
                  <input className="input" type="number" value={form.timeLimit} onChange={e => setForm({ ...form, timeLimit: e.target.value })} placeholder="Minutes" min="1" />
                </div>
              </div>
              <div>
                <label style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.06em', display: 'block', marginBottom: 6 }}>Due Date</label>
                <input className="input" type="datetime-local" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} required />
              </div>

              {/* Questions Section */}
              <div style={{ marginTop: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <h3 style={{ fontSize: '0.88rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 4, height: 16, borderRadius: 2, background: 'linear-gradient(180deg, #8b5cf6, #6366f1)', display: 'inline-block' }} />
                    Questions ({questions.length})
                  </h3>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {questions.map((q, qi) => (
                    <div key={qi} style={{ padding: 16, borderRadius: 14, border: '1px solid var(--border-light)', background: 'rgba(99,102,241,0.02)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                        <span className="badge badge-primary" style={{ fontWeight: 700 }}>Q{qi + 1}</span>
                        {questions.length > 1 && <button type="button" onClick={() => setQuestions(questions.filter((_, i) => i !== qi))} style={{ background: 'rgba(239,68,68,0.08)', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '0.78rem', padding: '4px 10px', borderRadius: 8, fontWeight: 600 }}>Remove</button>}
                      </div>
                      <input className="input" value={q.question} onChange={e => { const qs = [...questions]; qs[qi].question = e.target.value; setQuestions(qs); }} placeholder="Enter your question" required style={{ marginBottom: 10 }} />
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {q.options.map((o, oi) => (
                          <div key={oi} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                            <button type="button" onClick={() => { const qs = [...questions]; qs[qi].correctAnswer = oi; setQuestions(qs); }}
                              style={{ width: 30, height: 30, borderRadius: '50%', border: `2px solid ${q.correctAnswer === oi ? '#10b981' : 'var(--border-light)'}`, background: q.correctAnswer === oi ? 'rgba(16,185,129,0.12)' : 'transparent', color: q.correctAnswer === oi ? '#10b981' : 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700, flexShrink: 0, transition: 'all 0.2s' }}>
                              {q.correctAnswer === oi ? '✓' : String.fromCharCode(65 + oi)}
                            </button>
                            <input className="input" value={o} onChange={e => { const qs = [...questions]; qs[qi].options[oi] = e.target.value; setQuestions(qs); }} placeholder={`Option ${String.fromCharCode(65 + oi)}`} required style={{ flex: 1 }} />
                          </div>
                        ))}
                      </div>
                      <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', margin: '8px 0 0', display: 'flex', alignItems: 'center', gap: 4 }}>💡 Click the circle to mark the correct answer</p>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={() => setQuestions([...questions, { question: '', options: ['', '', '', ''], correctAnswer: 0, marks: 1 }])}
                  style={{ marginTop: 10, padding: '10px', borderRadius: 12, border: '2px dashed var(--border-light)', background: 'transparent', color: '#6366f1', fontWeight: 600, cursor: 'pointer', fontSize: '0.85rem', width: '100%', transition: 'all 0.2s' }}>
                  + Add Question
                </button>
              </div>

              {/* Submit */}
              <button type="submit" className="btn btn-primary" style={{ marginTop: 8, width: '100%', justifyContent: 'center', padding: '13px' }}>
                ✅ Create Quiz ({questions.length} question{questions.length !== 1 ? 's' : ''})
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
