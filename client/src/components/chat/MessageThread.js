import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { Avatar } from './ConversationList';
import ReportProblemModal from '../moderation/ReportProblemModal';
import './conversationActions.css';
import { useToast } from '../common/Toast';
import ConfirmDialog from '../marketplace/ConfirmDialog';
import { StatusChip } from '../marketplace/Feedback';
import { ArrowDownIcon, ArrowLeftIcon, BanIcon, BellOffIcon, CameraIcon, CopyIcon, FlagIcon, ImageIcon, InfoIcon, MicIcon, MoreIcon, SendIcon, StopIcon, TrashIcon, UndoIcon, UserIcon } from '../icons';
import api from '../../services/api';
import { deleteMessage, getConversation, listMessages, markConversationRead, sendMessage, sendMessageAttachment } from '../../services/chatService';
import { useBadges } from '../../context/BadgeContext';
import { getErrorMessage, getStatus } from '../../utils/apiError';
import { formatPrice } from '../../utils/formatters';
import { mediaUrl } from '../../utils/media';
import { identityVars } from '../../utils/identity';

const MAX = 2000;
const POLL_MS = 4000;
const LONG_PRESS_MS = 500;
const MAX_CHAT_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_CHAT_AUDIO_BYTES = 12 * 1024 * 1024;
const MAX_VOICE_NOTE_MS = 120000;

const time = (iso) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const audioExtension = (type) => ({ 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/mpeg': 'mp3' }[type] || 'webm');
const dayLabel = (iso) => {
  const d = new Date(iso); const today = new Date();
  const diff = Math.round((new Date(today.toDateString()) - new Date(d.toDateString())) / 86400000);
  return diff === 0 ? 'Today' : diff === 1 ? 'Yesterday' : d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
};
const ts = (iso) => (iso ? new Date(iso).getTime() : 0);

// The polling cursor must see both new messages (created_at) and changes to old ones (updated_at: unsend, seen).
const cursorOf = (list, prev) => {
  let best = prev ? ts(prev) : 0; let out = prev || null;
  list.forEach((m) => {
    [m.created_at, m.updated_at].forEach((v) => { if (v && ts(v) > best) { best = ts(v); out = v; } });
  });
  return out;
};

// Merge by id: incoming wins (it carries unsend/seen changes). Optimistic local messages stay at the end.
const merge = (current, incoming) => {
  if (!incoming.length) return current;
  const byId = new Map(current.filter((m) => !m.local).map((m) => [m.id, m]));
  incoming.forEach((m) => byId.set(m.id, m));
  const real = [...byId.values()].sort((a, b) => ts(a.created_at) - ts(b.created_at));
  return [...real, ...current.filter((m) => m.local)];
};

// Frame bounds for a shared photo: landscape is capped by width, portrait by
// height, so neither direction leaves dead space inside the coloured frame.
const MEDIA_MAX_W = 300;
const MEDIA_MAX_H = 320;

function MessageMedia({ message, onImageClick, onLoaded }) {
  const [url, setUrl] = useState(message.media_url?.startsWith('blob:') ? message.media_url : '');
  const [error, setError] = useState(false);
  const [dims, setDims] = useState(null);

  useEffect(() => {
    if (!message.media_url || message.media_url.startsWith('blob:')) return undefined;
    let active = true;
    let objectUrl;
    api.get(message.media_url, { responseType: 'blob' })
      .then(({ data }) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(data);
        setUrl(objectUrl);
      })
      .catch(() => { if (active) setError(true); });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [message.media_url]);

  if (error) return <p className="cc-msg-media-error" role="alert">Couldn’t load this attachment.</p>;
  if (!url) return <span className="cc-msg-media-loading" role="status">Loading attachment…</span>;
  if (message.message_type === 'IMAGE') {
    return (
      <button
        type="button" className="cc-msg-image-open"
        onClick={() => onImageClick(url)} aria-label="Open shared photo"
      >
        <img
          className="cc-msg-image" src={url} alt="Shared in this chat"
          // Size the frame from the photo's own pixels. `fit-content` alone
          // measures the image's *intrinsic* width (760px here), so the
          // coloured frame ended up wider than the picture it wraps.
          style={dims ? {
            aspectRatio: `${dims.w} / ${dims.h}`,
            width: dims.w >= dims.h ? MEDIA_MAX_W : `calc(${MEDIA_MAX_H}px * ${(dims.w / dims.h).toFixed(4)})`,
          } : undefined}
          onLoad={(e) => {
            const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
            if (w && h) setDims({ w, h });
            onLoaded?.();
          }}
        />
      </button>
    );
  }
  return <audio className="cc-msg-audio" controls preload="metadata" src={url}>Audio playback is not supported by your browser.</audio>;
}

export default function MessageThread({ conversationId, summary, onBack, onRead, onActivity, onToggleMute, onToggleBlock, onDeleteChat, onToggleInfo, infoOpen }) {
  const { refresh } = useBadges();
  const toast = useToast();
  const [conv, setConv] = useState(summary || null);
  const [messages, setMessages] = useState([]);
  const [state, setState] = useState({ loading: true, error: null });
  const [text, setText] = useState('');
  const [pollError, setPollError] = useState(false);
  const [menuFor, setMenuFor] = useState(null);
  const [menuPosition, setMenuPosition] = useState(null);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const actionsWrapRef = useRef(null);
  const actionsTriggerRef = useRef(null);
  const actionsMenuRef = useRef(null);
  const [photoUrl, setPhotoUrl] = useState('');
  const [cameraStream, setCameraStream] = useState(null);
  const [confirm, setConfirm] = useState(null); // { kind: 'unsend' | 'me', message }
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [showJump, setShowJump] = useState(false);
  const scroller = useRef(null);
  const nearBottom = useRef(true);
  const cursor = useRef(null);
  const mounted = useRef(true);
  const tmpSeq = useRef(0);
  const taRef = useRef(null);
  const imageRef = useRef(null);
  const cameraRef = useRef(null);
  const videoRef = useRef(null);
  const menuAnchors = useRef(new Map());
  const menuPopup = useRef(null);
  const cameraSession = useRef(0);
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const recordingTimeout = useRef(null);
  const chunksRef = useRef([]);
  const [recording, setRecording] = useState(false);
  const pressTimer = useRef(null);
  const idRef = useRef(conversationId);
  idRef.current = conversationId;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(pressTimer.current);
      clearTimeout(recordingTimeout.current);
      if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
      streamRef.current?.getTracks().forEach((track) => track.stop());
      cameraSession.current += 1;
    };
  }, []);
  // Flags (muted / blocked) come from the list summary, which the page keeps fresh after every action.
  useEffect(() => { if (summary) setConv((c) => ({ ...(c || {}), ...summary })); }, [summary]);

  const markRead = useCallback(async () => {
    try {
      await markConversationRead(conversationId);
      onRead?.(conversationId);
      refresh();
    } catch { /* best effort */ }
  }, [conversationId, onRead, refresh]);

  const load = useCallback(async () => {
    setState({ loading: true, error: null });
    setMessages([]); setText(''); setPollError(false); cursor.current = null; nearBottom.current = true; setShowJump(false);
    try {
      const [c, msgs] = await Promise.all([getConversation(conversationId), listMessages(conversationId)]);
      if (idRef.current !== conversationId || !mounted.current) return;
      setConv((prev) => ({ ...(prev || {}), ...c }));
      setMessages(msgs); cursor.current = cursorOf(msgs, null);
      setState({ loading: false, error: null });
      if (c.unread_count > 0 || msgs.some((m) => !m.is_mine && !m.is_deleted)) markRead();
    } catch (error) {
      if (idRef.current === conversationId && mounted.current) setState({ loading: false, error });
    }
  }, [conversationId, markRead]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (!state.loading) taRef.current?.focus({ preventScroll: true }); }, [conversationId, state.loading]);

  // Poll for new messages and for changes (unsend / seen) to existing ones.
  useEffect(() => {
    if (state.loading || state.error) return undefined;
    const tick = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const fresh = await listMessages(conversationId, cursor.current || undefined);
        if (idRef.current !== conversationId || !mounted.current) return;
        setPollError(false);
        if (fresh.length) {
          cursor.current = cursorOf(fresh, cursor.current);
          setMessages((cur) => merge(cur, fresh));
          onActivity?.();
          if (fresh.some((m) => !m.is_mine && !m.is_deleted)) markRead();
        }
      } catch (err) {
        if (getStatus(err) === 404) { onBack?.(); return; } // chat deleted elsewhere
        setPollError(true);
      }
    };
    const t = setInterval(tick, POLL_MS);
    const vis = () => { if (document.visibilityState === 'visible') tick(); };
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); };
  }, [conversationId, state.loading, state.error, markRead, onActivity, onBack]);

  // Auto-scroll when the user is already at the bottom (or just sent something).
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const last = messages[messages.length - 1];
    if (nearBottom.current || last?.local) { el.scrollTop = el.scrollHeight; setShowJump(false); } else if (last && !last.is_mine) setShowJump(true);
  }, [messages, state.loading]);

  const onScroll = () => {
    const el = scroller.current;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    nearBottom.current = near;
    setShowJump(!near);
  };

  // Attachments arrive asynchronously (blob fetched, then decoded). The
  // useLayoutEffect above runs before either finishes, so the scroller's
  // scrollHeight is still too small and the last image ends up below the fold.
  // Re-pin once the real dimensions are known — but never yank the view away
  // from someone who has scrolled up to read history.
  const pinToBottom = useCallback(() => {
    if (!nearBottom.current) return;
    requestAnimationFrame(() => {
      const el = scroller.current;
      if (el) el.scrollTop = el.scrollHeight;
    });
  }, []);
  const jump = () => { const el = scroller.current; el?.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }); };

  // The conversation actions popover stays anchored to the header trigger.
  useEffect(() => {
    if (!actionsOpen) return undefined;
    const onDown = (event) => {
      if (!actionsWrapRef.current?.contains(event.target)) setActionsOpen(false);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setActionsOpen(false);
        actionsTriggerRef.current?.focus({ preventScroll: true });
        return;
      }
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      const items = [...(actionsMenuRef.current?.querySelectorAll('[role="menuitem"]:not(:disabled)') || [])];
      if (!items.length) return;
      event.preventDefault();
      const current = items.indexOf(document.activeElement);
      const next = event.key === 'ArrowDown'
        ? (current + 1) % items.length
        : (current - 1 + items.length) % items.length;
      items[next].focus();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    actionsMenuRef.current?.querySelector('[role="menuitem"]')?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [actionsOpen]);

  // Close the bubble menu on outside click / Esc.
  useEffect(() => {
    if (!menuFor) return undefined;
    const onDown = (e) => {
      if (!e.target.closest?.('.cc-msg-menuwrap, .cc-msg-menu')) setMenuFor(null);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setMenuFor(null);
        menuAnchors.current.get(menuFor)?.focus();
      }
    };
    const onViewportChange = () => setMenuFor(null);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [menuFor]);

  useLayoutEffect(() => {
    if (!menuFor || !menuPopup.current) return;
    const anchor = menuAnchors.current.get(menuFor);
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const popup = menuPopup.current.getBoundingClientRect();
    menuPopup.current.querySelector('button')?.focus({ preventScroll: true });
    const margin = 8;
    const top = window.innerHeight - rect.bottom >= popup.height + margin
      ? rect.bottom + 4
      : Math.max(margin, rect.top - popup.height - 4);
    const left = Math.min(
      Math.max(margin, rect.right - popup.width),
      window.innerWidth - popup.width - margin,
    );
    setMenuPosition({ top, left });
  }, [menuFor, messages]);

  useEffect(() => {
    if (!photoUrl) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') setPhotoUrl(''); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [photoUrl]);

  useEffect(() => {
    if (!cameraStream || !videoRef.current) return undefined;
    const video = videoRef.current;
    video.srcObject = cameraStream;
    video.play().catch(() => toast.error('Couldn’t start the camera preview.'));
    return () => {
      if (video.srcObject === cameraStream) video.srcObject = null;
      cameraStream.getTracks().forEach((track) => track.stop());
    };
  }, [cameraStream, toast]);

  const doSend = useCallback(async (tmpId, body) => {
    setMessages((cur) => cur.map((m) => (m.id === tmpId ? { ...m, failed: false, error: '' } : m)));
    try {
      const saved = await sendMessage(conversationId, body);
      if (!mounted.current || idRef.current !== conversationId) return;
      cursor.current = cursorOf([saved], cursor.current);
      setMessages((cur) => merge(cur.filter((m) => m.id !== tmpId), [saved]));
      onActivity?.();
    } catch (err) {
      if (!mounted.current) return;
      const status = getStatus(err);
      setMessages((cur) => cur.map((m) => (m.id === tmpId ? { ...m, failed: true, error: status === 429 ? 'Sending too fast — wait a moment and retry.' : getErrorMessage(err, 'Not sent.') } : m)));
    }
  }, [conversationId, onActivity]);

  const submit = () => {
    const body = text.trim();
    if (!body || body.length > MAX) return;
    const tmpId = `tmp-${++tmpSeq.current}`;
    setMessages((cur) => [...cur, { id: tmpId, local: true, body, text: body, is_mine: true, created_at: new Date().toISOString() }]);
    setText('');
    if (taRef.current) taRef.current.style.height = 'auto';
    nearBottom.current = true;
    doSend(tmpId, body);
  };
  const sendAttachmentFile = async (file, kind, existing) => {
    if (kind === 'audio' && file.size > MAX_CHAT_AUDIO_BYTES) {
      toast.error('Voice notes must be 12 MB or smaller.');
      return;
    }
    const tmpId = existing?.id || `tmp-${++tmpSeq.current}`;
    const previewUrl = existing?.media_url || URL.createObjectURL(file);
    const messageType = kind === 'image' ? 'IMAGE' : 'AUDIO';
    if (existing) {
      setMessages((cur) => cur.map((m) => (m.id === tmpId ? { ...m, failed: false, error: '' } : m)));
    } else {
      setMessages((cur) => [...cur, {
        id: tmpId, local: true, is_mine: true, message_type: messageType, media_url: previewUrl,
        attachmentFile: file, created_at: new Date().toISOString(),
      }]);
    }
    nearBottom.current = true;
    try {
      const saved = await sendMessageAttachment(conversationId, file, kind);
      if (!mounted.current || idRef.current !== conversationId) {
        URL.revokeObjectURL(previewUrl);
        return;
      }
      cursor.current = cursorOf([saved], cursor.current);
      setMessages((cur) => merge(cur.filter((m) => m.id !== tmpId), [saved]));
      URL.revokeObjectURL(previewUrl);
      onActivity?.();
    } catch (err) {
      if (!mounted.current) {
        URL.revokeObjectURL(previewUrl);
        return;
      }
      setMessages((cur) => cur.map((m) => (
        m.id === tmpId ? { ...m, failed: true, error: getErrorMessage(err, 'Attachment not sent.') } : m
      )));
    }
  };
  const retry = (m) => {
    if (m.attachmentFile) {
      sendAttachmentFile(m.attachmentFile, m.message_type === 'IMAGE' ? 'image' : 'audio', m);
    } else doSend(m.id, m.body);
  };
  const discard = (m) => {
    if (m.local && m.media_url?.startsWith('blob:')) URL.revokeObjectURL(m.media_url);
    setMessages((cur) => cur.filter((x) => x.id !== m.id));
  };
  const selectImage = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Choose a JPG, PNG or WebP image.');
      return;
    }
    if (file.size > MAX_CHAT_IMAGE_BYTES) {
      toast.error('Chat photos must be 10 MB or smaller.');
      return;
    }
    sendAttachmentFile(file, 'image');
  };
  const openCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      cameraRef.current?.click();
      return;
    }
    const session = ++cameraSession.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      if (!mounted.current || session !== cameraSession.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      setCameraStream(stream);
    } catch (error) {
      const message = error.name === 'NotAllowedError' || error.name === 'SecurityError'
        ? 'Camera access was denied. Allow camera permission in your browser settings and try again.'
        : error.name === 'NotFoundError'
          ? 'No camera was found on this device.'
          : 'Couldn’t start the camera. Check that it is connected and not in use by another app.';
      toast.error(message);
    }
  };
  const closeCamera = () => {
    cameraSession.current += 1;
    setCameraStream(null);
  };
  useEffect(() => {
    if (!cameraStream) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') closeCamera(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [cameraStream]);
  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video?.videoWidth || !video.videoHeight) {
      toast.error('The camera is not ready yet. Please try again.');
      return;
    }
    const scale = Math.min(1, 1920 / video.videoWidth);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Couldn’t capture the photo. Please try again.');
        return;
      }
      const file = new File([blob], `chat-photo-${Date.now()}.jpg`, { type: 'image/jpeg' });
      if (file.size > MAX_CHAT_IMAGE_BYTES) {
        toast.error('Chat photos must be 10 MB or smaller.');
        return;
      }
      closeCamera();
      sendAttachmentFile(file, 'image');
    }, 'image/jpeg', 0.92);
  };
  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      toast.error('Voice recording is not supported by this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      chunksRef.current = [];
      const preferredType = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus']
        .find((type) => MediaRecorder.isTypeSupported?.(type));
      const recorder = preferredType ? new MediaRecorder(stream, { mimeType: preferredType }) : new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => { if (event.data.size) chunksRef.current.push(event.data); };
      recorder.onerror = () => toast.error('Voice recording failed. Please try again.');
      recorder.onstop = () => {
        clearTimeout(recordingTimeout.current);
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (mounted.current) setRecording(false);
        const type = (recorder.mimeType || chunksRef.current[0]?.type || 'audio/webm').split(';', 1)[0];
        const blob = new Blob(chunksRef.current, { type });
        if (blob.size && mounted.current) {
          const file = new File([blob], `voice-note.${audioExtension(type)}`, { type });
          sendAttachmentFile(file, 'audio');
        } else if (mounted.current) toast.error('No audio was recorded. Please try again.');
      };
      recorder.start();
      setRecording(true);
      recordingTimeout.current = setTimeout(() => {
        if (recorder.state === 'recording') recorder.stop();
        toast.info('Voice note reached the two-minute limit and was sent.');
      }, MAX_VOICE_NOTE_MS);
    } catch (err) {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      toast.error(getErrorMessage(err, 'Microphone access was denied.'));
    }
  };
  const stopRecording = () => {
    clearTimeout(recordingTimeout.current);
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
  };
  const onKey = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } };

  const copy = async (m) => {
    try { await navigator.clipboard.writeText(m.text || ''); toast.success('Message copied'); } catch { toast.error('Couldn’t copy — select the text instead.'); }
  };

  // Optimistic unsend / delete-for-me with rollback.
  const runDelete = async () => {
    if (!confirm) return;
    const { kind, message } = confirm;
    const snapshot = messages;
    setConfirmBusy(true);
    setMessages((cur) => (kind === 'me'
      ? cur.filter((m) => m.id !== message.id)
      : cur.map((m) => (m.id === message.id ? { ...m, is_deleted: true, text: null } : m))));
    try {
      const res = await deleteMessage(conversationId, message.id, kind === 'me' ? 'me' : 'everyone');
      if (res && kind !== 'me') { cursor.current = cursorOf([res], cursor.current); setMessages((cur) => merge(cur, [res])); }
      setConfirm(null);
      onActivity?.(); refresh();
      toast.success(kind === 'me' ? 'Message deleted for you' : 'Message unsent');
    } catch (err) {
      setMessages(snapshot);
      setConfirm(null);
      toast.error(getErrorMessage(err, 'Couldn’t delete that message.'));
    } finally { setConfirmBusy(false); }
  };

  const startPress = (id) => { clearTimeout(pressTimer.current); pressTimer.current = setTimeout(() => setMenuFor(id), LONG_PRESS_MS); };
  const endPress = () => clearTimeout(pressTimer.current);

  if (state.error) {
    const notFound = getStatus(state.error) === 404;
    return (
      <div className="cc-thread">
        <div className="cc-thread-head"><button type="button" className="cc-thread-back" onClick={onBack} aria-label="Back to conversations"><ArrowLeftIcon width={18} height={18} aria-hidden="true" /></button></div>
        <div className="cc-ui-empty mk-empty">
          <h3>{notFound ? 'Conversation not found' : 'Couldn’t open this chat'}</h3>
          <p>{notFound ? 'It may have been deleted, or you aren’t part of it.' : getErrorMessage(state.error)}</p>
          {notFound ? <button type="button" className="cc-ui-btn" onClick={onBack}>Back to messages</button> : <button type="button" className="cc-ui-btn" onClick={load}>Try again</button>}
        </div>
      </div>
    );
  }

  const other = conv?.other_user;
  const listing = conv?.listing;
  const blockedByMe = Boolean(conv?.is_blocked_by_me);
  const blockedMe = Boolean(conv?.blocked_me);
  const over = text.length > MAX;
  const lastMsg = messages[messages.length - 1];
  const showSeen = Boolean(lastMsg && lastMsg.is_mine && !lastMsg.local && !lastMsg.is_deleted && lastMsg.is_seen);

  let lastDay = '';
  const rows = messages.map((m, i) => {
    const day = dayLabel(m.created_at);
    const sep = day !== lastDay; lastDay = day;
    const prev = messages[i - 1]; const next = messages[i + 1];
    const cont = prev && !sep && prev.is_mine === m.is_mine;
    const endOfGroup = !next || next.is_mine !== m.is_mine || dayLabel(next.created_at) !== day;
    const canMenu = !m.local && !m.failed && !m.is_deleted;
    return (
      <div key={m.id}>
        {sep && <div className="mk-day"><span>{day}</span></div>}
        <div className={`cc-msg-row ${m.is_mine ? 'mine' : 'theirs'}${cont ? ' cont' : ''}`}>
          <div className="cc-msg-menuwrap">
            <div
              className={`mk-msg ${m.is_mine ? 'mine' : 'theirs'}${m.local ? ' sending' : ''}${m.failed ? ' failed' : ''}${m.is_deleted ? ' is-deleted' : ''}${m.message_type === 'IMAGE' || m.message_type === 'AUDIO' ? ' is-media' : ''}`}
              onTouchStart={canMenu ? () => startPress(m.id) : undefined} onTouchEnd={endPress} onTouchMove={endPress} onTouchCancel={endPress}
              onContextMenu={canMenu ? (e) => { if (e.pointerType === 'touch') e.preventDefault(); } : undefined}
            >
              {m.is_deleted ? <p className="cc-msg-unsent">{m.is_mine ? 'You unsent a message' : 'Message unsent'}</p> : (
                m.message_type === 'IMAGE' || m.message_type === 'AUDIO'
                  ? <MessageMedia message={m} onImageClick={setPhotoUrl} onLoaded={pinToBottom} />
                  : <p>{m.text}</p>
              )}
              {m.failed && (
                <span className="mk-msg-fail" role="alert">
                  {m.error} <button type="button" onClick={() => retry(m)}>Retry</button> · <button type="button" onClick={() => discard(m)}>Discard</button>
                </span>
              )}
            </div>
            {canMenu && (
              <>
                <button
                  ref={(element) => {
                    if (element) menuAnchors.current.set(m.id, element);
                    else menuAnchors.current.delete(m.id);
                  }}
                  type="button" className="cc-msg-more" aria-label="Message actions" aria-haspopup="menu"
                  aria-expanded={menuFor === m.id} aria-controls={menuFor === m.id ? `cc-msg-menu-${m.id}` : undefined}
                  onClick={() => { setMenuPosition(null); setMenuFor(menuFor === m.id ? null : m.id); }}
                ><MoreIcon width={16} height={16} aria-hidden="true" /></button>
              </>
            )}
          </div>
          {(endOfGroup || m.local || m.failed) && (
            <small className="cc-msg-meta">{m.failed ? 'Not sent' : m.local ? 'Sending…' : time(m.created_at)}{i === messages.length - 1 && showSeen ? ' · Seen' : ''}</small>
          )}
        </div>
      </div>
    );
  });

  return (
    <div className="cc-thread">
      {/* The header borrows the partner's identity hue (--id) so the thread you
          are in is colour-matched to the row you clicked in the inbox. */}
      <div className="cc-thread-head" style={other ? identityVars(other.id) : undefined}>
        <button type="button" className="cc-thread-back" onClick={onBack} aria-label="Back to conversations">
          <ArrowLeftIcon width={18} height={18} aria-hidden="true" />
        </button>
        {other ? (
          <Link to={`/users/${other.id}`} className="cc-thread-person">
            <Avatar person={other} size={34} dot />
            <span className="cc-thread-names">
              <strong className="cc-thread-name">{other.full_name}</strong>
              <small>
                {other.is_verified ? 'Verified student' : 'Student'}
                {conv?.is_muted && ' · Muted'}
              </small>
            </span>
          </Link>
        ) : <div className="cc-ui-skeleton" style={{ height: 40, width: 180, borderRadius: 14 }} />}
        <div className="cc-thread-tools">
          <button
            type="button"
            className={`cc-thread-tool${infoOpen ? ' is-on' : ''}`}
            onClick={onToggleInfo}
            aria-pressed={Boolean(infoOpen)}
            aria-label="Conversation details"
            title="Conversation details"
          >
            <InfoIcon width={17} height={17} aria-hidden="true" />
          </button>
        {other && (
          <div className="relative inline-block cc-thread-actions" ref={actionsWrapRef}>
            <button
              ref={actionsTriggerRef}
              type="button"
              className="cc-thread-tool cc-thread-actions-trigger"
              aria-label="Conversation actions"
              aria-haspopup="menu"
              aria-expanded={actionsOpen}
              aria-controls={actionsOpen ? 'cc-thread-actions-menu' : undefined}
              onClick={(event) => { event.preventDefault(); setActionsOpen((isOpen) => !isOpen); }}
            >
              <MoreIcon width={18} height={18} aria-hidden="true" />
            </button>
            {actionsOpen && (
              <div
                ref={actionsMenuRef}
                id="cc-thread-actions-menu"
                className="absolute right-0 top-full mt-2 z-40 w-48 cc-thread-actions-popover"
                role="menu"
                aria-label="Conversation actions"
              >
                <Link role="menuitem" to={`/users/${other.id}`} className="cc-thread-actions-item" onClick={() => setActionsOpen(false)}>
                  <UserIcon width={16} height={16} aria-hidden="true" /> View Profile
                </Link>
                <button type="button" role="menuitem" className="cc-thread-actions-item" onClick={() => { setActionsOpen(false); onToggleMute?.(conv); }}>
                  <BellOffIcon width={16} height={16} aria-hidden="true" /> {conv?.is_muted ? 'Unmute Notifications' : 'Mute Notifications'}
                </button>
                <hr className="cc-thread-actions-divider" />
                <button type="button" role="menuitem" className="cc-thread-actions-item is-danger" onClick={() => { setActionsOpen(false); setReportOpen(true); }}>
                  <FlagIcon width={16} height={16} aria-hidden="true" /> Report a Problem
                </button>
                <button type="button" role="menuitem" className="cc-thread-actions-item is-danger" onClick={() => { setActionsOpen(false); onToggleBlock?.(conv); }}>
                  <BanIcon width={16} height={16} aria-hidden="true" /> {blockedByMe ? `Unblock ${other.full_name.split(' ')[0]}` : `Block ${other.full_name.split(' ')[0]}`}
                </button>
                <button type="button" role="menuitem" className="cc-thread-actions-item is-danger" onClick={() => { setActionsOpen(false); onDeleteChat?.(conv); }}>
                  <TrashIcon width={16} height={16} aria-hidden="true" /> Delete Chat
                </button>
              </div>
            )}
          </div>
        )}
        </div>
      </div>
      {listing && (
        <Link to={`/listings/${listing.id}`} className="cc-thread-listing">
          <span className="cc-thread-thumb">{listing.primary_image_url ? <img src={mediaUrl(listing.primary_image_url)} alt="" /> : null}</span>
          <span className="cc-thread-ltext"><strong>{listing.title}</strong><small>{formatPrice(listing.price)}</small></span>
          <StatusChip status={listing.status} />
        </Link>
      )}
      {listing && listing.status !== 'ACTIVE' && <p className="cc-thread-note" role="status">This item is {listing.status.toLowerCase()}.</p>}

      <div className="cc-msgs-wrap">
        <div className="mk-msgs" ref={scroller} onScroll={onScroll} role="log" aria-live="polite" aria-label="Messages" tabIndex={0}>
          {state.loading ? (
            <div role="status" aria-label="Loading messages">{[0, 1, 2].map((i) => <div key={i} className={`cc-ui-skeleton mk-msg-skel ${i % 2 ? 'r' : ''}`} />)}</div>
          ) : messages.length === 0 ? (
            <p className="mk-msgs-empty">No messages yet — say hello{listing ? ` and ask about “${listing.title}”` : ''}.</p>
          ) : rows}
        </div>
        {showJump && <button type="button" className="cc-jump" onClick={jump} aria-label="Scroll to latest message"><ArrowDownIcon width={16} height={16} aria-hidden="true" /> Latest</button>}
      </div>
      {pollError && <p className="mk-poll-error" role="status">Reconnecting… new messages may be delayed.</p>}

      {blockedByMe ? (
        <div className="cc-blocked-bar" role="status">
          <span>You blocked {other?.full_name}. They can’t message you.</span>
          <button type="button" className="cc-ui-btn sm" onClick={() => onToggleBlock?.(conv)}>Unblock</button>
        </div>
      ) : blockedMe ? (
        <div className="cc-blocked-bar" role="status"><span>You can’t reply to this conversation.</span></div>
      ) : (
        <form className="mk-compose" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <input ref={imageRef} className="mk-sr" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose a chat photo" onChange={selectImage} />
          <input ref={cameraRef} className="mk-sr" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" aria-label="Take a chat photo" onChange={selectImage} />
          <div className="cc-compose-tools">
            <button type="button" className="cc-compose-tool" aria-label="Attach photo" title="Attach photo" onClick={() => imageRef.current?.click()} disabled={state.loading}>
              <ImageIcon width={18} height={18} aria-hidden="true" />
            </button>
            <button type="button" className="cc-compose-tool" aria-label="Take photo" title="Take photo" onClick={openCamera} disabled={state.loading}>
              <CameraIcon width={18} height={18} aria-hidden="true" />
            </button>
            <button type="button" className={`cc-compose-tool${recording ? ' is-recording' : ''}`} aria-label={recording ? 'Stop and send voice note' : 'Record voice note'} title={recording ? 'Stop and send voice note' : 'Record voice note'} onClick={recording ? stopRecording : startRecording} disabled={state.loading}>
              {recording ? <StopIcon width={18} height={18} aria-hidden="true" /> : <MicIcon width={18} height={18} aria-hidden="true" />}
            </button>
            {recording && <span className="cc-recording-label" role="status">Recording · tap stop to send</span>}
          </div>
          <label htmlFor="mk-msg-input" className="mk-sr">Type a message</label>
          <textarea
            id="mk-msg-input" ref={taRef} className="cc-ui-textarea" rows={1} value={text} placeholder="Message…"
            onChange={(e) => { setText(e.target.value); e.target.style.height = 'auto'; e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`; }}
            onKeyDown={onKey} aria-invalid={over ? 'true' : undefined} aria-describedby="mk-msg-count" disabled={state.loading}
          />
          <span id="mk-msg-count" className={`mk-count-chip${over || text.length > MAX - 100 ? ' warn' : ''}`} aria-live="off">{text.length > MAX - 200 ? `${text.length}/${MAX}` : ''}</span>
          <button type="submit" className="cc-send" aria-label="Send message" disabled={!text.trim() || over || state.loading}><SendIcon width={18} height={18} aria-hidden="true" /></button>
        </form>
      )}

      {menuFor && createPortal(
        <div
          ref={menuPopup}
          className="cc-ui-menu cc-msg-menu"
          id={`cc-msg-menu-${menuFor}`}
          role="menu"
          style={{
            position: 'fixed',
            top: menuPosition?.top ?? 0,
            left: menuPosition?.left ?? 0,
            visibility: menuPosition ? 'visible' : 'hidden',
          }}
        >
          <button type="button" role="menuitem" onClick={() => {
            const message = messages.find((item) => item.id === menuFor);
            setMenuFor(null);
            if (message) copy(message);
            menuAnchors.current.get(menuFor)?.focus();
          }}><CopyIcon width={16} height={16} aria-hidden="true" />Copy</button>
          <button type="button" role="menuitem" onClick={() => {
            const message = messages.find((item) => item.id === menuFor);
            setMenuFor(null);
            if (message) setConfirm({ kind: 'me', message });
            menuAnchors.current.get(menuFor)?.focus();
          }}><TrashIcon width={16} height={16} aria-hidden="true" />Delete for me</button>
          {messages.find((item) => item.id === menuFor)?.is_mine && (
            <button type="button" role="menuitem" className="is-danger" onClick={() => {
              const message = messages.find((item) => item.id === menuFor);
              setMenuFor(null);
              if (message) setConfirm({ kind: 'unsend', message });
              menuAnchors.current.get(menuFor)?.focus();
            }}><UndoIcon width={16} height={16} aria-hidden="true" />Unsend</button>
          )}
        </div>,
        document.body,
      )}

      {photoUrl && createPortal(
        <div className="cc-msg-photo-scrim" role="dialog" aria-modal="true" aria-label="Shared photo" onClick={() => setPhotoUrl('')}>
          <button type="button" className="cc-msg-photo-close" aria-label="Close photo" onClick={() => setPhotoUrl('')}>×</button>
          <img src={photoUrl} alt="Shared in this chat, full size" onClick={(event) => event.stopPropagation()} />
        </div>,
        document.body,
      )}

      {cameraStream && createPortal(
        <div className="cc-camera-scrim" role="dialog" aria-modal="true" aria-label="Take a chat photo" onClick={closeCamera}>
          <div className="cc-camera-dialog" onClick={(event) => event.stopPropagation()}>
            <div className="cc-camera-head"><strong>Take a photo</strong><button type="button" className="cc-ui-iconbtn" aria-label="Close camera" onClick={closeCamera}>×</button></div>
            <video ref={videoRef} autoPlay playsInline muted aria-label="Live camera preview" />
            <div className="cc-camera-actions">
              <button type="button" className="cc-ui-btn ghost" onClick={closeCamera}>Cancel</button>
              <button type="button" className="cc-ui-btn" onClick={capturePhoto}><CameraIcon width={17} height={17} aria-hidden="true" /> Capture photo</button>
            </div>
          </div>
        </div>,
        document.body,
      )}

      <ReportProblemModal
        open={reportOpen}
        context={{ conversationId, listingId: listing?.id, userId: other?.id }}
        onClose={() => {
          setReportOpen(false);
          requestAnimationFrame(() => actionsTriggerRef.current?.focus({ preventScroll: true }));
        }}
      />

      <ConfirmDialog
        open={Boolean(confirm)} danger busy={confirmBusy}
        title={confirm?.kind === 'unsend' ? 'Unsend this message?' : 'Delete for you?'}
        message={confirm?.kind === 'unsend' ? 'It will be removed for everyone in this chat. They’ll see “Message unsent”.' : 'This only removes the message from your view. The other person can still see it.'}
        confirmLabel={confirm?.kind === 'unsend' ? 'Unsend' : 'Delete for me'}
        onConfirm={runDelete} onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
