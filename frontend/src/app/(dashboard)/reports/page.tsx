'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';

interface Student { _id: string; name: string; email: string; }
interface Report {
  student: { name: string; email: string; college?: string; department?: string };
  courses: { title: string; subject: string; teacher: string }[];
  assignments: { total: number; submitted: number; pending: number; graded: number; avgMarks: number; details: { title: string; course: string; status: string; marks: string }[]; };
  attendance: { totalClasses: number; present: number; absent: number; late: number; percentage: number; };
  generatedAt: string;
}

function CircleProgress({ value, size = 80, stroke = 7, color }: { value: number; size?: number; stroke?: number; color: string }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (value / 100) * circ;
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} opacity={0.08} />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke}
        strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 1s ease' }} />
    </svg>
  );
}

export default function ReportsPage() {
  const { user, isAuthenticated } = useAuthStore();
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: string; text: string; link?: string } | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !user) return;
    if (!['teacher', 'admin'].includes(user.role)) window.location.href = '/dashboard';
  }, [isAuthenticated, user]);

  useEffect(() => {
    const load = async () => {
      try { const r = await api.get('/reports/students'); if (r.data.success) setStudents(r.data.students); } catch {}
    };
    load();
  }, []);

  const loadReport = async (id: string) => {
    setLoading(true); setReport(null);
    try { const r = await api.get(`/reports/student/${id}`); if (r.data.success) setReport(r.data.report); } catch {}
    setLoading(false);
  };

  const sendReport = async () => {
    if (!selectedStudent) return;
    setSending(true); setStatusMsg(null);
    try {
      const r = await api.post('/reports/send', { studentId: selectedStudent });
      if (r.data.success) setStatusMsg({ type: 'success', text: 'Report sent successfully to parents!', link: r.data.email?.preview });
    } catch (e: any) { setStatusMsg({ type: 'error', text: e.response?.data?.message || 'Failed to send report' }); }
    setSending(false);
  };

  const attPct = report ? report.attendance.percentage : 0;
  const subPct = report && report.assignments.total > 0 ? Math.round((report.assignments.submitted / report.assignments.total) * 100) : 0;
  const avgPct = report ? report.assignments.avgMarks : 0;

  return (
    <div style={{ maxWidth: 1100 }}>
      {/* Page Header */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
              <div style={{ width: 44, height: 44, borderRadius: 14, background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>📊</div>
              <div>
                <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>Student Reports</h1>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0 }}>Generate & send professional academic transcripts</p>
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }}>
              <select value={selectedStudent}
                onChange={e => { setSelectedStudent(e.target.value); if (e.target.value) loadReport(e.target.value); else setReport(null); }}
                style={{ padding: '10px 40px 10px 16px', borderRadius: 12, background: 'var(--card-light)', border: '1.5px solid var(--border-light)', color: 'var(--text-light)', fontSize: '0.88rem', outline: 'none', minWidth: 240, cursor: 'pointer', appearance: 'none', fontWeight: 500 }}>
                <option value="">👤 Select Student...</option>
                {students.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
              </select>
              <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', fontSize: '0.7rem', color: 'var(--text-secondary)' }}>▼</span>
            </div>
          </div>
        </div>
      </div>

      {/* Status Message */}
      {statusMsg && (
        <div style={{ background: statusMsg.type === 'success' ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)', border: `1px solid ${statusMsg.type === 'success' ? 'rgba(16,185,129,0.25)' : 'rgba(239,68,68,0.25)'}`, borderRadius: 14, padding: '14px 18px', marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: '1.2rem' }}>{statusMsg.type === 'success' ? '✅' : '❌'}</span>
            <span style={{ fontWeight: 600, fontSize: '0.9rem', color: statusMsg.type === 'success' ? '#059669' : '#dc2626' }}>{statusMsg.text}</span>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {statusMsg.link && <a href={statusMsg.link} target="_blank" className="btn btn-sm btn-secondary" style={{ fontSize: '0.78rem' }}>View Preview ↗</a>}
            <button onClick={() => setStatusMsg(null)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '1.1rem', padding: 4 }}>✕</button>
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="card" style={{ textAlign: 'center', padding: 80 }}>
          <div className="spinner" style={{ margin: '0 auto 20px', width: 40, height: 40, borderWidth: 4 }} />
          <p style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Generating report...</p>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: 4 }}>Analyzing student performance data</p>
        </div>
      )}

      {/* Report Content */}
      {report ? (
        <div className="animate-fadeIn">
          {/* Action Bar */}
          <div style={{ display: 'flex', gap: 10, marginBottom: 20, justifyContent: 'flex-end' }} className="no-print">
            <button onClick={() => window.print()} className="btn btn-secondary btn-sm">🖨️ Print Report</button>
            <button onClick={sendReport} disabled={sending} className="btn btn-primary btn-sm">
              {sending ? '⏳ Sending...' : '📨 Send to Parents'}
            </button>
          </div>

          {/* Report Card */}
          <div className="card" style={{ padding: 0, overflow: 'hidden', borderRadius: 20 }}>
            {/* Gradient Header */}
            <div style={{ background: 'linear-gradient(135deg, #4f46e5 0%, #6366f1 50%, #818cf8 100%)', padding: '36px 36px 32px', color: 'white', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: -60, right: -40, width: 200, height: 200, borderRadius: '50%', background: 'rgba(255,255,255,0.06)' }} />
              <div style={{ position: 'absolute', bottom: -30, left: '30%', width: 120, height: 120, borderRadius: '50%', background: 'rgba(255,255,255,0.04)' }} />
              <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 20 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                      <span style={{ fontSize: '1.6rem' }}>🎓</span>
                      <div>
                        <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.15em', opacity: 0.7 }}>GraamShiksha</div>
                        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0, letterSpacing: '-0.01em' }}>Academic Progress Report</h2>
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', background: 'rgba(255,255,255,0.12)', borderRadius: 12, padding: '10px 16px', backdropFilter: 'blur(8px)' }}>
                    <div style={{ fontSize: '0.65rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', opacity: 0.8, marginBottom: 2 }}>Date Issued</div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{new Date(report.generatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Student Info Bar */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 0, borderBottom: '1px solid var(--border-light)' }}>
              {[
                { label: 'Student Name', value: report.student.name, icon: '👤' },
                { label: 'Department', value: report.student.department || 'General', icon: '🏛️' },
                { label: 'College', value: report.student.college || 'GraamShiksha', icon: '🎓' },
                { label: 'Email', value: report.student.email, icon: '✉️' },
              ].map((item, i) => (
                <div key={i} style={{ padding: '18px 24px', borderRight: i < 3 ? '1px solid var(--border-light)' : 'none', background: i % 2 === 0 ? 'rgba(99,102,241,0.02)' : 'transparent' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <span style={{ fontSize: '0.75rem' }}>{item.icon}</span>
                    <span style={{ fontSize: '0.65rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.1em' }}>{item.label}</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.value}</div>
                </div>
              ))}
            </div>

            {/* Performance Overview - Circle Stats */}
            <div style={{ padding: '32px 36px' }}>
              <h3 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 4, height: 18, borderRadius: 2, background: 'linear-gradient(180deg, #6366f1, #06b6d4)', display: 'inline-block' }} />
                Performance Overview
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 20 }}>
                {[
                  { label: 'Attendance', value: attPct, sub: `${report.attendance.present} of ${report.attendance.totalClasses} classes`, color: attPct >= 75 ? '#10b981' : '#ef4444', icon: '📅' },
                  { label: 'Submissions', value: subPct, sub: `${report.assignments.submitted} of ${report.assignments.total} tasks`, color: '#6366f1', icon: '📝' },
                  { label: 'Avg Score', value: avgPct, sub: `${report.assignments.graded} graded`, color: '#06b6d4', icon: '🏆' },
                ].map(s => (
                  <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 18, padding: '20px 22px', borderRadius: 16, border: '1px solid var(--border-light)', background: `linear-gradient(135deg, ${s.color}06, ${s.color}03)`, transition: 'all 0.3s' }}>
                    <div style={{ position: 'relative', flexShrink: 0 }}>
                      <CircleProgress value={s.value} color={s.color} size={72} stroke={6} />
                      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1rem', color: s.color }}>{s.value}%</div>
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem', marginBottom: 2 }}>{s.label}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{s.sub}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Attendance Breakdown Mini */}
            <div style={{ padding: '0 36px 28px' }}>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                {[
                  { label: 'Present', value: report.attendance.present, color: '#10b981', bg: 'rgba(16,185,129,0.08)' },
                  { label: 'Absent', value: report.attendance.absent, color: '#ef4444', bg: 'rgba(239,68,68,0.08)' },
                  { label: 'Late', value: report.attendance.late, color: '#f59e0b', bg: 'rgba(245,158,11,0.08)' },
                  { label: 'Pending', value: report.assignments.pending, color: '#8b5cf6', bg: 'rgba(139,92,246,0.08)' },
                ].map(item => (
                  <div key={item.label} style={{ flex: '1 1 100px', padding: '12px 16px', borderRadius: 12, background: item.bg, textAlign: 'center', minWidth: 100 }}>
                    <div style={{ fontWeight: 800, fontSize: '1.3rem', color: item.color }}>{item.value}</div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{item.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Enrolled Courses */}
            <div style={{ padding: '0 36px 28px' }}>
              <h3 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 4, height: 18, borderRadius: 2, background: 'linear-gradient(180deg, #8b5cf6, #06b6d4)', display: 'inline-block' }} />
                Enrolled Courses ({report.courses.length})
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 10 }}>
                {report.courses.map((c, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', borderRadius: 12, border: '1px solid var(--border-light)', background: 'rgba(99,102,241,0.02)', transition: 'all 0.2s' }}>
                    <div style={{ width: 38, height: 38, borderRadius: 10, background: `linear-gradient(135deg, ${['#6366f1','#06b6d4','#8b5cf6','#10b981','#f59e0b'][i%5]}, ${['#818cf8','#22d3ee','#a78bfa','#34d399','#fbbf24'][i%5]})`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: '0.85rem', flexShrink: 0 }}>{c.title.charAt(0)}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.88rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.title}</div>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.76rem' }}>{c.subject} · {c.teacher}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Assignment Details Table */}
            {report.assignments.details.length > 0 && (
              <div style={{ padding: '0 36px 28px' }}>
                <h3 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 4, height: 18, borderRadius: 2, background: 'linear-gradient(180deg, #f59e0b, #ef4444)', display: 'inline-block' }} />
                  Assignment Details ({report.assignments.details.length})
                </h3>
                <div style={{ overflowX: 'auto', borderRadius: 14, border: '1px solid var(--border-light)' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                    <thead>
                      <tr style={{ background: 'rgba(99,102,241,0.04)' }}>
                        <th style={{ textAlign: 'left', padding: '12px 18px', fontWeight: 700, color: '#475569', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', borderBottom: '2px solid var(--border-light)' }}>#</th>
                        <th style={{ textAlign: 'left', padding: '12px 18px', fontWeight: 700, color: '#475569', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', borderBottom: '2px solid var(--border-light)' }}>Assignment</th>
                        <th style={{ textAlign: 'left', padding: '12px 18px', fontWeight: 700, color: '#475569', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', borderBottom: '2px solid var(--border-light)' }}>Course</th>
                        <th style={{ textAlign: 'center', padding: '12px 18px', fontWeight: 700, color: '#475569', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', borderBottom: '2px solid var(--border-light)' }}>Status</th>
                        <th style={{ textAlign: 'right', padding: '12px 18px', fontWeight: 700, color: '#475569', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', borderBottom: '2px solid var(--border-light)' }}>Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.assignments.details.slice(0, 15).map((a, i) => (
                        <tr key={i} style={{ borderBottom: '1px solid rgba(226,232,240,0.5)', transition: 'background 0.15s' }}
                          onMouseEnter={e => (e.currentTarget.style.background = 'rgba(99,102,241,0.03)')}
                          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                          <td style={{ padding: '12px 18px', color: 'var(--text-secondary)', fontSize: '0.82rem', fontWeight: 600 }}>{i + 1}</td>
                          <td style={{ padding: '12px 18px', fontWeight: 600 }}>{a.title}</td>
                          <td style={{ padding: '12px 18px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{a.course}</td>
                          <td style={{ padding: '12px 18px', textAlign: 'center' }}>
                            <span className={`badge ${a.status === 'Graded' ? 'badge-success' : a.status === 'Overdue' ? 'badge-danger' : a.status === 'Submitted' ? 'badge-primary' : 'badge-warning'}`}>{a.status}</span>
                          </td>
                          <td style={{ padding: '12px 18px', textAlign: 'right', fontWeight: 700, color: '#6366f1', fontSize: '0.9rem' }}>{a.marks}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Footer */}
            <div style={{ padding: '18px 36px', borderTop: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(99,102,241,0.02)', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '1rem' }}>🎓</span>
                <span style={{ fontWeight: 700 }}>GraamShiksha</span>
                <span>· Official Academic Report</span>
              </div>
              <span>© {new Date().getFullYear()} GraamShiksha Platform</span>
            </div>
          </div>
        </div>
      ) : !loading && (
        /* Empty State */
        <div className="card" style={{ textAlign: 'center', padding: '70px 30px' }}>
          <div style={{ width: 100, height: 100, borderRadius: '50%', background: 'linear-gradient(135deg, rgba(99,102,241,0.1), rgba(6,182,212,0.08))', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', fontSize: '2.8rem' }}>📊</div>
          <h3 style={{ fontWeight: 800, fontSize: '1.2rem', marginBottom: 8 }}>Select a Student</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', maxWidth: 360, margin: '0 auto 20px', lineHeight: 1.6 }}>
            Choose a student from the dropdown above to generate their comprehensive academic progress report.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 24, flexWrap: 'wrap' }}>
            {[
              { icon: '📅', label: 'Attendance Tracking' },
              { icon: '📝', label: 'Assignment Analysis' },
              { icon: '📨', label: 'Email to Parents' },
            ].map(f => (
              <div key={f.label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                <span>{f.icon}</span>
                <span style={{ fontWeight: 500 }}>{f.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
