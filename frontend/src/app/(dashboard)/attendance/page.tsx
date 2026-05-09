'use client';
import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';

interface StudentRecord {
  student: { _id: string; name: string; email?: string } | string;
  status: 'present' | 'absent' | 'late';
}

interface AttendanceRecord {
  _id: string;
  course: { _id: string; title: string };
  date: string;
  records: StudentRecord[];
  teacher?: { name: string };
}

const statusColor: Record<string, string> = { present: '#10b981', absent: '#ef4444', late: '#f59e0b' };
const statusBg: Record<string, string> = { present: 'rgba(16,185,129,0.15)', absent: 'rgba(239,68,68,0.15)', late: 'rgba(245,158,11,0.15)' };

export default function AttendancePage() {
  const { user } = useAuthStore();
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState<{ _id: string; title: string; students?: any[] }[]>([]);
  const [showMark, setShowMark] = useState(false);
  const [markForm, setMarkForm] = useState({ courseId: '', date: new Date().toISOString().split('T')[0] });
  const [studentStatuses, setStudentStatuses] = useState<Record<string, 'present' | 'absent' | 'late'>>({});
  const [markLoading, setMarkLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [selectedCourse, setSelectedCourse] = useState<{ _id: string; title: string; students?: any[] } | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [aRes, cRes] = await Promise.all([api.get('/attendance'), api.get('/courses')]);
      setAttendance(aRes.data.attendance || []);
      setCourses(cRes.data.courses || []);
    } catch { setAttendance([]); }
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Auto-refresh every 10 seconds
  useEffect(() => {
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleCourseSelect = (courseId: string) => {
    setMarkForm(p => ({ ...p, courseId }));
    const course = courses.find(c => c._id === courseId) || null;
    setSelectedCourse(course);
    const init: Record<string, 'present' | 'absent' | 'late'> = {};
    (course?.students || []).forEach((s: any) => { init[s._id || s] = 'present'; });
    setStudentStatuses(init);
  };

  const handleMarkAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    setMarkLoading(true);
    try {
      const records = Object.entries(studentStatuses).map(([student, status]) => ({ student, status }));
      await api.post('/attendance', { course: markForm.courseId, date: markForm.date, records });
      setShowMark(false);
      setSuccessMsg('Attendance marked successfully!');
      fetchData();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: any) {
      setSuccessMsg(`❌ ${err?.response?.data?.message || 'Failed to mark attendance'}`);
      setTimeout(() => setSuccessMsg(''), 3000);
    }
    setMarkLoading(false);
  };

  const isTeacherOrAdmin = user?.role === 'teacher' || user?.role === 'admin';

  // Helper to get student id from record
  const getStudentId = (s: StudentRecord['student']) =>
    typeof s === 'string' ? s : s?._id;

  const getStudentName = (s: StudentRecord['student']) =>
    typeof s === 'string' ? 'Student' : s?.name || 'Student';

  // Calculate student's own attendance percentage
  const myAttendance = attendance.reduce((acc, rec) => {
    const myRecord = rec.records?.find(r => getStudentId(r.student) === user?.id);
    if (myRecord) {
      acc.total++;
      if (myRecord.status === 'present') acc.present++;
    }
    return acc;
  }, { total: 0, present: 0 });
  const myPct = myAttendance.total ? Math.round((myAttendance.present / myAttendance.total) * 100) : 100;

  const overlayStyle: React.CSSProperties = { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' };
  const modalStyle: React.CSSProperties = { background: '#1e293b', borderRadius: '20px', padding: '28px', border: '1px solid rgba(255,255,255,0.1)', width: '100%', maxWidth: '540px', maxHeight: '90vh', overflowY: 'auto' };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Attendance</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: '4px 0 0' }}>Track and manage class attendance · Auto-refreshes every 10s</p>
        </div>
        {isTeacherOrAdmin && (
          <button id="mark-attendance-btn" onClick={() => setShowMark(true)}
            style={{ padding: '10px 20px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg,#10b981,#059669)', color: 'white', fontWeight: 600, cursor: 'pointer' }}>
            ✅ Mark Attendance
          </button>
        )}
      </div>

      {successMsg && (
        <div style={{ background: successMsg.startsWith('❌') ? 'rgba(239,68,68,0.12)' : 'rgba(16,185,129,0.15)', border: `1px solid ${successMsg.startsWith('❌') ? 'rgba(239,68,68,0.4)' : 'rgba(16,185,129,0.4)'}`, borderRadius: '10px', padding: '12px 16px', color: successMsg.startsWith('❌') ? '#fca5a5' : '#34d399', marginBottom: '16px', fontWeight: 600 }}>
          {successMsg.startsWith('❌') ? successMsg : `✅ ${successMsg}`}
        </div>
      )}

      {/* Student attendance summary */}
      {user?.role === 'student' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: '16px', marginBottom: '24px' }}>
          {[
            { label: 'Overall %', value: `${myPct}%`, icon: '📊', color: myPct >= 75 ? '#10b981' : '#ef4444' },
            { label: 'Classes Attended', value: myAttendance.present, icon: '✅', color: '#10b981' },
            { label: 'Total Classes', value: myAttendance.total, icon: '📅', color: '#3b82f6' },
            { label: 'Absences', value: myAttendance.total - myAttendance.present, icon: '❌', color: '#ef4444' },
          ].map(s => (
            <div key={s.label} className="card" style={{ padding: '16px', textAlign: 'center' }}>
              <div style={{ fontSize: '1.8rem', marginBottom: '6px' }}>{s.icon}</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '2px' }}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Attendance warning */}
      {user?.role === 'student' && myPct < 75 && myAttendance.total > 0 && (
        <div style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.4)', borderRadius: '12px', padding: '14px 18px', color: '#fca5a5', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '1.5rem' }}>⚠️</span>
          <div>
            <div style={{ fontWeight: 700 }}>Low Attendance Warning</div>
            <div style={{ fontSize: '0.85rem', opacity: 0.8 }}>Your attendance is below 75%. Please attend more classes to avoid academic consequences.</div>
          </div>
        </div>
      )}

      {/* Records */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-secondary)' }}>
          <div className="spinner" style={{ margin: '0 auto 16px', width: 36, height: 36, borderWidth: 4 }} />
          <p>Loading attendance records...</p>
        </div>
      ) : attendance.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px', background: 'var(--bg-card)', borderRadius: '16px', color: 'var(--text-secondary)' }}>
          <div style={{ fontSize: '3rem', marginBottom: '12px' }}>📅</div>
          <p style={{ fontWeight: 600 }}>No attendance records yet</p>
          {isTeacherOrAdmin && <p style={{ fontSize: '0.85rem' }}>Use &quot;Mark Attendance&quot; to record today&apos;s attendance.</p>}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {attendance.map(rec => {
            const presentCount = rec.records?.filter(r => r.status === 'present').length || 0;
            const total = rec.records?.length || 0;
            const myRec = rec.records?.find(r => getStudentId(r.student) === user?.id);
            return (
              <div key={rec._id} className="card" style={{ padding: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '1.3rem' }}>📅</span>
                      <h3 style={{ color: 'var(--text-primary)', fontWeight: 700, margin: 0, fontSize: '1rem' }}>
                        {rec.course?.title || 'Unknown Course'}
                      </h3>
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                        {new Date(rec.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                    {isTeacherOrAdmin ? (
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        <span style={{ color: '#10b981', fontWeight: 600 }}>{presentCount}</span>/{total} students present
                        {rec.teacher && <span style={{ marginLeft: '12px' }}>· Marked by {rec.teacher.name}</span>}
                      </div>
                    ) : myRec ? (
                      <span style={{ display: 'inline-block', padding: '4px 12px', borderRadius: '20px', background: statusBg[myRec.status], color: statusColor[myRec.status], fontWeight: 700, fontSize: '0.8rem', textTransform: 'uppercase' }}>
                        {myRec.status === 'present' ? '✅' : myRec.status === 'absent' ? '❌' : '⏰'} {myRec.status}
                      </span>
                    ) : (
                      <span style={{ color: '#64748b', fontSize: '0.85rem' }}>Not recorded for you</span>
                    )}

                    {/* Teacher: Show student dots breakdown */}
                    {isTeacherOrAdmin && total > 0 && (
                      <div style={{ display: 'flex', gap: '3px', flexWrap: 'wrap', marginTop: '10px' }}>
                        {rec.records?.slice(0, 20).map((r, i) => (
                          <div key={i} title={`${getStudentName(r.student)}: ${r.status}`}
                            style={{ width: '14px', height: '14px', borderRadius: '3px', background: statusColor[r.status], opacity: 0.8 }} />
                        ))}
                        {total > 20 && <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>+{total - 20}</span>}
                      </div>
                    )}
                  </div>

                  {/* Percentage ring for teacher */}
                  {isTeacherOrAdmin && total > 0 && (
                    <div style={{ textAlign: 'center', flexShrink: 0 }}>
                      <div style={{ fontSize: '1.4rem', fontWeight: 800, color: presentCount / total >= 0.75 ? '#10b981' : '#ef4444' }}>
                        {Math.round((presentCount / total) * 100)}%
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>present</div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Mark Attendance Modal */}
      {showMark && (
        <div style={overlayStyle} onClick={e => e.target === e.currentTarget && setShowMark(false)}>
          <div style={modalStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h2 style={{ color: 'white', fontWeight: 700, margin: 0 }}>Mark Attendance</h2>
              <button onClick={() => setShowMark(false)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '1.2rem' }}>✕</button>
            </div>
            <form onSubmit={handleMarkAttendance} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ color: '#94a3b8', fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: '6px' }}>SELECT COURSE</label>
                <select value={markForm.courseId} onChange={e => handleCourseSelect(e.target.value)} required
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.15)', color: 'white', fontSize: '0.9rem', outline: 'none' }}>
                  <option value="">Choose course...</option>
                  {courses.map(c => <option key={c._id} value={c._id}>{c.title}</option>)}
                </select>
              </div>
              <div>
                <label style={{ color: '#94a3b8', fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: '6px' }}>DATE</label>
                <input type="date" value={markForm.date} onChange={e => setMarkForm(p => ({ ...p, date: e.target.value }))} required
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.15)', color: 'white', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box' }} />
              </div>

              {selectedCourse?.students && selectedCourse.students.length > 0 ? (
                <div>
                  <label style={{ color: '#94a3b8', fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: '10px' }}>
                    STUDENTS ({selectedCourse.students.length})
                  </label>
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
                    {(['present', 'absent', 'late'] as const).map(s => (
                      <button key={s} type="button"
                        onClick={() => {
                          const all: Record<string, typeof s> = {};
                          selectedCourse.students!.forEach((st: any) => { all[st._id || st] = s; });
                          setStudentStatuses(all);
                        }}
                        style={{ flex: 1, padding: '5px', borderRadius: '6px', border: `1px solid ${statusColor[s]}40`, background: `${statusColor[s]}15`, color: statusColor[s], fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}>
                        All {s}
                      </button>
                    ))}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '240px', overflowY: 'auto' }}>
                    {selectedCourse.students.map((s: any) => {
                      const sid = s._id || s;
                      const status = studentStatuses[sid] || 'present';
                      return (
                        <div key={sid} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderRadius: '8px', background: 'rgba(255,255,255,0.04)' }}>
                          <span style={{ color: 'white', fontSize: '0.875rem' }}>{s.name || sid}</span>
                          <div style={{ display: 'flex', gap: '4px' }}>
                            {(['present', 'absent', 'late'] as const).map(st => (
                              <button key={st} type="button"
                                onClick={() => setStudentStatuses(p => ({ ...p, [sid]: st }))}
                                style={{ padding: '4px 8px', borderRadius: '5px', border: 'none', background: status === st ? statusBg[st] : 'rgba(255,255,255,0.07)', color: status === st ? statusColor[st] : '#64748b', fontSize: '0.72rem', fontWeight: 600, cursor: 'pointer' }}>
                                {st[0].toUpperCase()}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : markForm.courseId ? (
                <p style={{ color: '#94a3b8', fontSize: '0.85rem', textAlign: 'center' }}>No enrolled students found for this course.</p>
              ) : null}

              <button type="submit" disabled={markLoading || !markForm.courseId}
                style={{ padding: '12px', borderRadius: '10px', border: 'none', background: markLoading || !markForm.courseId ? 'rgba(16,185,129,0.4)' : 'linear-gradient(135deg,#10b981,#059669)', color: 'white', fontWeight: 700, cursor: markLoading || !markForm.courseId ? 'not-allowed' : 'pointer', marginTop: '4px' }}>
                {markLoading ? '⏳ Saving...' : '✅ Save Attendance'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
