'use client';
import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import Link from 'next/link';

interface Course {
  _id: string; title: string; subject: string; description: string;
  department: string; semester: number;
  teacher?: { _id?: string; name: string; avatar?: string };
  students?: { _id: string; name: string }[];
}

export default function CourseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'overview'|'live'|'materials'|'students'>('overview');
  const [isLive, setIsLive] = useState(false);
  const [viewers, setViewers] = useState(0);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [liveError, setLiveError] = useState('');
  const socketRef = useRef<any>(null);

  const fetchCourse = useCallback(async () => {
    try {
      const { data } = await api.get(`/courses/${params.id}`);
      if (data.success) setCourse(data.course);
    } catch { }
    setLoading(false);
  }, [params.id]);

  useEffect(() => { fetchCourse(); }, [fetchCourse]);

  // Socket connection for live class
  useEffect(() => {
    let io: any;
    const connectSocket = async () => {
      try {
        const { io: socketIO } = await import('socket.io-client');
        const url = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000';
        io = socketIO(url, { auth: { token: localStorage.getItem('token') } });
        socketRef.current = io;
        io.on('live-class:started', (d: any) => {
          if (d.courseId === params.id) { setIsLive(true); setViewers(1); }
        });
        io.on('live-class:stopped', (d: any) => {
          if (d.courseId === params.id) { setIsLive(false); setViewers(0); }
        });
        io.on('live-class:viewer-joined', () => setViewers(v => v + 1));
      } catch { }
    };
    connectSocket();
    return () => { io?.disconnect(); };
  }, [params.id]);

  const startLiveClass = async () => {
    try {
      setLiveError('');
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setStream(mediaStream);
      if (localVideoRef.current) localVideoRef.current.srcObject = mediaStream;
      setIsLive(true);
      socketRef.current?.emit('live-class:start', {
        courseId: params.id, teacherName: user?.name, teacherId: user?.id,
      });
      setTab('live');
    } catch (err: any) {
      setLiveError('Camera/mic access denied. Please allow permissions.');
    }
  };

  const stopLiveClass = () => {
    stream?.getTracks().forEach(t => t.stop());
    setStream(null);
    setIsLive(false);
    socketRef.current?.emit('live-class:stop', { courseId: params.id });
  };

  const joinLiveClass = () => {
    socketRef.current?.emit('live-class:join', {
      courseId: params.id, studentName: user?.name, studentId: user?.id,
    });
    setTab('live');
  };

  const isTeacher = user?.role === 'teacher' || user?.role === 'admin';
  const isCourseTeacher = course?.teacher?._id === user?.id;
  const colors = ['#6366f1','#06b6d4','#10b981','#f59e0b','#ef4444','#8b5cf6'];
  const accent = colors[(course?.title?.length || 0) % colors.length];

  if (loading) return (
    <div style={{ display:'flex', justifyContent:'center', padding:'80px' }}>
      <div className="spinner" style={{ width:40, height:40, borderWidth:4 }} />
    </div>
  );

  if (!course) return (
    <div className="card" style={{ textAlign:'center', padding:'60px' }}>
      <div style={{ fontSize:'4rem', marginBottom:12 }}>📭</div>
      <h2 style={{ color:'var(--text-primary)' }}>Course Not Found</h2>
      <Link href="/courses" style={{ color:'#818cf8', textDecoration:'none', fontWeight:600 }}>← Back to Courses</Link>
    </div>
  );

  return (
    <div style={{ maxWidth:1100 }}>
      {/* Hero Header */}
      <div style={{ background:`linear-gradient(135deg, ${accent}15, ${accent}08)`, border:`1px solid ${accent}30`, borderRadius:24, padding:'32px 28px', marginBottom:24, position:'relative', overflow:'hidden' }}>
        <div style={{ position:'absolute', top:-40, right:-40, width:160, height:160, borderRadius:'50%', background:`${accent}10`, filter:'blur(40px)' }} />
        <div style={{ position:'relative', zIndex:1 }}>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:16 }}>
            <Link href="/courses" style={{ color:'var(--text-secondary)', textDecoration:'none', fontSize:'0.85rem', fontWeight:600 }}>← Courses</Link>
            <span style={{ background:`${accent}20`, color:accent, padding:'3px 12px', borderRadius:20, fontSize:'0.75rem', fontWeight:700, border:`1px solid ${accent}30` }}>{course.subject}</span>
            <span style={{ color:'var(--text-secondary)', fontSize:'0.75rem' }}>Sem {course.semester}</span>
            {isLive && <span style={{ background:'#ef444420', color:'#ef4444', padding:'3px 12px', borderRadius:20, fontSize:'0.72rem', fontWeight:700, display:'flex', alignItems:'center', gap:4 }}><span style={{ width:6, height:6, borderRadius:'50%', background:'#ef4444', animation:'pulse-dot 1.5s infinite' }} />LIVE</span>}
          </div>
          <h1 style={{ fontSize:'1.8rem', fontWeight:800, color:'var(--text-primary)', margin:'0 0 8px' }}>{course.title}</h1>
          <p style={{ color:'var(--text-secondary)', fontSize:'0.9rem', lineHeight:1.6, maxWidth:600, margin:'0 0 16px' }}>{course.description || 'Explore this course with live classes, assignments, and study materials.'}</p>
          <div style={{ display:'flex', alignItems:'center', gap:20, flexWrap:'wrap' }}>
            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
              <div style={{ width:36, height:36, borderRadius:'50%', background:`linear-gradient(135deg,${accent},${accent}88)`, display:'flex', alignItems:'center', justifyContent:'center', color:'white', fontWeight:700, fontSize:'0.85rem' }}>{course.teacher?.name?.[0] || 'T'}</div>
              <div>
                <div style={{ fontSize:'0.78rem', color:'var(--text-secondary)' }}>Instructor</div>
                <div style={{ fontSize:'0.88rem', fontWeight:600 }}>{course.teacher?.name || 'TBD'}</div>
              </div>
            </div>
            <div style={{ fontSize:'0.85rem', color:'var(--text-secondary)' }}>👥 {course.students?.length || 0} students</div>
            {isCourseTeacher && !isLive && (
              <button onClick={startLiveClass} style={{ padding:'10px 20px', borderRadius:12, border:'none', background:'linear-gradient(135deg,#ef4444,#dc2626)', color:'white', fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', gap:6, fontSize:'0.85rem', marginLeft:'auto' }}>📹 Start Live Class</button>
            )}
            {isCourseTeacher && isLive && (
              <button onClick={stopLiveClass} style={{ padding:'10px 20px', borderRadius:12, border:'1px solid #ef4444', background:'rgba(239,68,68,0.1)', color:'#ef4444', fontWeight:700, cursor:'pointer', fontSize:'0.85rem', marginLeft:'auto' }}>⏹ End Live Class</button>
            )}
            {user?.role === 'student' && isLive && (
              <button onClick={joinLiveClass} style={{ padding:'10px 20px', borderRadius:12, border:'none', background:'linear-gradient(135deg,#10b981,#059669)', color:'white', fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', gap:6, fontSize:'0.85rem', marginLeft:'auto' }}>🔴 Join Live Class</button>
            )}
          </div>
          {liveError && <p style={{ color:'#ef4444', fontSize:'0.82rem', marginTop:8 }}>⚠️ {liveError}</p>}
        </div>
      </div>

      {/* Tab Navigation */}
      <div style={{ display:'flex', gap:6, marginBottom:24, overflowX:'auto' }}>
        {(['overview','live','materials','students'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} style={{ padding:'9px 20px', borderRadius:10, border:`1px solid ${tab === t ? accent : 'var(--border-light)'}`, background: tab === t ? `${accent}18` : 'transparent', color: tab === t ? accent : 'var(--text-secondary)', fontWeight:600, fontSize:'0.85rem', cursor:'pointer', textTransform:'capitalize', transition:'all 0.2s', whiteSpace:'nowrap' }}>
            {t === 'overview' ? '📋 Overview' : t === 'live' ? '📹 Live Class' : t === 'materials' ? '📚 Materials' : '👥 Students'}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {tab === 'overview' && (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(300px,1fr))', gap:20 }}>
          <div className="card">
            <h3 style={{ fontWeight:700, marginBottom:16, display:'flex', alignItems:'center', gap:8 }}>📊 Course Stats</h3>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
              {[
                { icon:'👥', label:'Students', value: course.students?.length || 0, color:'#6366f1' },
                { icon:'📅', label:'Semester', value: course.semester, color:'#06b6d4' },
                { icon:'📚', label:'Subject', value: course.subject, color:'#10b981' },
                { icon:'🏫', label:'Department', value: course.department || 'General', color:'#f59e0b' },
              ].map(s => (
                <div key={s.label} style={{ padding:14, borderRadius:12, background:`${s.color}08`, border:`1px solid ${s.color}20` }}>
                  <div style={{ fontSize:'1.2rem', marginBottom:4 }}>{s.icon}</div>
                  <div style={{ fontSize:'1.1rem', fontWeight:700, color:s.color }}>{s.value}</div>
                  <div style={{ fontSize:'0.75rem', color:'var(--text-secondary)' }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <h3 style={{ fontWeight:700, marginBottom:16, display:'flex', alignItems:'center', gap:8 }}>📝 About this Course</h3>
            <p style={{ color:'var(--text-secondary)', fontSize:'0.88rem', lineHeight:1.7 }}>{course.description || 'No description provided for this course.'}</p>
            <div style={{ marginTop:20, display:'flex', gap:10, flexWrap:'wrap' }}>
              <Link href="/assignments" style={{ padding:'8px 16px', borderRadius:10, background:`${accent}15`, color:accent, textDecoration:'none', fontSize:'0.82rem', fontWeight:600, border:`1px solid ${accent}25` }}>📝 View Assignments</Link>
              <Link href="/attendance" style={{ padding:'8px 16px', borderRadius:10, background:'rgba(16,185,129,0.1)', color:'#10b981', textDecoration:'none', fontSize:'0.82rem', fontWeight:600, border:'1px solid rgba(16,185,129,0.2)' }}>📅 Attendance</Link>
            </div>
          </div>
        </div>
      )}

      {/* Live Class Tab */}
      {tab === 'live' && (
        <div>
          {isLive || stream ? (
            <div style={{ display:'grid', gridTemplateColumns: '1fr', gap:20 }}>
              <div style={{ background:'#000', borderRadius:20, overflow:'hidden', aspectRatio:'16/9', position:'relative', border:'1px solid #333' }}>
                {stream ? (
                  <video ref={localVideoRef} autoPlay muted playsInline style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                ) : (
                  <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', height:'100%', gap:16, padding:40 }}>
                    <div style={{ width:80, height:80, borderRadius:'50%', background:'linear-gradient(135deg,#ef4444,#dc2626)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'2rem', animation:'pulse-dot 2s infinite' }}>📹</div>
                    <div style={{ textAlign:'center' }}>
                      <h3 style={{ color:'white', fontWeight:700, marginBottom:4 }}>Live Class in Progress</h3>
                      <p style={{ color:'#94a3b8', fontSize:'0.88rem' }}>The teacher is streaming live. Audio and video will appear here.</p>
                    </div>
                  </div>
                )}
                <div style={{ position:'absolute', top:16, left:16, display:'flex', gap:8, alignItems:'center' }}>
                  <span style={{ background:'#ef4444', color:'white', padding:'4px 12px', borderRadius:20, fontSize:'0.72rem', fontWeight:700, display:'flex', alignItems:'center', gap:4 }}><span style={{ width:6, height:6, borderRadius:'50%', background:'white', animation:'pulse-dot 1s infinite' }} />LIVE</span>
                  <span style={{ background:'rgba(0,0,0,0.6)', color:'white', padding:'4px 12px', borderRadius:20, fontSize:'0.72rem', fontWeight:600 }}>👁 {viewers} watching</span>
                </div>
              </div>
              <div style={{ display:'flex', gap:10, justifyContent:'center', flexWrap:'wrap' }}>
                {isCourseTeacher && <button onClick={stopLiveClass} style={{ padding:'10px 24px', borderRadius:10, border:'none', background:'#ef4444', color:'white', fontWeight:700, cursor:'pointer' }}>⏹ End Class</button>}
              </div>
            </div>
          ) : (
            <div className="card" style={{ textAlign:'center', padding:'60px 40px' }}>
              <div style={{ fontSize:'4rem', marginBottom:16 }}>📹</div>
              <h3 style={{ fontWeight:700, marginBottom:8 }}>No Live Class Right Now</h3>
              <p style={{ color:'var(--text-secondary)', fontSize:'0.88rem', marginBottom:20 }}>
                {isCourseTeacher ? 'Start a live class to stream from your camera and microphone.' : 'Check back when the teacher starts a live session.'}
              </p>
              {isCourseTeacher && <button onClick={startLiveClass} style={{ padding:'12px 28px', borderRadius:12, border:'none', background:'linear-gradient(135deg,#ef4444,#dc2626)', color:'white', fontWeight:700, cursor:'pointer', fontSize:'0.9rem' }}>📹 Start Live Class</button>}
            </div>
          )}
        </div>
      )}

      {/* Materials Tab */}
      {tab === 'materials' && (
        <div className="card" style={{ padding:28 }}>
          <h3 style={{ fontWeight:700, marginBottom:20 }}>📚 Course Materials</h3>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(240px,1fr))', gap:16 }}>
            {['Lecture Notes', 'Reference Book PDF', 'Practice Problems', 'Previous Year Papers'].map((m, i) => (
              <div key={m} style={{ padding:20, borderRadius:14, border:'1px solid var(--border-light)', background:'var(--bg-light)', display:'flex', alignItems:'center', gap:12, cursor:'pointer', transition:'all 0.2s' }}>
                <div style={{ width:44, height:44, borderRadius:12, background:`${colors[i % colors.length]}15`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.2rem' }}>{['📄','📖','✏️','📋'][i]}</div>
                <div>
                  <div style={{ fontWeight:600, fontSize:'0.88rem' }}>{m}</div>
                  <div style={{ fontSize:'0.75rem', color:'var(--text-secondary)' }}>PDF · 2.{i+1} MB</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Students Tab */}
      {tab === 'students' && (
        <div className="card" style={{ padding:28 }}>
          <h3 style={{ fontWeight:700, marginBottom:20 }}>👥 Enrolled Students ({course.students?.length || 0})</h3>
          {course.students && course.students.length > 0 ? (
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {course.students.map((s, i) => (
                <div key={s._id} style={{ display:'flex', alignItems:'center', gap:12, padding:'10px 14px', borderRadius:10, background: i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'transparent' }}>
                  <div style={{ width:36, height:36, borderRadius:'50%', background:`linear-gradient(135deg,${colors[i%colors.length]},${colors[(i+1)%colors.length]})`, display:'flex', alignItems:'center', justifyContent:'center', color:'white', fontWeight:700, fontSize:'0.8rem' }}>{s.name[0]}</div>
                  <div style={{ fontWeight:600, fontSize:'0.88rem' }}>{s.name}</div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color:'var(--text-secondary)', textAlign:'center', padding:30 }}>No students enrolled yet.</p>
          )}
        </div>
      )}
    </div>
  );
}
