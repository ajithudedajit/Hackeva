'use client';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/lib/store';
import api from '@/lib/api';
import Link from 'next/link';

interface Stats { totalStudents?: number; totalTeachers?: number; totalCourses?: number; pendingApprovals?: number; }
interface Course { _id: string; title: string; subject: string; teacher?: { name: string }; students?: string[]; }
interface Assignment { _id: string; title: string; dueDate: string; course?: { title: string }; type?: string; totalMarks?: number; submissions?: any[]; }
interface Notification { _id: string; title: string; message: string; isRead: boolean; createdAt: string; }
interface XPData { total: number; level: number; xpProgress: number; xpForNextLevel: number; assignmentsCompleted: number; quizzesCompleted: number; perfectScores: number; avgPercentage: number; badges: { name: string; icon: string; desc: string }[]; }

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<Stats>({});
  const [courses, setCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [xp, setXP] = useState<XPData | null>(null);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [cR, nR] = await Promise.all([api.get('/courses'), api.get('/notifications')]);
        setCourses(cR.data.courses?.slice(0, 5) || []);
        setNotifications(nR.data.notifications?.slice(0, 5) || []);
        if (user?.role !== 'parent') {
          const aR = await api.get('/assignments');
          setAssignments(aR.data.assignments?.slice(0, 5) || []);
        }
        if (user?.role === 'admin') {
          try { const sR = await api.get('/admin/stats'); setStats(sR.data.stats || {}); } catch {}
        }
        if (user?.role === 'student') {
          try { const xR = await api.get('/assignments/xp'); setXP(xR.data.xp || null); } catch {}
        }
        try { const atR = await api.get('/attendance'); setAttendance(atR.data.attendance || []); } catch {}
      } catch {} finally { setLoading(false); }
    };
    load();
  }, [user]);

  const getRoleColor = () => {
    if (user?.role === 'admin') return '#7c3aed';
    if (user?.role === 'teacher') return '#0891b2';
    if (user?.role === 'student') return '#059669';
    return '#d97706';
  };

  const getDaysUntil = (d: string) => Math.ceil((new Date(d).getTime() - Date.now()) / 86400000);

  // Attendance calc
  const myAtt = attendance.reduce((a, r) => {
    const me = r.records?.find((x: any) => (typeof x.student === 'string' ? x.student : x.student?._id) === user?.id);
    if (me) { a.total++; if (me.status === 'present') a.present++; }
    return a;
  }, { total: 0, present: 0 });
  const attPct = myAtt.total ? Math.round((myAtt.present / myAtt.total) * 100) : 100;

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><div className="spinner" style={{ width: 40, height: 40, borderWidth: 4 }} /></div>;

  const rc = getRoleColor();

  return (
    <div style={{ maxWidth: 1200 }}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
          <div style={{ width: 48, height: 48, borderRadius: '50%', background: `linear-gradient(135deg,${rc},${rc}88)`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 800, fontSize: '1.2rem' }}>{user?.name.charAt(0).toUpperCase()}</div>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 17 ? 'Afternoon' : 'Evening'}, {user?.name.split(' ')[0]}! 👋</h1>
            <p style={{ color: '#64748b', fontSize: '0.88rem', textTransform: 'capitalize' }}>{user?.role} · {user?.college || 'GraamShiksha'}</p>
          </div>
        </div>
      </div>

      {/* Admin Stats */}
      {user?.role === 'admin' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 16, marginBottom: 28 }}>
          {[
            { icon: '👨‍🎓', label: 'Students', value: stats.totalStudents ?? 0, color: '#059669', bg: '#d1fae5' },
            { icon: '👨‍🏫', label: 'Teachers', value: stats.totalTeachers ?? 0, color: '#0891b2', bg: '#cffafe' },
            { icon: '📚', label: 'Courses', value: stats.totalCourses ?? 0, color: '#7c3aed', bg: '#ede9fe' },
            { icon: '⏳', label: 'Pending', value: stats.pendingApprovals ?? 0, color: '#d97706', bg: '#fef3c7' },
          ].map(s => (
            <div key={s.label} className="stat-card">
              <div className="stat-icon" style={{ background: s.bg, color: s.color }}>{s.icon}</div>
              <div>
                <div style={{ fontSize: '1.8rem', fontWeight: 800, color: s.color }}>{s.value}</div>
                <div style={{ color: '#64748b', fontSize: '0.82rem' }}>{s.label}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Student XP Bar */}
      {user?.role === 'student' && xp && (
        <div className="card" style={{ marginBottom: 20, padding: 20, background: 'linear-gradient(135deg,rgba(99,102,241,0.08),rgba(6,182,212,0.06))' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ width: 52, height: 52, borderRadius: 14, background: 'linear-gradient(135deg,#6366f1,#06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 800, fontSize: '1.1rem' }}>⚡</div>
              <div>
                <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>Level {xp.level} · {xp.total} XP</div>
                <div style={{ color: '#64748b', fontSize: '0.8rem' }}>{xp.xpProgress}/{xp.xpForNextLevel} to next level</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {xp.badges.slice(0, 4).map(b => (
                <span key={b.name} title={b.desc} style={{ fontSize: '1.4rem', cursor: 'help' }}>{b.icon}</span>
              ))}
            </div>
          </div>
          <div style={{ marginTop: 12, height: 8, borderRadius: 4, background: 'rgba(255,255,255,0.15)', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${(xp.xpProgress / xp.xpForNextLevel) * 100}%`, background: 'linear-gradient(90deg,#6366f1,#06b6d4)', borderRadius: 4, transition: 'width 0.5s' }} />
          </div>
        </div>
      )}

      {/* Student Stats Row */}
      {user?.role === 'student' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 14, marginBottom: 24 }}>
          {[
            { icon: '📊', label: 'Attendance', value: `${attPct}%`, color: attPct >= 75 ? '#10b981' : '#ef4444' },
            { icon: '📝', label: 'Assignments', value: xp?.assignmentsCompleted ?? 0, color: '#6366f1' },
            { icon: '🧠', label: 'Quizzes', value: xp?.quizzesCompleted ?? 0, color: '#8b5cf6' },
            { icon: '💎', label: 'Avg Score', value: `${xp?.avgPercentage ?? 0}%`, color: '#06b6d4' },
          ].map(s => (
            <div key={s.label} className="card" style={{ padding: 16, textAlign: 'center' }}>
              <div style={{ fontSize: '1.5rem', marginBottom: 4 }}>{s.icon}</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Teacher Stats Row */}
      {user?.role === 'teacher' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 14, marginBottom: 24 }}>
          {[
            { icon: '📚', label: 'My Courses', value: courses.length, color: '#6366f1' },
            { icon: '📝', label: 'Assignments', value: assignments.length, color: '#0891b2' },
            { icon: '👥', label: 'Total Students', value: courses.reduce((s, c) => s + (c.students?.length || 0), 0), color: '#10b981' },
            { icon: '📊', label: 'Submissions', value: assignments.reduce((s, a) => s + (a.submissions?.length || 0), 0), color: '#f59e0b' },
          ].map(s => (
            <div key={s.label} className="card" style={{ padding: 16, textAlign: 'center' }}>
              <div style={{ fontSize: '1.5rem', marginBottom: 4 }}>{s.icon}</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Parent Stats */}
      {user?.role === 'parent' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 14, marginBottom: 24 }}>
          {[
            { icon: '🎓', label: 'Enrolled Courses', value: courses.length, color: '#6366f1' },
            { icon: '📊', label: 'Attendance', value: `${attPct}%`, color: attPct >= 75 ? '#10b981' : '#ef4444' },
            { icon: '🔔', label: 'Notifications', value: notifications.filter(n => !n.isRead).length, color: '#f59e0b' },
            { icon: '📅', label: 'Total Classes', value: myAtt.total, color: '#0891b2' },
          ].map(s => (
            <div key={s.label} className="card" style={{ padding: 16, textAlign: 'center' }}>
              <div style={{ fontSize: '1.5rem', marginBottom: 4 }}>{s.icon}</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Main Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', gap: 20 }}>
        {/* Courses Card */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontWeight: 700, fontSize: '1rem' }}>
              {user?.role === 'parent' ? "🎓 Child's Classes" : user?.role === 'teacher' ? "👨‍🏫 My Courses" : "📚 My Courses"}
            </h2>
            <Link href="/courses" className="btn btn-secondary btn-sm">View All</Link>
          </div>
          {courses.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 30, color: '#94a3b8' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: 8 }}>📭</div>
              <p style={{ fontSize: '0.88rem' }}>No courses yet</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {courses.map(c => (
                <Link key={c._id} href={`/courses/${c._id}`} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, background: '#f8fafc', borderRadius: 10, textDecoration: 'none', color: 'inherit' }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: 'linear-gradient(135deg,#4f46e5,#06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '1.1rem' }}>📘</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.title}</div>
                    <div style={{ color: '#94a3b8', fontSize: '0.76rem' }}>{c.subject} {c.teacher ? `· ${c.teacher.name}` : ''}</div>
                  </div>
                  <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>{c.students?.length ?? 0} 👥</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Assignments / Notifications */}
        <div className="card">
          {user?.role === 'student' || user?.role === 'teacher' ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h2 style={{ fontWeight: 700, fontSize: '1rem' }}>{user?.role === 'teacher' ? "📝 Created Tasks" : "📝 Upcoming Tasks"}</h2>
                <Link href="/assignments" className="btn btn-secondary btn-sm">View All</Link>
              </div>
              {assignments.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 30, color: '#94a3b8' }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: 8 }}>✅</div>
                  <p style={{ fontSize: '0.88rem' }}>No tasks yet</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {assignments.map(a => {
                    const days = getDaysUntil(a.dueDate);
                    return (
                      <div key={a._id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, background: '#f8fafc', borderRadius: 10 }}>
                        <div style={{ width: 40, height: 40, borderRadius: 10, background: a.type === 'quiz' ? '#ede9fe' : days < 2 ? '#fee2e2' : '#d1fae5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem' }}>
                          {a.type === 'quiz' ? '🧠' : days < 2 ? '🔴' : '🟢'}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.88rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.title}</div>
                          <div style={{ color: '#94a3b8', fontSize: '0.76rem' }}>{a.course?.title} · {a.type === 'quiz' ? 'Quiz' : 'Assignment'}</div>
                        </div>
                        <span className={`badge ${days < 2 ? 'badge-danger' : 'badge-success'}`} style={{ fontSize: '0.7rem' }}>
                          {days < 0 ? 'Overdue' : days === 0 ? 'Today' : `${days}d`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h2 style={{ fontWeight: 700, fontSize: '1rem' }}>🔔 Notifications</h2>
                <Link href="/notifications" className="btn btn-secondary btn-sm">View All</Link>
              </div>
              {notifications.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 30, color: '#94a3b8' }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: 8 }}>🔕</div>
                  <p style={{ fontSize: '0.88rem' }}>No notifications</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {notifications.map(n => (
                    <div key={n._id} style={{ padding: 12, borderRadius: 10, background: n.isRead ? '#f8fafc' : '#ede9fe', borderLeft: `3px solid ${n.isRead ? '#e2e8f0' : '#4f46e5'}` }}>
                      <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{n.title}</div>
                      <div style={{ color: '#64748b', fontSize: '0.78rem', marginTop: 2 }}>{n.message}</div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Quick Actions */}
        <div className="card">
          <h2 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 16 }}>⚡ Quick Actions</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {[
              ...(user?.role === 'teacher' ? [
                { icon: '📋', label: 'Mark Attendance', href: '/attendance' },
                { icon: '📹', label: 'Start Live Class', href: '/courses' },
                { icon: '✏️', label: 'New Assignment', href: '/assignments' },
                { icon: '🧠', label: 'Create Quiz', href: '/assignments' },
                { icon: '📊', label: 'Reports', href: '/reports' },
                { icon: '💬', label: 'Message', href: '/chat' },
              ] : []),
              ...(user?.role === 'student' ? [
                { icon: '🤖', label: 'Ask AI', href: '/ai-assistant' },
                { icon: '📅', label: 'Attendance', href: '/attendance' },
                { icon: '📚', label: 'Courses', href: '/courses' },
                { icon: '🧠', label: 'Quizzes', href: '/assignments' },
                { icon: '⚡', label: 'My XP', href: '/assignments' },
                { icon: '💬', label: 'Chat', href: '/chat' },
              ] : []),
              ...(user?.role === 'parent' ? [
                { icon: '📅', label: 'Attendance', href: '/attendance' },
                { icon: '📊', label: 'Progress', href: '/courses' },
                { icon: '💬', label: 'Message Teacher', href: '/chat' },
                { icon: '🔔', label: 'Notifications', href: '/notifications' },
                { icon: '📋', label: 'Reports', href: '/reports' },
                { icon: '📚', label: 'Courses', href: '/courses' },
              ] : []),
              ...(user?.role === 'admin' ? [
                { icon: '👥', label: 'Manage Users', href: '/settings' },
                { icon: '📚', label: 'All Courses', href: '/courses' },
                { icon: '📊', label: 'Analytics', href: '/attendance' },
                { icon: '📢', label: 'Announce', href: '/notifications' },
                { icon: '📋', label: 'Reports', href: '/reports' },
                { icon: '⚙️', label: 'Settings', href: '/settings' },
              ] : []),
            ].map(a => (
              <Link key={a.label} href={a.href} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '14px 10px', background: '#f8fafc', borderRadius: 12, textDecoration: 'none', color: '#374151', border: '1px solid #e2e8f0', textAlign: 'center', transition: 'all 0.2s' }}>
                <span style={{ fontSize: '1.4rem' }}>{a.icon}</span>
                <span style={{ fontSize: '0.76rem', fontWeight: 600 }}>{a.label}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Badges Card - Student only */}
        {user?.role === 'student' && xp && xp.badges.length > 0 && (
          <div className="card">
            <h2 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 16 }}>🏆 My Badges</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(130px,1fr))', gap: 10 }}>
              {xp.badges.map(b => (
                <div key={b.name} style={{ textAlign: 'center', padding: 14, borderRadius: 12, background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.15)' }}>
                  <div style={{ fontSize: '2rem', marginBottom: 4 }}>{b.icon}</div>
                  <div style={{ fontWeight: 700, fontSize: '0.78rem' }}>{b.name}</div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', marginTop: 2 }}>{b.desc}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Activity - Teacher */}
        {user?.role === 'teacher' && (
          <div className="card">
            <h2 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 16 }}>📈 Recent Activity</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {attendance.slice(0, 4).map(r => (
                <div key={r._id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 10, borderRadius: 8, background: '#f8fafc' }}>
                  <span style={{ fontSize: '1.2rem' }}>📅</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.82rem' }}>{r.course?.title}</div>
                    <div style={{ color: '#94a3b8', fontSize: '0.72rem' }}>{new Date(r.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</div>
                  </div>
                  <span style={{ fontSize: '0.78rem', color: '#10b981', fontWeight: 600 }}>{r.records?.filter((x: any) => x.status === 'present').length}/{r.records?.length}</span>
                </div>
              ))}
              {attendance.length === 0 && <p style={{ color: '#94a3b8', fontSize: '0.85rem', textAlign: 'center', padding: 20 }}>No recent activity</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
