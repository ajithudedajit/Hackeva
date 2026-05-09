'use client';
import { useEffect, useRef, useState } from 'react';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';

interface Message { role: 'user' | 'assistant'; content: string; timestamp?: string; }

const QUICK_PROMPTS = [
  { label: '📖 Summarize lecture', prompt: 'Please summarize this lecture topic for me: ' },
  { label: '❓ Explain concept', prompt: 'Can you explain this concept in simple terms: ' },
  { label: '📝 Practice questions', prompt: 'Give me 5 practice questions on: ' },
  { label: '🔍 Doubt solving', prompt: 'I have a doubt about: ' },
  { label: '📚 Study plan', prompt: 'Create a 1-week study plan for: ' },
  { label: '🌐 Hindi explanation', prompt: 'मुझे इस विषय को हिंदी में समझाएं: ' },
];

export default function AIAssistantPage() {
  const { user } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: `Namaste ${user?.name?.split(' ')[0] || 'there'}! 🎓 I'm **GraamShiksha AI**, your personal learning assistant.\n\nI can help you with:\n• 📖 Summarizing lecture notes\n• ❓ Solving doubts\n• 📝 Practice questions & quizzes\n• 🌐 Explanations in Hindi or Kannada\n• 📚 Study plans & exam prep\n\nWhat would you like to learn today?` }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [summarizeText, setSummarizeText] = useState('');
  const [showSummarize, setShowSummarize] = useState(false);
  const [summaryResult, setSummaryResult] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (content: string) => {
    if (!content.trim() || loading) return;
    const userMsg: Message = { role: 'user', content: content.trim(), timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    try {
      const { data } = await api.post('/ai/chat', { message: content.trim() });
      setMessages(prev => [...prev, { role: 'assistant', content: data.reply || data.message || 'I apologize, I could not process that request.', timestamp: new Date().toISOString() }]);
    } catch (error: any) {
      const errMsg = error.response?.data?.message || error.message || 'I\'m having trouble connecting right now. Please check your internet connection and try again.';
      setMessages(prev => [...prev, { role: 'assistant', content: `⚠️ Error: ${errMsg}`, timestamp: new Date().toISOString() }]);
    }
    setLoading(false);
  };

  const handleSummarize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!summarizeText.trim()) return;
    setSummaryLoading(true);
    setSummaryResult('');
    try {
      const { data } = await api.post('/ai/summarize', { text: summarizeText });
      setSummaryResult(data.summary || data.result || '');
    } catch {
      setSummaryResult('Failed to summarize. Please try again.');
    }
    setSummaryLoading(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const renderContent = (content: string) => {
    // Simple markdown-like rendering
    return content
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br/>');
  };

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'calc(100vh - 120px)', minHeight:'500px' }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'20px', flexWrap:'wrap', gap:'12px' }}>
        <div style={{ display:'flex', alignItems:'center', gap:'14px' }}>
          <div style={{ width:'48px', height:'48px', borderRadius:'14px', background:'linear-gradient(135deg,#4f46e5,#06b6d4)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.5rem', boxShadow:'0 4px 15px rgba(79,70,229,0.4)' }}>
            🤖
          </div>
          <div>
            <h1 style={{ fontSize:'1.4rem', fontWeight:800, color:'var(--text-primary)', margin:0 }}>AI Study Assistant</h1>
            <p style={{ color:'#10b981', fontSize:'0.8rem', margin:'2px 0 0', fontWeight:600 }}>● Online · Powered by GraamShiksha AI</p>
          </div>
        </div>
        <button onClick={() => setShowSummarize(!showSummarize)}
          style={{ padding:'10px 18px', borderRadius:'10px', border:'none', background: showSummarize ? 'rgba(6,182,212,0.2)' : 'rgba(79,70,229,0.2)', color: showSummarize ? '#06b6d4' : '#818cf8', fontWeight:600, cursor:'pointer', fontSize:'0.875rem' }}>
          📝 {showSummarize ? 'Back to Chat' : 'Summarizer'}
        </button>
      </div>

      {showSummarize ? (
        /* Summarizer Panel */
        <div style={{ flex:1, display:'flex', flexDirection:'column', gap:'16px' }}>
          <div className="card" style={{ padding:'24px' }}>
            <h3 style={{ color:'var(--text-primary)', fontWeight:700, margin:'0 0 16px', display:'flex', alignItems:'center', gap:'10px' }}>
              📄 Lecture Summarizer
            </h3>
            <p style={{ color:'var(--text-secondary)', fontSize:'0.875rem', marginBottom:'16px' }}>
              Paste any lecture notes, textbook content, or long-form text. Our AI will create a concise summary.
            </p>
            <form onSubmit={handleSummarize} style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
              <textarea
                id="summarize-input"
                value={summarizeText}
                onChange={e => setSummarizeText(e.target.value)}
                rows={8}
                placeholder="Paste your lecture notes or text here..."
                style={{ width:'100%', padding:'14px', borderRadius:'10px', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.15)', color:'var(--text-primary)', fontSize:'0.9rem', outline:'none', resize:'vertical', boxSizing:'border-box', lineHeight:'1.6' }}
              />
              <div style={{ display:'flex', gap:'10px' }}>
                <button type="button" onClick={() => { setSummarizeText(''); setSummaryResult(''); }}
                  style={{ padding:'10px 16px', borderRadius:'8px', border:'1px solid rgba(255,255,255,0.2)', background:'transparent', color:'var(--text-secondary)', fontWeight:600, cursor:'pointer' }}>
                  🗑️ Clear
                </button>
                <button id="summarize-btn" type="submit" disabled={summaryLoading || !summarizeText.trim()}
                  style={{ flex:1, padding:'10px', borderRadius:'8px', border:'none', background: summaryLoading || !summarizeText.trim() ? 'rgba(79,70,229,0.4)' : 'linear-gradient(135deg,#4f46e5,#06b6d4)', color:'white', fontWeight:700, cursor: summaryLoading || !summarizeText.trim() ? 'not-allowed' : 'pointer' }}>
                  {summaryLoading ? '⏳ Summarizing...' : '✨ Summarize'}
                </button>
              </div>
            </form>
          </div>

          {summaryResult && (
            <div className="card" style={{ padding:'24px', border:'1px solid rgba(6,182,212,0.3)' }}>
              <h4 style={{ color:'#06b6d4', fontWeight:700, margin:'0 0 12px', display:'flex', alignItems:'center', gap:'8px' }}>
                ✨ Summary
              </h4>
              <div style={{ color:'var(--text-primary)', lineHeight:'1.8', fontSize:'0.9rem', whiteSpace:'pre-wrap' }}>
                {summaryResult}
              </div>
              <button onClick={() => { navigator.clipboard?.writeText(summaryResult); }}
                style={{ marginTop:'16px', padding:'8px 16px', borderRadius:'8px', border:'1px solid rgba(6,182,212,0.4)', background:'rgba(6,182,212,0.1)', color:'#06b6d4', fontWeight:600, cursor:'pointer', fontSize:'0.8rem' }}>
                📋 Copy Summary
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Chat Panel */
        <div style={{ flex:1, display:'flex', flexDirection:'column', background:'var(--bg-card)', borderRadius:'16px', overflow:'hidden', border:'1px solid var(--border-light)' }}>
          {/* Quick prompts */}
          <div style={{ padding:'12px 16px', borderBottom:'1px solid var(--border-light)', display:'flex', gap:'8px', overflowX:'auto', flexShrink:0 }}>
            {QUICK_PROMPTS.map(p => (
              <button key={p.label} onClick={() => setInput(p.prompt)}
                style={{ padding:'5px 12px', borderRadius:'20px', border:'1px solid rgba(255,255,255,0.12)', background:'rgba(255,255,255,0.04)', color:'var(--text-secondary)', cursor:'pointer', whiteSpace:'nowrap', fontSize:'0.78rem', fontWeight:500, transition:'all 0.2s', flexShrink:0 }}
                onMouseEnter={e => { (e.target as HTMLElement).style.borderColor = '#4f46e5'; (e.target as HTMLElement).style.color = '#818cf8'; }}
                onMouseLeave={e => { (e.target as HTMLElement).style.borderColor = 'rgba(255,255,255,0.12)'; (e.target as HTMLElement).style.color = 'var(--text-secondary)'; }}>
                {p.label}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div style={{ flex:1, overflowY:'auto', padding:'20px', display:'flex', flexDirection:'column', gap:'16px' }}>
            {messages.map((msg, i) => (
              <div key={i} style={{ display:'flex', gap:'12px', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
                {msg.role === 'assistant' && (
                  <div style={{ width:'34px', height:'34px', borderRadius:'10px', background:'linear-gradient(135deg,#4f46e5,#06b6d4)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1rem', flexShrink:0, alignSelf:'flex-start' }}>🤖</div>
                )}
                <div style={{ maxWidth:'72%' }}>
                  <div style={{
                    padding:'12px 16px',
                    borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                    background: msg.role === 'user' ? 'linear-gradient(135deg,#4f46e5,#6366f1)' : 'rgba(255,255,255,0.06)',
                    color: msg.role === 'user' ? 'white' : 'var(--text-primary)',
                    fontSize:'0.875rem', lineHeight:'1.7',
                    border: msg.role === 'assistant' ? '1px solid rgba(255,255,255,0.08)' : 'none',
                  }}
                  dangerouslySetInnerHTML={{ __html: renderContent(msg.content) }} />
                  {msg.timestamp && (
                    <div style={{ fontSize:'0.7rem', color:'var(--text-secondary)', marginTop:'4px', textAlign: msg.role === 'user' ? 'right' : 'left' }}>
                      {new Date(msg.timestamp).toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit' })}
                    </div>
                  )}
                </div>
                {msg.role === 'user' && (
                  <div style={{ width:'34px', height:'34px', borderRadius:'10px', background:'linear-gradient(135deg,#f59e0b,#ef4444)', display:'flex', alignItems:'center', justifyContent:'center', color:'white', fontWeight:700, fontSize:'0.875rem', flexShrink:0, alignSelf:'flex-start' }}>
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div style={{ display:'flex', gap:'12px', alignItems:'flex-start' }}>
                <div style={{ width:'34px', height:'34px', borderRadius:'10px', background:'linear-gradient(135deg,#4f46e5,#06b6d4)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1rem' }}>🤖</div>
                <div style={{ padding:'12px 16px', borderRadius:'16px 16px 16px 4px', background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.08)' }}>
                  <div style={{ display:'flex', gap:'5px', alignItems:'center' }}>
                    {[0,1,2].map(i => (
                      <div key={i} style={{ width:'7px', height:'7px', borderRadius:'50%', background:'#4f46e5', animation:`bounce 1.2s ease-in-out ${i * 0.2}s infinite` }} />
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div style={{ padding:'14px 16px', borderTop:'1px solid var(--border-light)', display:'flex', gap:'10px', alignItems:'flex-end', background:'var(--bg-secondary)' }}>
            <textarea
              ref={textareaRef}
              id="ai-chat-input"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              placeholder="Ask anything... (Enter to send, Shift+Enter for new line)"
              disabled={loading}
              style={{ flex:1, padding:'10px 16px', borderRadius:'12px', border:'1px solid rgba(255,255,255,0.15)', background:'rgba(255,255,255,0.07)', color:'var(--text-primary)', fontSize:'0.9rem', outline:'none', resize:'none', minHeight:'42px', maxHeight:'120px', lineHeight:'1.5', overflowY:'auto' }}
            />
            <button id="ai-send-btn" onClick={() => sendMessage(input)} disabled={loading || !input.trim()}
              style={{ padding:'10px 18px', borderRadius:'12px', border:'none', background: loading || !input.trim() ? 'rgba(79,70,229,0.3)' : 'linear-gradient(135deg,#4f46e5,#6366f1)', color:'white', fontWeight:700, cursor: loading || !input.trim() ? 'not-allowed' : 'pointer', whiteSpace:'nowrap', flexShrink:0, boxShadow: !loading && input.trim() ? '0 4px 15px rgba(79,70,229,0.4)' : 'none' }}>
              {loading ? '⏳' : '➤ Send'}
            </button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes bounce {
          0%, 60%, 100% { transform: translateY(0); }
          30% { transform: translateY(-6px); }
        }
      `}</style>
    </div>
  );
}
