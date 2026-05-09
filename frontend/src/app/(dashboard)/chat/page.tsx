'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { io, Socket } from 'socket.io-client';

interface Message { _id?: string; sender: { _id?: string; name: string; avatar?: string; role?: string } | string; content: string; createdAt: string; type?: string; chatRoom?: string; }
interface Room { _id: string; name: string; type: 'direct' | 'group' | 'course'; participants: any[]; lastMessage?: Message; course?: { title: string }; }

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

export default function ChatPage() {
  const { user } = useAuthStore();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [activeRoom, setActiveRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [msgLoading, setMsgLoading] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ name:'', type:'group' });
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const activeRoomRef = useRef<Room | null>(null);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Keep ref in sync with state so socket callbacks see latest value
  useEffect(() => {
    activeRoomRef.current = activeRoom;
  }, [activeRoom]);

  // Fetch messages for a room (used by both openRoom and polling)
  const fetchMessages = useCallback(async (roomId: string) => {
    try {
      const { data } = await api.get(`/chat/rooms/${roomId}/messages`);
      return data.messages || [];
    } catch {
      return [];
    }
  }, []);

  // Connect socket on mount
  useEffect(() => {
    fetchRooms();
    const token = localStorage.getItem('token');
    const s = io(SOCKET_URL, { auth: { token }, transports: ['websocket', 'polling'] });
    setSocket(s);

    // Notify server we're online
    if (user?.id) {
      s.on('connect', () => {
        s.emit('user_online', user.id);
      });
    }

    // Listen for new messages from socket
    s.on('message', (msg: Message) => {
      const currentRoom = activeRoomRef.current;
      if (!currentRoom) return;
      // Only add if the message is for the active room
      const msgRoom = msg.chatRoom || '';
      if (msgRoom && msgRoom !== currentRoom._id) return;

      setMessages(prev => {
        // Deduplicate: check if message already exists by _id
        if (msg._id && prev.some(m => m._id === msg._id)) return prev;
        // Also remove optimistic messages from same sender with same content
        const senderId = typeof msg.sender === 'string' ? msg.sender : msg.sender?._id;
        const filtered = prev.filter(m => {
          if (m._id) return true; // keep DB messages
          const mSenderId = typeof m.sender === 'string' ? m.sender : m.sender?._id;
          return !(mSenderId === senderId && m.content === msg.content);
        });
        return [...filtered, msg];
      });
    });

    s.on('online_users', (users: string[]) => setOnlineUsers(users));

    return () => { s.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-scroll when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Auto-refresh polling: poll every 3 seconds when a room is active
  useEffect(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }

    if (activeRoom) {
      pollIntervalRef.current = setInterval(async () => {
        const freshMessages = await fetchMessages(activeRoom._id);
        if (freshMessages.length > 0) {
          setMessages(freshMessages);
        }
      }, 3000); // poll every 3 seconds
    }

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, [activeRoom, fetchMessages]);

  const fetchRooms = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/chat/rooms');
      setRooms(data.rooms || []);
    } catch { setRooms([]); }
    setLoading(false);
  };

  const openRoom = async (room: Room) => {
    setActiveRoom(room);
    setMsgLoading(true);
    if (socket) {
      socket.emit('join_room', room._id);
    }
    const msgs = await fetchMessages(room._id);
    setMessages(msgs);
    setMsgLoading(false);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !activeRoom) return;
    const content = input.trim();
    setInput('');

    // Try socket first
    if (socket?.connected) {
      socket.emit('send_message', { roomId: activeRoom._id, content, senderId: user?.id });
    } else {
      // Fallback to REST API
      try {
        await api.post(`/chat/rooms/${activeRoom._id}/messages`, { content });
      } catch (err) {
        console.error('Failed to send message:', err);
      }
    }

    // Optimistic update - will be replaced when real message arrives
    setMessages(prev => [...prev, {
      sender: { _id: user?.id, name: user?.name || '' },
      content, createdAt: new Date().toISOString(),
    }]);
  };

  const createRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/chat/rooms', createForm);
      setRooms(prev => [data.room || data, ...prev]);
      setShowCreate(false);
      setCreateForm({ name:'', type:'group' });
      openRoom(data.room || data);
    } catch {}
  };

  const getSenderId = (msg: Message): string => {
    if (typeof msg.sender === 'string') return msg.sender;
    return msg.sender?._id || '';
  };
  const getSenderName = (msg: Message): string => {
    if (typeof msg.sender === 'string') return 'User';
    return msg.sender?.name || 'User';
  };

  const isMe = (msg: Message) => getSenderId(msg) === user?.id;

  return (
    <div style={{ display:'flex', gap:'0', height:'calc(100vh - 120px)', minHeight:'500px', background:'var(--bg-card)', borderRadius:'16px', overflow:'hidden', border:'1px solid var(--border-light)' }}>

      {/* Sidebar - rooms */}
      <div style={{ width:'280px', flexShrink:0, borderRight:'1px solid var(--border-light)', display:'flex', flexDirection:'column', background:'var(--bg-secondary)' }}>
        <div style={{ padding:'16px', borderBottom:'1px solid var(--border-light)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <h2 style={{ color:'var(--text-primary)', fontWeight:700, margin:0, fontSize:'1rem' }}>💬 Chats</h2>
          <button id="new-chat-btn" onClick={() => setShowCreate(true)}
            style={{ padding:'6px 12px', borderRadius:'8px', border:'none', background:'rgba(79,70,229,0.2)', color:'#818cf8', fontWeight:600, cursor:'pointer', fontSize:'0.8rem' }}>
            + New
          </button>
        </div>
        <div style={{ flex:1, overflowY:'auto' }}>
          {loading ? (
            <div style={{ padding:'20px', textAlign:'center', color:'var(--text-secondary)', fontSize:'0.85rem' }}>Loading rooms...</div>
          ) : rooms.length === 0 ? (
            <div style={{ padding:'24px', textAlign:'center', color:'var(--text-secondary)' }}>
              <div style={{ fontSize:'2rem', marginBottom:'8px' }}>💬</div>
              <p style={{ fontSize:'0.85rem' }}>No chat rooms yet</p>
            </div>
          ) : rooms.map(room => (
            <div key={room._id} onClick={() => openRoom(room)}
              style={{ padding:'14px 16px', cursor:'pointer', background: activeRoom?._id === room._id ? 'rgba(79,70,229,0.15)' : 'transparent', borderLeft: activeRoom?._id === room._id ? '3px solid #4f46e5' : '3px solid transparent', transition:'all 0.15s' }}>
              <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
                <div style={{ width:'36px', height:'36px', borderRadius:'50%', background:'linear-gradient(135deg,#4f46e5,#06b6d4)', display:'flex', alignItems:'center', justifyContent:'center', color:'white', fontWeight:700, fontSize:'0.9rem', flexShrink:0 }}>
                  {room.type === 'group' ? '👥' : room.type === 'course' ? '📚' : room.name?.charAt(0)?.toUpperCase() || '?'}
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ color:'var(--text-primary)', fontWeight:600, fontSize:'0.875rem', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{room.name}</div>
                  <div style={{ color:'var(--text-secondary)', fontSize:'0.75rem', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                    {room.type === 'course' ? `📚 ${room.course?.title}` : `${room.participants?.length || 0} members`}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main chat */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', minWidth:0 }}>
        {!activeRoom ? (
          <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', color:'var(--text-secondary)' }}>
            <div style={{ fontSize:'4rem', marginBottom:'16px' }}>💬</div>
            <h3 style={{ color:'var(--text-primary)', fontWeight:700, margin:'0 0 8px' }}>Select a chat</h3>
            <p style={{ fontSize:'0.875rem' }}>Choose a room from the sidebar to start chatting</p>
          </div>
        ) : (
          <>
            {/* Chat header */}
            <div style={{ padding:'14px 20px', borderBottom:'1px solid var(--border-light)', display:'flex', alignItems:'center', gap:'12px', background:'var(--bg-secondary)' }}>
              <div style={{ width:'36px', height:'36px', borderRadius:'50%', background:'linear-gradient(135deg,#4f46e5,#06b6d4)', display:'flex', alignItems:'center', justifyContent:'center', color:'white', fontWeight:700 }}>
                {activeRoom.type === 'group' ? '👥' : activeRoom.name?.charAt(0)?.toUpperCase()}
              </div>
              <div>
                <div style={{ color:'var(--text-primary)', fontWeight:700, fontSize:'0.95rem' }}>{activeRoom.name}</div>
                <div style={{ color:'var(--text-secondary)', fontSize:'0.75rem' }}>{activeRoom.participants?.length || 0} members · {activeRoom.type}</div>
              </div>
              <div style={{ marginLeft:'auto', display:'flex', alignItems:'center', gap:'6px' }}>
                <div style={{ width:'8px', height:'8px', borderRadius:'50%', background:'#22c55e', animation:'pulse 2s infinite' }}></div>
                <span style={{ color:'var(--text-secondary)', fontSize:'0.72rem' }}>Live</span>
              </div>
            </div>

            {/* Messages */}
            <div style={{ flex:1, overflowY:'auto', padding:'20px', display:'flex', flexDirection:'column', gap:'12px' }}>
              {msgLoading ? (
                <div style={{ textAlign:'center', color:'var(--text-secondary)', padding:'20px' }}>Loading messages...</div>
              ) : messages.length === 0 ? (
                <div style={{ textAlign:'center', color:'var(--text-secondary)', padding:'40px' }}>
                  <div style={{ fontSize:'2rem', marginBottom:'8px' }}>👋</div>
                  <p>No messages yet. Say hello!</p>
                </div>
              ) : messages.map((msg, i) => {
                const me = isMe(msg);
                return (
                  <div key={msg._id || `msg-${i}`} style={{ display:'flex', justifyContent: me ? 'flex-end' : 'flex-start' }}>
                    {!me && (
                      <div style={{ width:'28px', height:'28px', borderRadius:'50%', background:'linear-gradient(135deg,#6366f1,#8b5cf6)', display:'flex', alignItems:'center', justifyContent:'center', color:'white', fontSize:'0.75rem', fontWeight:700, flexShrink:0, marginRight:'8px', alignSelf:'flex-end' }}>
                        {getSenderName(msg).charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div style={{ maxWidth:'65%' }}>
                      {!me && <div style={{ color:'var(--text-secondary)', fontSize:'0.72rem', marginBottom:'3px', marginLeft:'4px' }}>{getSenderName(msg)}</div>}
                      <div style={{
                        padding:'10px 14px', borderRadius: me ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                        background: me ? 'linear-gradient(135deg,#4f46e5,#6366f1)' : 'var(--bg-secondary,rgba(255,255,255,0.05))',
                        color: me ? 'white' : 'var(--text-primary)',
                        fontSize:'0.875rem', lineHeight:'1.5', wordBreak:'break-word',
                        boxShadow:'0 2px 8px rgba(0,0,0,0.2)',
                        opacity: msg._id ? 1 : 0.6,
                      }}>
                        {msg.content}
                      </div>
                      <div style={{ fontSize:'0.7rem', color:'var(--text-secondary)', marginTop:'3px', textAlign: me ? 'right' : 'left' }}>
                        {new Date(msg.createdAt).toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit' })}
                        {!msg._id && ' · sending...'}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={sendMessage} style={{ padding:'14px 20px', borderTop:'1px solid var(--border-light)', display:'flex', gap:'10px', background:'var(--bg-secondary)' }}>
              <input ref={inputRef} id="chat-input" value={input} onChange={e => setInput(e.target.value)}
                placeholder="Type a message..." autoComplete="off"
                style={{ flex:1, padding:'10px 16px', borderRadius:'24px', border:'1px solid rgba(255,255,255,0.15)', background:'rgba(255,255,255,0.07)', color:'var(--text-primary)', fontSize:'0.9rem', outline:'none' }} />
              <button id="chat-send-btn" type="submit" disabled={!input.trim()}
                style={{ padding:'10px 18px', borderRadius:'24px', border:'none', background: input.trim() ? 'linear-gradient(135deg,#4f46e5,#6366f1)' : 'rgba(79,70,229,0.3)', color:'white', fontWeight:600, cursor: input.trim() ? 'pointer' : 'not-allowed', transition:'all 0.2s' }}>
                ➤
              </button>
            </form>
          </>
        )}
      </div>

      {/* Create Room Modal */}
      {showCreate && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.7)', backdropFilter:'blur(4px)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:'20px' }}
          onClick={e => e.target === e.currentTarget && setShowCreate(false)}>
          <div style={{ background:'#1e293b', borderRadius:'20px', padding:'28px', border:'1px solid rgba(255,255,255,0.1)', width:'100%', maxWidth:'380px' }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'20px' }}>
              <h2 style={{ color:'white', fontWeight:700, margin:0 }}>New Chat Room</h2>
              <button onClick={() => setShowCreate(false)} style={{ background:'none', border:'none', color:'#94a3b8', cursor:'pointer', fontSize:'1.2rem' }}>✕</button>
            </div>
            <form onSubmit={createRoom} style={{ display:'flex', flexDirection:'column', gap:'14px' }}>
              <div>
                <label style={{ color:'#94a3b8', fontSize:'0.78rem', fontWeight:600, display:'block', marginBottom:'6px' }}>ROOM NAME</label>
                <input value={createForm.name} onChange={e => setCreateForm(p => ({ ...p, name: e.target.value }))} required placeholder="e.g. Mathematics Study Group"
                  style={{ width:'100%', padding:'10px 14px', borderRadius:'8px', background:'rgba(255,255,255,0.07)', border:'1px solid rgba(255,255,255,0.15)', color:'white', outline:'none', boxSizing:'border-box' }} />
              </div>
              <div>
                <label style={{ color:'#94a3b8', fontSize:'0.78rem', fontWeight:600, display:'block', marginBottom:'6px' }}>TYPE</label>
                <div style={{ display:'flex', gap:'8px' }}>
                  {['group','course'].map(t => (
                    <button key={t} type="button" onClick={() => setCreateForm(p => ({ ...p, type: t }))}
                      style={{ flex:1, padding:'10px', borderRadius:'8px', border:`2px solid ${createForm.type===t ? '#4f46e5' : 'rgba(255,255,255,0.15)'}`, background: createForm.type===t ? 'rgba(79,70,229,0.2)' : 'transparent', color:'white', fontWeight:600, cursor:'pointer', fontSize:'0.875rem' }}>
                      {t === 'group' ? '👥 Group' : '📚 Course'}
                    </button>
                  ))}
                </div>
              </div>
              <button type="submit"
                style={{ padding:'12px', borderRadius:'10px', border:'none', background:'linear-gradient(135deg,#4f46e5,#6366f1)', color:'white', fontWeight:700, cursor:'pointer', marginTop:'4px' }}>
                ✅ Create Room
              </button>
            </form>
          </div>
        </div>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
}
