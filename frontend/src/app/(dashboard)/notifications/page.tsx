'use client';
import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';

interface Notification {
  _id: string;
  title: string;
  message: string;
  // Backend model types: assignment | attendance | announcement | grade | message | reminder | system
  type: string;
  isRead: boolean;
  sender?: { name: string; avatar?: string };
  createdAt: string;
  link?: string;
  priority?: string;
}

// Map ALL backend notification types to display config
const typeConfig: Record<string, { icon: string; color: string; bg: string }> = {
  assignment: { icon: '📝', color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)' },
  attendance: { icon: '📅', color: '#f97316', bg: 'rgba(249,115,22,0.12)' },
  announcement: { icon: '📢', color: '#ef4444', bg: 'rgba(239,68,68,0.12)' },
  grade:        { icon: '🏆', color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
  message:      { icon: '💬', color: '#3b82f6', bg: 'rgba(59,130,246,0.12)' },
  reminder:     { icon: '⏰', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
  system:       { icon: 'ℹ️', color: '#6366f1', bg: 'rgba(99,102,241,0.12)' },
  // Legacy fallbacks from old frontend
  info:    { icon: 'ℹ️', color: '#3b82f6', bg: 'rgba(59,130,246,0.12)' },
  warning: { icon: '⚠️', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
  success: { icon: '✅', color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
};

const defaultCfg = { icon: '🔔', color: '#6366f1', bg: 'rgba(99,102,241,0.12)' };

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const fetchNotifications = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.notifications || []);
    } catch { setNotifications([]); }
    setLoading(false);
  }, []);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);

  // Auto-refresh every 8 seconds
  useEffect(() => {
    const interval = setInterval(fetchNotifications, 8000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const markAsRead = async (id: string) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
    } catch {}
  };

  const markAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch {}
  };

  const filtered = filter === 'unread' ? notifications.filter(n => !n.isRead) : notifications;
  const unreadCount = notifications.filter(n => !n.isRead).length;

  const timeAgo = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
            🔔 Notifications
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: '4px 0 0' }}>
            {unreadCount > 0
              ? `${unreadCount} unread notification${unreadCount > 1 ? 's' : ''} · Auto-refreshing`
              : 'All caught up! · Auto-refreshing every 8s'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button id="mark-all-read-btn" onClick={markAllRead}
            style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid rgba(79,70,229,0.4)', background: 'rgba(79,70,229,0.15)', color: '#818cf8', fontWeight: 600, cursor: 'pointer', fontSize: '0.85rem' }}>
            ✓ Mark all read
          </button>
        )}
      </div>

      {/* Filter tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
        {(['all', 'unread'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            style={{
              padding: '7px 18px', borderRadius: '20px',
              border: `1px solid ${filter === f ? '#4f46e5' : 'rgba(255,255,255,0.15)'}`,
              background: filter === f ? 'rgba(79,70,229,0.2)' : 'transparent',
              color: filter === f ? '#818cf8' : 'var(--text-secondary)',
              cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem', transition: 'all 0.2s',
            }}>
            {f === 'all' ? `📋 All (${notifications.length})` : `🔵 Unread (${unreadCount})`}
          </button>
        ))}
      </div>

      {/* Notification list */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-secondary)' }}>
          <div className="spinner" style={{ margin: '0 auto 16px', width: 36, height: 36, borderWidth: 4 }} />
          <p>Loading notifications...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px', background: 'var(--bg-card)', borderRadius: '16px', color: 'var(--text-secondary)' }}>
          <div style={{ fontSize: '3rem', marginBottom: '12px' }}>🔔</div>
          <p style={{ fontWeight: 600 }}>{filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}</p>
          <p style={{ fontSize: '0.85rem' }}>We&apos;ll notify you about important updates here.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {filtered.map(n => {
            const cfg = typeConfig[n.type] || defaultCfg;
            return (
              <div key={n._id}
                onClick={() => !n.isRead && markAsRead(n._id)}
                className="card"
                style={{
                  padding: '16px 20px', cursor: n.isRead ? 'default' : 'pointer',
                  borderLeft: `3px solid ${n.isRead ? 'transparent' : cfg.color}`,
                  opacity: n.isRead ? 0.75 : 1, transition: 'all 0.2s',
                }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
                  <div style={{
                    width: '40px', height: '40px', borderRadius: '10px',
                    background: cfg.bg, display: 'flex', alignItems: 'center',
                    justifyContent: 'center', fontSize: '1.2rem', flexShrink: 0,
                  }}>
                    {cfg.icon}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                      <h3 style={{ color: 'var(--text-primary)', fontWeight: 600, margin: 0, fontSize: '0.95rem' }}>
                        {n.title}
                      </h3>
                      {!n.isRead && (
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#4f46e5', flexShrink: 0, display: 'inline-block' }} />
                      )}
                      {n.priority === 'high' || n.priority === 'urgent' ? (
                        <span style={{ background: 'rgba(239,68,68,0.15)', color: '#ef4444', borderRadius: '10px', padding: '1px 7px', fontSize: '0.7rem', fontWeight: 700 }}>
                          {n.priority === 'urgent' ? '🚨 URGENT' : '❗ HIGH'}
                        </span>
                      ) : null}
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0 0 6px', lineHeight: '1.5' }}>
                      {n.message}
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '0.78rem', color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                      <span>🕐 {timeAgo(n.createdAt)}</span>
                      {n.sender && <span>👤 {n.sender.name}</span>}
                      <span style={{
                        background: `${cfg.color}18`, color: cfg.color,
                        padding: '2px 8px', borderRadius: '10px', fontWeight: 600, textTransform: 'capitalize',
                      }}>
                        {n.type}
                      </span>
                      {!n.isRead && (
                        <button onClick={e => { e.stopPropagation(); markAsRead(n._id); }}
                          style={{ marginLeft: 'auto', padding: '2px 8px', borderRadius: '6px', border: 'none', background: 'rgba(79,70,229,0.15)', color: '#818cf8', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}>
                          Mark read
                        </button>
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
