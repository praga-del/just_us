import { useState, useEffect, useRef, useCallback } from 'react';
import { db } from './lib/firebase';
import { verifyPassword, changePassword, mustChangePassword, initUser, USERS } from './lib/auth';
import {
  collection, addDoc, onSnapshot, query, orderBy,
  doc, setDoc, onSnapshot as onSnap, serverTimestamp, updateDoc, getDoc
} from 'firebase/firestore';
import YouTube from 'react-youtube';
import './index.css';

const STICKERS = ["STK-20210905-WA0000.webp","STK-20210914-WA0010.webp","STK-20210914-WA0016.webp","STK-20210923-WA0008.webp","STK-20210923-WA0010.webp","STK-20220503-WA0000.webp","STK-20220725-WA0000.webp","STK-20230919-WA0003.webp","STK-20230920-WA0002.webp","STK-20230921-WA0001.webp","STK-20230921-WA0002.webp","STK-20230921-WA0005.webp","STK-20230921-WA0015.webp","STK-20230923-WA0009.webp","STK-20230923-WA0016.webp","STK-20230924-WA0001.webp","STK-20230925-WA0001.webp","STK-20230928-WA0004.webp","STK-20231003-WA0006.webp","STK-20231003-WA0009.webp","STK-20231003-WA0010.webp","STK-20231006-WA0028.webp","STK-20231008-WA0042.webp","STK-20231009-WA0006.webp","STK-20231014-WA0010.webp","STK-20231015-WA0010.webp","STK-20231015-WA0016.webp","STK-20231015-WA0043.webp","STK-20231015-WA0047.webp","STK-20231015-WA0059.webp","STK-20231016-WA0021.webp","STK-20231017-WA0075.webp","STK-20231022-WA0002.webp","STK-20231024-WA0005.webp","STK-20231025-WA0005.webp","STK-20231110-WA0006.webp","STK-20231110-WA0007.webp","STK-20231116-WA0000.webp","STK-20231117-WA0000.webp","STK-20231118-WA0006.webp","STK-20231122-WA0001.webp","STK-20231128-WA0000.webp","STK-20231203-WA0020.webp","STK-20231205-WA0021.webp","STK-20231208-WA0011.webp","STK-20231209-WA0013.webp","STK-20231210-WA0006.webp","STK-20231210-WA0009.webp","STK-20231213-WA0010.webp"];

function extractYouTubeId(url) {
  const regex = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/;
  const match = url.match(regex);
  return match ? match[1] : null;
}

// ─── Login Screen ──────────────────────────────────────────────────────────────
function UserSelect({ onSelect }) {
  return (
    <div className="screen">
      <div className="login-card">
        <div className="logo">🤍</div>
        <p className="subtitle">just us</p>
        <div className="user-buttons">
          {USERS.map(u => (
            <button key={u} className="user-btn" onClick={() => onSelect(u)}>
              {u}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function PasswordInput({ username, onSuccess, onBack }) {
  const [pw, setPw] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const ok = await verifyPassword(username, pw);
      if (ok) {
        const mustChange = await mustChangePassword(username);
        onSuccess(mustChange);
      } else {
        setError('wrong password');
      }
    } catch {
      setError('something went wrong');
    }
    setLoading(false);
  };

  return (
    <div className="screen">
      <div className="login-card">
        <button className="back-btn" onClick={onBack}>←</button>
        <div className="avatar">{username[0].toUpperCase()}</div>
        <p className="username-label">{username}</p>
        <form onSubmit={handle}>
          <input
            className="pw-input"
            type="password"
            placeholder="password"
            value={pw}
            onChange={e => setPw(e.target.value)}
            autoFocus
          />
          {error && <p className="error">{error}</p>}
          <button className="submit-btn" type="submit" disabled={loading}>
            {loading ? '...' : '→'}
          </button>
        </form>
      </div>
    </div>
  );
}

function ChangePassword({ username, onDone }) {
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');

  const handle = async (e) => {
    e.preventDefault();
    if (pw !== confirm) { setError('passwords don\'t match'); return; }
    if (pw.length < 4) { setError('too short'); return; }
    await changePassword(username, pw);
    onDone();
  };

  return (
    <div className="screen">
      <div className="login-card">
        <p className="subtitle" style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>set your password</p>
        <p style={{ fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '1.5rem' }}>just once</p>
        <form onSubmit={handle}>
          <input className="pw-input" type="password" placeholder="new password" value={pw} onChange={e => setPw(e.target.value)} autoFocus />
          <input className="pw-input" style={{ marginTop: '0.75rem' }} type="password" placeholder="confirm" value={confirm} onChange={e => setConfirm(e.target.value)} />
          {error && <p className="error">{error}</p>}
          <button className="submit-btn" type="submit">save</button>
        </form>
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
function App({ username }) {
  const other = USERS.find(u => u !== username);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [showStickers, setShowStickers] = useState(false);
  const [typing, setTyping] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);
  const [videoId, setVideoId] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoExpanded, setVideoExpanded] = useState(false);
  const [videoState, setVideoState] = useState({ playing: false, time: 0 });
  const [showVideoInput, setShowVideoInput] = useState(false);
  const playerRef = useRef(null);
  const typingTimeout = useRef(null);
  const messagesEnd = useRef(null);
  const isSyncingRef = useRef(false);

  // Messages
  useEffect(() => {
    const q = query(collection(db, 'messages'), orderBy('createdAt'));
    return onSnapshot(q, snap => {
      const msgs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setMessages(msgs);
      // Mark messages as read
      msgs.filter(m => m.sender !== username && !m.readBy?.includes(username)).forEach(m => {
        updateDoc(doc(db, 'messages', m.id), { readBy: [...(m.readBy || []), username] }).catch(() => {});
      });
    });
  }, [username]);

  // Scroll to bottom
  useEffect(() => {
    messagesEnd.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, otherTyping]);

  // Typing indicators
  useEffect(() => {
    const ref = doc(db, 'typing', username);
    setDoc(ref, { typing: false, ts: serverTimestamp() }).catch(() => {});
    return onSnap(doc(db, 'typing', other), snap => {
      if (snap.exists()) setOtherTyping(snap.data().typing === true);
    });
  }, [username, other]);

  const handleTyping = (e) => {
    setInput(e.target.value);
    if (!typing) {
      setTyping(true);
      setDoc(doc(db, 'typing', username), { typing: true, ts: serverTimestamp() }).catch(() => {});
    }
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      setTyping(false);
      setDoc(doc(db, 'typing', username), { typing: false, ts: serverTimestamp() }).catch(() => {});
    }, 1500);
  };

  const sendMessage = async (content, type = 'text') => {
    if (!content.trim() && type === 'text') return;
    await addDoc(collection(db, 'messages'), {
      sender: username, content, type,
      createdAt: serverTimestamp(), readBy: [username]
    });
    setInput('');
    setShowStickers(false);
    setTyping(false);
    setDoc(doc(db, 'typing', username), { typing: false }).catch(() => {});
  };

  // YouTube sync
  useEffect(() => {
    return onSnap(doc(db, 'youtube', 'session'), snap => {
      if (!snap.exists()) return;
      const data = snap.data();
      if (data.updatedBy === username) return;
      if (data.videoId && data.videoId !== videoId) setVideoId(data.videoId);
      if (!playerRef.current) return;
      isSyncingRef.current = true;
      const player = playerRef.current;
      try {
        if (data.playing) {
          player.seekTo(data.time + ((Date.now() - data.updatedAt) / 1000), true);
          player.playVideo();
        } else {
          player.seekTo(data.time, true);
          player.pauseVideo();
        }
      } catch {}
      setTimeout(() => { isSyncingRef.current = false; }, 500);
    });
  }, [username, videoId]);

  const syncVideo = useCallback(async (playing, time) => {
    if (isSyncingRef.current) return;
    await setDoc(doc(db, 'youtube', 'session'), {
      videoId, playing, time, updatedBy: username, updatedAt: Date.now()
    }).catch(() => {});
  }, [videoId, username]);

  const loadVideo = () => {
    const id = extractYouTubeId(videoUrl);
    if (id) {
      setVideoId(id);
      setDoc(doc(db, 'youtube', 'session'), {
        videoId: id, playing: false, time: 0, updatedBy: username, updatedAt: Date.now()
      }).catch(() => {});
    }
    setShowVideoInput(false);
    setVideoUrl('');
  };

  const formatTime = (ts) => {
    if (!ts?.toDate) return '';
    const d = ts.toDate();
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className={`app-root ${videoExpanded ? 'video-expanded' : ''}`}>
      {/* Chat Panel */}
      <div className="chat-panel">
        <div className="chat-header">
          <div className="header-info">
            <span className="header-name">{other}</span>
            {otherTyping && <span className="typing-badge">typing…</span>}
          </div>
          <button className="icon-btn" onClick={() => { setShowVideoInput(v => !v); }}>▶</button>
          <button className="icon-btn logout" onClick={() => window.location.reload()}>⏻</button>
        </div>

        {showVideoInput && (
          <div className="video-input-bar">
            <input
              className="video-url-input"
              placeholder="paste youtube link…"
              value={videoUrl}
              onChange={e => setVideoUrl(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && loadVideo()}
              autoFocus
            />
            <button className="icon-btn" onClick={loadVideo}>→</button>
          </div>
        )}

        <div className="messages-area">
          {messages.map((msg, i) => {
            const isMe = msg.sender === username;
            const read = msg.readBy?.includes(other);
            return (
              <div key={msg.id} className={`msg-row ${isMe ? 'me' : 'them'}`}>
                {msg.type === 'sticker' ? (
                  <img src={`/stickers/${msg.content}`} className="sticker-msg" alt="sticker" />
                ) : (
                  <div className={`bubble ${isMe ? 'bubble-me' : 'bubble-them'}`}>
                    {msg.content}
                  </div>
                )}
                <div className="msg-meta">
                  <span>{formatTime(msg.createdAt)}</span>
                  {isMe && <span className="read-tick">{read ? '✓✓' : '✓'}</span>}
                </div>
              </div>
            );
          })}
          {otherTyping && (
            <div className="msg-row them">
              <div className="bubble bubble-them typing-bubble">
                <span className="dot" /><span className="dot" /><span className="dot" />
              </div>
            </div>
          )}
          <div ref={messagesEnd} />
        </div>

        {showStickers && (
          <div className="sticker-panel">
            {STICKERS.map(s => (
              <img
                key={s}
                src={`/stickers/${s}`}
                className="sticker-thumb"
                alt=""
                onClick={() => sendMessage(s, 'sticker')}
              />
            ))}
          </div>
        )}

        <div className="input-bar">
          <button className="icon-btn sticker-toggle" onClick={() => setShowStickers(v => !v)}>
            {showStickers ? '✕' : '🙂'}
          </button>
          <input
            className="msg-input"
            placeholder={`message ${other}…`}
            value={input}
            onChange={handleTyping}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input); } }}
          />
          <button className="send-btn" onClick={() => sendMessage(input)}>→</button>
        </div>
      </div>

      {/* YouTube Panel */}
      {videoId && (
        <div className={`yt-panel ${videoExpanded ? 'yt-expanded' : ''}`}>
          <div className="yt-header">
            <button className="icon-btn" onClick={() => setVideoExpanded(v => !v)}>
              {videoExpanded ? '⊙' : '⊕'}
            </button>
          </div>
          <div className="yt-wrapper">
            <YouTube
              videoId={videoId}
              opts={{ width: '100%', height: '100%', playerVars: { rel: 0, modestbranding: 1 } }}
              onReady={e => { playerRef.current = e.target; }}
              onPlay={e => syncVideo(true, e.target.getCurrentTime())}
              onPause={e => syncVideo(false, e.target.getCurrentTime())}
              className="yt-iframe"
            />
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function Root() {
  const [step, setStep] = useState('select'); // select | password | change | app
  const [selectedUser, setSelectedUser] = useState('');

  const handleUserSelect = (u) => {
    setSelectedUser(u);
    setStep('password');
  };

  const handlePasswordSuccess = (mustChange) => {
    if (mustChange) setStep('change');
    else setStep('app');
  };

  if (step === 'select') return <UserSelect onSelect={handleUserSelect} />;
  if (step === 'password') return (
    <PasswordInput
      username={selectedUser}
      onSuccess={handlePasswordSuccess}
      onBack={() => setStep('select')}
    />
  );
  if (step === 'change') return (
    <ChangePassword username={selectedUser} onDone={() => setStep('app')} />
  );
  return <App username={selectedUser} />;
}
