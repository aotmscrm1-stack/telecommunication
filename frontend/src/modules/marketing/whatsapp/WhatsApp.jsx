import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import axios from 'axios';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Send,
  Sparkles,
  Phone,
  MessageSquare,
  ExternalLink,
  ChevronDown,
  RotateCcw,
  Plus,
  RefreshCw,
  Search,
  Check,
  CheckCheck,
  AlertCircle,
  FileText,
  Clock,
  Trash2,
  X,
  UploadCloud,
  CheckCircle2
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { getWebSocketUrl } from '../../../services/api';
import { cn } from '@/lib/utils';

// Axios instance with auth token
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL
    ? import.meta.env.VITE_API_URL.replace(/\/+$/, '').replace(/\/api$/, '').replace(/\/+$/, '') + '/api'
    : '/api',
});
api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('aotms_token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

const NAV_ITEMS = [
  {
    key: 'inbox',
    label: 'Inbox',
    icon: <MessageSquare className="w-4 h-4" />,
  },
  {
    key: 'templates',
    label: 'Templates',
    icon: <FileText className="w-4 h-4" />,
  },
  {
    key: 'automation',
    label: 'Automation',
    icon: <Sparkles className="w-4 h-4" />,
  },
];

// ── Hamburger Menu ─────────────────────────────────────────────────────────────
function HamburgerMenu({ activeTab, onSelect }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((prev) => !prev)}
        title="Navigation Menu"
        className={cn(
          'w-9 h-9 flex flex-col items-center justify-center gap-1 rounded-lg border transition-all duration-150',
          open
            ? 'bg-blue-50 border-blue-600 text-blue-600'
            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
        )}
      >
        <span className="block w-4 h-0.5 bg-current rounded-full" />
        <span className="block w-4 h-0.5 bg-current rounded-full" />
        <span className="block w-4 h-0.5 bg-current rounded-full" />
      </button>

      {open && (
        <div className="absolute top-11 left-0 bg-white border border-slate-200 rounded-xl shadow-xl z-50 min-w-[210px] overflow-hidden py-1 animate-in fade-in slide-in-from-top-2 duration-150">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                onClick={() => {
                  onSelect(item.key);
                  setOpen(false);
                }}
                className={cn(
                  'w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold text-left transition-colors',
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-700 hover:bg-slate-50'
                )}
              >
                <span className={isActive ? 'text-blue-600' : 'text-slate-400'}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
                {isActive && (
                  <span className="ml-auto w-2 h-2 rounded-full bg-blue-600" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Delivery Ticks ─────────────────────────────────────────────────────────────
function MessageTicks({ status }) {
  if (status === 'read') {
    return (
      <span title="Read (Double Blue Tick)" className="inline-flex items-center text-sky-400 ml-1">
        <CheckCheck className="w-3.5 h-3.5 stroke-[2.5]" />
      </span>
    );
  }
  if (status === 'delivered') {
    return (
      <span title="Delivered (Double Gray Tick)" className="inline-flex items-center text-slate-300 ml-1">
        <CheckCheck className="w-3.5 h-3.5 stroke-[2.5]" />
      </span>
    );
  }
  if (status === 'failed') {
    return (
      <span title="Delivery Failed" className="inline-flex items-center text-red-300 ml-1 text-xs">
        <AlertCircle className="w-3.5 h-3.5" />
      </span>
    );
  }
  return (
    <span title="Sent (Single Tick)" className="inline-flex items-center text-slate-300 ml-1">
      <Check className="w-3 h-3 stroke-[2.5]" />
    </span>
  );
}

// ── Date Grouping Label ────────────────────────────────────────────────────────
function getDateLabel(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return '';
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const targetDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  if (targetDate.getTime() === today.getTime()) return 'Today';
  if (targetDate.getTime() === yesterday.getTime()) return 'Yesterday';

  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

// Compact timestamp for the conversation list: time for today, otherwise a date.
function getListTimeLabel(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return '';
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

function playWhatsAppRingtone() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
  } catch (e) {}
}

function parseTemplateDoc(t) {
  if (!t) return null;
  const comps = Array.isArray(t.components) ? t.components : [];
  const header = comps.find((c) => String(c.type).toUpperCase() === 'HEADER');
  const body = comps.find((c) => String(c.type).toUpperCase() === 'BODY');
  const footerComp = comps.find((c) => String(c.type).toUpperCase() === 'FOOTER');
  const buttonsComp = comps.find((c) => String(c.type).toUpperCase() === 'BUTTONS');

  const headerImg =
    header?.example?.header_handle?.[0] ||
    header?.example?.header_url?.[0] ||
    t.header_image_url ||
    t.headerImage ||
    t.mediaUrl ||
    t.imageUrl ||
    t.mediaBase64 ||
    '';

  return {
    id: String(t._id || t.id || t.name),
    _id: t._id || t.id,
    name: t.shortcut || t.metaTemplateName || t.name || 'Template',
    shortcut: t.shortcut || t.metaTemplateName || t.name || '',
    metaTemplateName: t.metaTemplateName || t.shortcut || t.name || '',
    category: t.category || t.type || 'MARKETING',
    status: t.waStatus || t.metaStatus || t.status || 'APPROVED',
    language: t.language || 'en_US',
    body: body?.text || t.message || t.body_text || t.body || '',
    rejectedReason: t.rejectedReason || t.rejected_reason || '',
    headerText: header?.text || t.header_text || t.headerText || '',
    headerFormat: header?.format || t.headerType || t.header_type || t.headerFormat || '',
    headerImage: headerImg,
    footer: footerComp?.text || t.footer_text || t.footer || '',
    buttons: buttonsComp?.buttons || t.buttons || [],
    components: comps,
  };
}

// ── Rich Template Message Card Component ───────────────────────────────────────
function RichTemplateMessageCard({ message, templates = [], leadName = '' }) {
  const text = message.description || message.text || '';
  const extractedTemplateName =
    text.match(/\[(?:Template|Campaign):\s*([^\]]+)\]/i)?.[1]?.trim() ||
    (text.startsWith('@') ? text.slice(1).trim() : '');

  const cleanText = text.toLowerCase().trim();
  const cleanNorm = cleanText.replace(/[\s_]+/g, '');
  const cleanExtractedNorm = extractedTemplateName.toLowerCase().replace(/[\s_]+/g, '');

  const matchedTemplate = (templates || []).find((t) => {
    if (!t) return false;
    const tId = String(t.id || t._id || '');
    const mId = String(message.templateId || '');
    if (mId && tId === mId) return true;

    const tShortcut = (t.shortcut || '').toLowerCase().trim();
    const tShortcutNorm = tShortcut.replace(/[\s_]+/g, '');
    const tName = (t.metaTemplateName || t.name || '').toLowerCase().trim();
    const tNameNorm = tName.replace(/[\s_]+/g, '');

    const mName = (message.templateName || '').toLowerCase().trim();
    const mNameNorm = mName.replace(/[\s_]+/g, '');

    if (mNameNorm && (tShortcutNorm === mNameNorm || tNameNorm === mNameNorm)) return true;
    if (cleanExtractedNorm && (tShortcutNorm === cleanExtractedNorm || tNameNorm === cleanExtractedNorm)) return true;
    if (tShortcutNorm && cleanNorm.includes(tShortcutNorm)) return true;
    if (tNameNorm && cleanNorm.includes(tNameNorm)) return true;

    const tBody = (t.body || t.message || '').toLowerCase().trim().replace(/\{\{\d+\}\}/g, '').trim();
    const tBodyNorm = tBody.replace(/[\s_]+/g, '');
    if (tBodyNorm && tBodyNorm.length >= 8 && (cleanNorm.includes(tBodyNorm.slice(0, 15)) || tBodyNorm.includes(cleanNorm.slice(0, 15)))) {
      return true;
    }
    return false;
  });

  const category = matchedTemplate?.category || (text.toLowerCase().includes('marketing') ? 'MARKETING' : 'UTILITY');

  let imageUrl = matchedTemplate?.headerImage || matchedTemplate?.mediaUrl || matchedTemplate?.imageUrl || message.mediaUrl || message.headerImageUrl;
  if (!imageUrl && matchedTemplate?.components) {
    const headerComp = matchedTemplate.components.find((c) => String(c.type).toUpperCase() === 'HEADER');
    if (headerComp && (headerComp.format === 'IMAGE' || headerComp.example?.header_handle?.length || headerComp.example?.header_url?.length)) {
      imageUrl = headerComp.example?.header_handle?.[0] || headerComp.example?.header_url?.[0];
    }
  }

  const isImageHeader =
    (matchedTemplate?.headerFormat || matchedTemplate?.headerType || '').toUpperCase() === 'IMAGE' ||
    (matchedTemplate?.headerFormat || matchedTemplate?.headerType || '').toUpperCase() === 'MEDIA';
  if (!imageUrl && isImageHeader) {
    imageUrl = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80';
  }

  const headerText = matchedTemplate?.headerText || message.headerText;

  let bodyDisplay = text;
  if (matchedTemplate?.body) {
    let b = matchedTemplate.body;
    const recipientName = leadName || message.leadName || message.contactName || 'Customer';
    b = b.replace(/\{\{1\}\}/g, recipientName).replace(/\{\{\d+\}\}/g, '');
    bodyDisplay = b;
  } else {
    const cleaned = text.replace(/^\[(?:Template|Campaign):\s*[^\]]+\]\s*/i, '').trim();
    if (cleaned) bodyDisplay = cleaned;
  }

  const footerText = matchedTemplate?.footer || message.footer;
  let buttons = matchedTemplate?.buttons || message.buttons || [];
  if (!Array.isArray(buttons)) buttons = [];

  return (
    <div className="rounded-xl overflow-hidden border border-slate-200 bg-white shadow-sm min-w-[240px] text-left">
      <div className={cn(
        'px-3 py-1.5 flex items-center justify-between border-b',
        category === 'MARKETING' ? 'bg-emerald-50/70 border-emerald-100' : 'bg-sky-50/70 border-sky-100'
      )}>
        <span className={cn(
          'text-[10px] font-extrabold uppercase tracking-wider',
          category === 'MARKETING' ? 'text-emerald-700' : 'text-sky-700'
        )}>
          {category === 'MARKETING' ? '📢 Marketing Template' : '⚙️ Utility Template'}
        </span>
        {(matchedTemplate?.shortcut || matchedTemplate?.name) && (
          <span className="text-[10px] font-semibold text-slate-500">
            @{matchedTemplate.shortcut || matchedTemplate.name}
          </span>
        )}
      </div>

      {imageUrl && (
        <div className="max-h-40 overflow-hidden bg-slate-900 flex items-center justify-center">
          <img
            src={imageUrl}
            alt="Template Header"
            className="w-full h-36 object-cover"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80';
            }}
          />
        </div>
      )}

      {headerText && (
        <div className="px-3 pt-2 text-xs font-bold text-slate-900">
          {headerText}
        </div>
      )}

      <div className="px-3 py-2 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
        {bodyDisplay}
      </div>

      {footerText && (
        <div className="px-3 pb-2 text-[10px] text-slate-400 italic">
          {footerText}
        </div>
      )}

      {buttons.length > 0 && (
        <div className="border-t border-slate-100 bg-slate-50 flex flex-col">
          {buttons.map((btn, bIdx) => {
            const btnText = typeof btn === 'string' ? btn : btn.text || btn.value || 'Action Button';
            const btnType = typeof btn === 'object' ? (btn.type || '').toUpperCase() : 'QUICK_REPLY';
            const btnUrl = btn.url || btn.value;
            const btnPhone = btn.phone_number || btn.value;

            return (
              <button
                key={bIdx}
                onClick={() => {
                  if (btnType.includes('URL') && btnUrl) {
                    window.open(btnUrl.startsWith('http') ? btnUrl : `https://${btnUrl}`, '_blank');
                  } else if (btnType.includes('PHONE') && btnPhone) {
                    window.location.href = `tel:${btnPhone}`;
                  }
                }}
                className={cn(
                  'px-3 py-2 text-xs font-semibold text-blue-600 hover:bg-blue-50 transition-colors flex items-center justify-center gap-1.5',
                  bIdx > 0 && 'border-t border-slate-100'
                )}
              >
                {btnType.includes('URL') ? '🔗 ' : btnType.includes('PHONE') ? '📞 ' : '🔘 '}
                {btnText}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Inbox Tab ──────────────────────────────────────────────────────────────────
function InboxTab({ onSendTemplate }) {
  const { user } = useAuth();

  // Three buckets, one thread each: blasted contacts (All), threads the team has
  // answered (Replies) and unanswered customer messages (Pending).
  const TABS = [
    { key: 'all', label: 'All' },
    { key: 'replies', label: 'Replies' },
    { key: 'pending', label: 'Pending' },
  ];

  // Each badge shows the real bucket size, so the list loads the whole bucket.
  const LIST_LIMIT = 1000;

  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [leads, setLeads] = useState([]);
  const [counts, setCounts] = useState({ all: 0, replies: 0, pending: 0 });
  const [loadingList, setLoadingList] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [selectedIdentity, setSelectedIdentity] = useState('ALL');
  const [backendIdentities, setBackendIdentities] = useState([]);

  const [selectedId, setSelectedId] = useState(null);
  const [thread, setThread] = useState(null);
  const [loadingThread, setLoadingThread] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef(null);
  const bottomRef = useRef(null);
  const selectedIdRef = useRef(null);
  const fetchLeadsRef = useRef(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [showSendTemplateModal, setShowSendTemplateModal] = useState(false);
  const [sendingTemplate, setSendingTemplate] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState(null);
  const [templateSearchText, setTemplateSearchText] = useState('');
  const [sendingBotGreeting, setSendingBotGreeting] = useState(false);

  const handleChatScroll = (e) => {
    const el = e.target;
    if (!el) return;
    const distanceToBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(distanceToBottom > 120);
  };

  const scrollToBottom = useCallback(() => {
    // The message box usually scrolls, but on some layouts the page itself does —
    // the sentinel at the end of the thread covers both cases.
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, []);

  // Opening a conversation must land on the NEWEST message. Scrolling the inner
  // box alone was not enough when the page is the real scroller, so the sentinel
  // at the end of the thread is scrolled into view as well.
  const scrollToLatest = useCallback(() => {
    const el = scrollRef.current;
    if (el) {
      // "scroll-smooth" on the container would animate (and can be interrupted),
      // so the jump is forced to be instant.
      const previousBehavior = el.style.scrollBehavior;
      el.style.scrollBehavior = 'auto';
      el.scrollTop = el.scrollHeight;
      el.style.scrollBehavior = previousBehavior;
    }
    bottomRef.current?.scrollIntoView({ block: 'end', behavior: 'instant' });
  }, []);

  // Fetch Unified Templates
  useEffect(() => {
    api.get('/integrations/whatsapp/templates')
      .then((res) => {
        const raw = res.data?.templates || [];
        if (Array.isArray(raw) && raw.length > 0) return raw;
        return api.get('/message-templates', { params: { type: 'whatsapp' } })
          .then((mRes) => mRes.data?.templates || mRes.data || []);
      })
      .catch(() => {
        return api.get('/message-templates', { params: { type: 'whatsapp' } })
          .then((mRes) => mRes.data?.templates || mRes.data || [])
          .catch(() => []);
      })
      .then((raw) => {
        if (Array.isArray(raw)) {
          setTemplates(raw.map((t) => parseTemplateDoc(t)).filter(Boolean));
        }
      });
  }, []);

  const fetchContacts = async () => {
    try {
      const res = await api.get('/contacts');
      setContacts(res.data?.contacts || []);
    } catch {}
  };

  // Per-tab cache: switching All ⇄ Pending repaints the rows we already have and
  // refreshes in the background, instead of blanking the list behind a spinner.
  const listCacheRef = useRef({});
  const activeKeyRef = useRef(`${tab}|${search}`);
  const listSigRef = useRef('');

  const applyListPayload = (data) => {
    const rows = data?.leads || [];
    const identities = Array.isArray(data?.existingIdentities) ? data.existingIdentities : null;
    const nextCounts = data?.counts || { all: 0, replies: 0, pending: 0 };
    // The background poller runs every 12 s: repainting identical rows wasted work
    // and could nudge the list while it was being scrolled.
    const signature = [
      rows.map((row) => `${row._id}:${row.waStatus}:${row.lastWaMessageAt || ''}`).join('|'),
      JSON.stringify(nextCounts),
      (identities || []).join(','),
    ].join('#');
    if (signature === listSigRef.current) return;
    listSigRef.current = signature;

    setLeads(rows);
    setCounts(nextCounts);
    if (identities) setBackendIdentities(identities);
  };

  const fetchLeads = async ({ silent = false } = {}) => {
    const key = `${tab}|${search}`;
    if (!silent) setLoadingList(true);
    try {
      const res = await api.get('/whatsapp-inbox', { params: { tab, search, limit: LIST_LIMIT } });
      const data = res.data || {};
      listCacheRef.current[key] = data;
      // A response for a tab the agent already left must not repaint the list.
      if (key === activeKeyRef.current) applyListPayload(data);
      // NOTE: never auto-open a conversation here. Opening a thread marks it as
      // read, so auto-selecting silently cleared the Pending badge for messages
      // nobody had looked at. The agent opens a chat by clicking it.
    } catch {} finally {
      if (!silent) setLoadingList(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  useEffect(() => {
    const key = `${tab}|${search}`;
    activeKeyRef.current = key;
    // Force the next payload to paint, even if it looks like the previous ones.
    listSigRef.current = '';
    const cached = listCacheRef.current[key];
    if (cached) {
      // Instant paint from cache, then confirm with the server quietly.
      applyListPayload(cached);
      setLoadingList(false);
      fetchLeads({ silent: true });
    } else {
      setLoadingList(true);
      fetchLeads();
    }
    const handleSync = () => {
      fetchLeads({ silent: true });
      fetchContacts();
    };
    window.addEventListener('wa_data_synced', handleSync);
    return () => window.removeEventListener('wa_data_synced', handleSync);
  }, [tab, search]);

  // Warm the other two buckets so even the FIRST switch is instant.
  useEffect(() => {
    const others = ['all', 'replies', 'pending'].filter((key) => key !== tab);
    const timer = setTimeout(async () => {
      for (const other of others) {
        const key = `${other}|${search}`;
        if (listCacheRef.current[key]) continue;
        try {
          const res = await api.get('/whatsapp-inbox', { params: { tab: other, search, limit: LIST_LIMIT } });
          listCacheRef.current[key] = res.data || {};
        } catch {}
        // The tab may have changed while this was in flight.
        if (activeKeyRef.current !== `${tab}|${search}`) return;
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [tab, search]);

  // Long-lived handlers (WebSocket, polling) must read the latest tab / search /
  // selection through refs, otherwise they keep the values from the render that
  // created them.
  useEffect(() => {
    selectedIdRef.current = selectedId;
    fetchLeadsRef.current = fetchLeads;
  });

  // Safety net so Pending / All stay accurate even when the socket drops (a
  // backend restart closes it): refresh the list and the open thread on a timer.
  useEffect(() => {
    const timer = setInterval(async () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      fetchLeadsRef.current?.({ silent: true });
      const openId = selectedIdRef.current;
      if (!openId) return;
      try {
        const res = await api.get(`/whatsapp-inbox/${openId}`);
        setThread((prev) => {
          if (!prev) return prev;
          const prevLen = (prev.thread || []).length;
          const nextLen = (res.data?.thread || []).length;
          return nextLen === prevLen ? prev : res.data;
        });
      } catch {}
    }, 12000);
    return () => clearInterval(timer);
  }, []);

  const existingIdentities = (() => {
    const seen = new Set();
    const list = [];
    (backendIdentities || []).forEach((tag) => {
      const val = String(tag || '').trim();
      const norm = val.toLowerCase();
      if (val && norm !== 'all' && norm !== 'general' && !seen.has(norm)) {
        seen.add(norm);
        list.push(val);
      }
    });
    (contacts || []).forEach((c) => {
      const val = String(c.identity || '').trim();
      const norm = val.toLowerCase();
      if (val && norm !== 'all' && norm !== 'general' && !seen.has(norm)) {
        seen.add(norm);
        list.push(val);
      }
    });
    (leads || []).forEach((l) => {
      const val = String(l.identity || l.customFields?.identity || l.customFields?.Identity || '').trim();
      const norm = val.toLowerCase();
      if (val && norm !== 'all' && norm !== 'general' && !seen.has(norm)) {
        seen.add(norm);
        list.push(val);
      }
    });
    return list;
  })();

  const getLeadIdentity = (lead) => {
    if (!lead) return '';
    if (lead.identity && String(lead.identity).toLowerCase() !== 'general') return lead.identity;
    const p10 = String(lead.phone || '').slice(-10);
    const matched = contacts.find((c) => String(c.phone || '').slice(-10) === p10);
    if (matched?.identity && String(matched.identity).toLowerCase() !== 'general') return matched.identity;
    if (lead.customFields?.identity) return lead.customFields.identity;
    if (lead.customFields?.Identity) return lead.customFields.Identity;
    return lead.identity || '';
  };

  const displayedLeads = leads.filter((lead) => {
    if (selectedIdentity === 'ALL') return true;
    const idTag = getLeadIdentity(lead);
    return idTag.toLowerCase() === selectedIdentity.toLowerCase();
  });

  // markRead is only passed when the agent deliberately opens a conversation —
  // that is the single action that clears the Pending state.
  const openThread = async (leadId, { refreshList = true, markRead = false } = {}) => {
    if (!leadId) return;
    setSelectedId(leadId);
    setLoadingThread(true);
    try {
      const res = await api.get(`/whatsapp-inbox/${leadId}`, {
        params: markRead ? { markRead: 1 } : undefined,
      });
      setThread(res.data);
      if (refreshList) {
        await fetchLeads();
      }
    } catch {
      setThread(null);
    } finally {
      setLoadingThread(false);
    }
  };

  // The chat panel (and with it the scroll box) is unmounted while
  // `loadingThread` is true, so a jump triggered only by `thread` ran while the
  // refs were still null and never repeated. Reacting to the mount as well —
  // plus a callback ref on the sentinel — guarantees the newest message wins.
  useLayoutEffect(() => {
    if (loadingThread || !thread?.thread) return undefined;
    scrollToLatest();
    const frame = requestAnimationFrame(scrollToLatest);
    const timers = [
      setTimeout(scrollToLatest, 80),
      setTimeout(scrollToLatest, 300),
      setTimeout(scrollToLatest, 800),
    ];
    return () => {
      cancelAnimationFrame(frame);
      timers.forEach(clearTimeout);
    };
  }, [thread, loadingThread, scrollToLatest]);

  // Fires the moment the sentinel is mounted (i.e. when the messages appear).
  const setBottomNode = useCallback(
    (node) => {
      bottomRef.current = node;
      if (node) scrollToLatest();
    },
    [scrollToLatest]
  );

  // Real-time WebSockets — one connection for the page lifetime with automatic
  // reconnect. The socket used to be recreated on every selection change and was
  // never revived after a backend restart, which froze the list (new messages
  // stopped showing up as Pending).
  useEffect(() => {
    const wsUrl = getWebSocketUrl();
    let socket = null;
    let closedByUs = false;
    let retry = 0;
    let reconnectTimer = null;

    const handleSocketMessage = (event) => {
      try {
        const raw = JSON.parse(event.data);
        const eventName = raw.event || raw.type;
        const payloadData = raw.payload || raw.data || {};
        const activeSelectedId = selectedIdRef.current;

        if (eventName === 'whatsapp:status_update') {
          const { leadId, messageId, status } = payloadData;
          setThread((prev) => {
            if (!prev || !prev.thread) return prev;
            if (leadId && String(prev.lead?.id || prev.lead?._id || activeSelectedId) !== String(leadId)) {
              return prev;
            }
            const updatedThread = prev.thread.map((m) => {
              if (m.metaMessageId === messageId || m._id === messageId) {
                return { ...m, deliveryStatus: status, status };
              }
              return m;
            });
            return { ...prev, thread: updatedThread };
          });
        }

        if (eventName === 'whatsapp:thread_read') {
          // An agent opened the thread — refresh the badge/counts without
          // touching the open conversation.
          fetchLeadsRef.current?.({ silent: true });
        }

        if (eventName === 'whatsapp:incoming_message') {
          const { leadId, name, phone, text, messageId, timestamp, direction, performedByName } = payloadData;
          const isInbound = !direction || direction === 'inbound';
          if (isInbound) {
            playWhatsAppRingtone();
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification(`WhatsApp from ${name || phone}`, { body: text });
            }
          }

          // Read state is NOT cleared here: an inbound message stays Pending
          // until an agent opens the chat. Only the list is refreshed so the row
          // (and the Pending counter) updates immediately.
          fetchLeadsRef.current?.({ silent: true });

          setThread((prev) => {
            if (!prev) return prev;
            const activeId = String(prev.lead?.id || prev.lead?._id || activeSelectedId);
            if (activeId !== String(leadId)) return prev;

            const newMsg = {
              _id: messageId || String(Date.now()),
              type: 'whatsapp',
              direction: direction || 'inbound',
              performedByName: performedByName || '',
              userName: performedByName || '',
              description: text,
              metaMessageId: messageId,
              createdAt: timestamp || new Date().toISOString(),
            };
            return {
              ...prev,
              withinWindow: true,
              thread: [...(prev.thread || []), newMsg],
            };
          });
        }
      } catch (err) {}
    };

    const connect = () => {
      try {
        socket = new WebSocket(wsUrl);
      } catch (err) {
        reconnectTimer = setTimeout(connect, 5000);
        return;
      }
      socket.onopen = () => {
        retry = 0;
      };
      socket.onmessage = handleSocketMessage;
      socket.onerror = () => {
        try {
          socket.close();
        } catch (err) {}
      };
      socket.onclose = () => {
        if (closedByUs) return;
        retry += 1;
        reconnectTimer = setTimeout(connect, Math.min(15000, 1000 * retry));
      };
    };

    connect();

    return () => {
      closedByUs = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (socket) socket.close();
    };
  }, []);

  const sendReply = async () => {
    if (!replyText.trim() || !selectedId || sending) return;
    setSending(true);
    try {
      await api.post(`/whatsapp-inbox/${selectedId}/reply`, { text: replyText.trim() });
      setReplyText('');
      await openThread(selectedId);
      await fetchLeads();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to send reply');
    } finally {
      setSending(false);
    }
  };

  const handleSendRealTemplate = async () => {
    if (!selectedTemplateId || !selectedId || sendingTemplate) return;
    const tmpl = templates.find((t) => t.id === selectedTemplateId);
    if (!tmpl) return;

    setSendingTemplate(true);
    try {
      await api.post(`/whatsapp-inbox/${selectedId}/reply`, {
        templateName: tmpl.shortcut || tmpl.metaTemplateName || tmpl.name,
        languageCode: tmpl.language || 'en_US',
      });
      setShowSendTemplateModal(false);
      setSelectedTemplateId(null);
      await openThread(selectedId);
      await fetchLeads();
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to dispatch Meta WhatsApp template');
    } finally {
      setSendingTemplate(false);
    }
  };

  const handleSendBotGreeting = async () => {
    if (!selectedId || sendingBotGreeting) return;
    setSendingBotGreeting(true);
    try {
      await api.post('/whatsapp-inbox/automation/send-greeting', { leadId: selectedId });
      await openThread(selectedId);
      await fetchLeads();
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to send Greeting & Courses Menu');
    } finally {
      setSendingBotGreeting(false);
    }
  };

  return (
    // The app shell renders pages inside a scrolling <main> with an auto height, so
    // "flex-1 / h-full" collapsed to the content height and the WHOLE DOCUMENT
    // scrolled — opening a chat left the view at the oldest message. Pinning the
    // inbox to the viewport (navbar is 80px) gives the list and the thread their
    // own scroll areas.
    <div
      className="flex flex-1 min-h-0 w-full bg-white relative"
      style={{ height: 'calc(100dvh - 80px)', maxHeight: 'calc(100dvh - 80px)' }}
    >
      {/* ── Left Sidebar: Leads List ────────────────────────────────────────── */}
      <div className="w-80 md:w-84 flex-shrink-0 border-r border-slate-200 bg-white flex flex-col h-full">
        {/* Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50/50">
          {TABS.map((t) => {
            const isActive = tab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => {
                  setTab(t.key);
                  setSelectedId(null);
                  setThread(null);
                }}
                className={cn(
                  'flex-1 py-3 px-2 text-xs font-semibold text-center border-b-2 transition-all',
                  isActive
                    ? 'border-blue-600 text-blue-600 bg-white'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                )}
              >
                {t.label} ({counts[t.key] ?? 0})
              </button>
            );
          })}
        </div>

        {/* Search & Identity Filter */}
        <div className="p-3 border-b border-slate-200 flex flex-col gap-2.5 bg-white">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search leads..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 outline-none focus:border-blue-500 focus:bg-white transition-all"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-[11px]">
            <span className="text-slate-400 font-semibold uppercase text-[10px] tracking-wider shrink-0 mr-1">
              Tag:
            </span>
            <button
              onClick={() => setSelectedIdentity('ALL')}
              className={cn(
                'px-2.5 py-1 rounded-md shrink-0 font-medium transition-colors',
                selectedIdentity === 'ALL'
                  ? 'bg-blue-600 text-white font-semibold'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              )}
            >
              All
            </button>
            {existingIdentities.map((idName) => {
              const isSelected = selectedIdentity.toLowerCase() === idName.toLowerCase();
              return (
                <button
                  key={idName}
                  onClick={() => setSelectedIdentity(idName)}
                  className={cn(
                    'px-2.5 py-1 rounded-md shrink-0 font-medium transition-colors',
                    isSelected
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  )}
                >
                  {idName}
                </button>
              );
            })}
          </div>
        </div>

        {/* Leads Scroll Area */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {loadingList && displayedLeads.length === 0 && (
            <div className="p-8 text-center text-xs text-slate-400">Loading leads...</div>
          )}
          {!loadingList && displayedLeads.length === 0 && (
            <div className="p-8 text-center text-xs text-slate-400">
              {selectedIdentity !== 'ALL'
                ? `No leads found for "${selectedIdentity}".`
                : tab === 'pending'
                  ? 'No new messages waiting.'
                  : tab === 'replies'
                    ? 'No replies yet.'
                    : 'No blasted contacts.'}
            </div>
          )}
          {displayedLeads.map((lead) => {
              const isSelected = selectedId === lead._id;
              const identity = getLeadIdentity(lead);
              const initials = (lead.name || lead.phone || 'L').charAt(0).toUpperCase();

              // A thread is "new" until somebody opens it, but it stays in Pending
              // until somebody actually replies — so the customer's message is never
              // lost just because the chat was read.
              const isPending = lead.waStatus === 'pending';
              const inboundAt = lead.lastWaInboundAt ? new Date(lead.lastWaInboundAt).getTime() : 0;
              const readAt = lead.waLastReadAt ? new Date(lead.waLastReadAt).getTime() : 0;
              const isUnread = isPending && inboundAt > readAt;
              const isReplied = !isPending && Boolean(lead.lastWaAgentReplyAt);
              // What the CUSTOMER wrote is always on the row, even in Replies.
              const preview = lead.lastWaInboundPreview || lead.lastWaMessagePreview || 'No messages yet';

              return (
                <div
                  key={lead._id}
                  onClick={() => openThread(lead._id, { markRead: true })}
                  className={cn(
                    'p-3 cursor-pointer transition-all flex items-start gap-3 border-l-4',
                    isSelected
                      ? 'bg-blue-50/70 border-blue-600'
                      : 'border-transparent hover:bg-slate-50'
                  )}
                >
                  <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                    {initials}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {lead.name || lead.phone}
                      </span>
                      <span
                        title={isPending ? (isUnread ? 'New message' : 'Awaiting reply') : isReplied ? 'Replied' : 'Blasted'}
                        className={cn(
                          'w-2 h-2 rounded-full shrink-0',
                          isUnread
                            ? 'bg-amber-500'
                            : isPending
                              ? 'bg-amber-300'
                              : isReplied
                                ? 'bg-emerald-500'
                                : 'bg-slate-300'
                        )}
                      />
                    </div>

                    <div className="flex items-center gap-1.5 mb-1">
                      {identity && (
                        <span className="text-[10px] font-medium bg-blue-50 text-blue-700 border border-blue-200/60 rounded px-1.5 py-0.2 shrink-0">
                          {identity}
                        </span>
                      )}
                      <span className="text-[11px] text-slate-400 font-mono truncate">
                        {lead.phone}
                      </span>
                      {isPending && (
                        <span
                          className={cn(
                            'text-[10px] font-semibold rounded px-1.5 py-0.2 shrink-0 border',
                            isUnread
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-slate-50 text-slate-500 border-slate-200'
                          )}
                        >
                          {isUnread ? 'New' : 'Awaiting reply'}
                        </span>
                      )}
                      {isReplied && (
                        <span className="text-[10px] font-semibold rounded px-1.5 py-0.2 shrink-0 border bg-emerald-50 text-emerald-700 border-emerald-200">
                          Replied
                        </span>
                      )}
                      {lead.lastWaMessageAt && (
                        <span
                          className={cn(
                            'ml-auto text-[10px] shrink-0 tabular-nums',
                            isUnread ? 'text-amber-600 font-semibold' : isReplied ? 'text-emerald-600' : 'text-slate-400'
                          )}
                        >
                          {getListTimeLabel(lead.lastWaMessageAt)}
                        </span>
                      )}
                    </div>

                    <div
                      className={cn(
                        'text-[11px] truncate',
                        isUnread ? 'text-slate-900 font-semibold' : 'text-slate-500'
                      )}
                      title={preview}
                    >
                      {preview}
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      {/* ── Right: Clean White Chatting Session ───────────────────────────── */}
      <div className="flex-1 flex flex-col h-full bg-white relative min-w-0 overflow-hidden">
        {!selectedId && (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-white">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 mb-3 shadow-xs">
              <MessageSquare className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800 mb-1">No Conversation Selected</h3>
            <p className="text-xs text-slate-400 max-w-xs">
              Choose a contact from the left list to start live chatting and dispatch WhatsApp templates.
            </p>
          </div>
        )}

        {selectedId && loadingThread && (
          <div className="flex-1 flex items-center justify-center text-xs text-slate-400 bg-white">
            Loading messages...
          </div>
        )}

        {selectedId && !loadingThread && thread && (
          <div className="flex-1 flex flex-col h-full min-h-0 min-w-0 bg-white">
            {/* Header */}
            <div className="px-5 py-3 border-b border-slate-200/90 flex items-center justify-between bg-white z-10 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shadow-xs">
                  {(thread.lead.name || thread.lead.phone || 'L').charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 leading-none">
                      {thread.lead.name || thread.lead.phone}
                    </span>
                    {getLeadIdentity(thread.lead) && (
                      <span className="text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 rounded px-1.5 py-0.5 leading-none">
                        {getLeadIdentity(thread.lead)}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                    {thread.lead.phone}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                {thread.awaitingReply && (
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full border bg-amber-50 text-amber-700 border-amber-200 hidden sm:inline-flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    Awaiting reply
                  </span>
                )}
                <span
                  className={cn(
                    'text-[11px] font-medium px-2 py-0.5 rounded-full border hidden sm:inline-flex items-center gap-1',
                    thread.withinWindow
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  )}
                >
                  <span className={cn('w-1.5 h-1.5 rounded-full', thread.withinWindow ? 'bg-emerald-500' : 'bg-amber-500')} />
                  {thread.withinWindow ? '24h Active' : 'Window Expired'}
                </span>

                <a
                  href={`tel:${thread.lead.phone}`}
                  title="Direct Call"
                  className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-blue-600 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                </a>

                <a
                  href={`https://wa.me/${String(thread.lead.phone).replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  title="Open WhatsApp Web"
                  className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-emerald-600 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <button
                  type="button"
                  onClick={handleSendBotGreeting}
                  disabled={sendingBotGreeting}
                  title="Send Automated Greeting & Courses Menu"
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors flex items-center gap-1 disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{sendingBotGreeting ? 'Sending...' : 'Courses Bot'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowSendTemplateModal(true)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors flex items-center gap-1"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Template</span>
                </button>
              </div>
            </div>

            {/* Scrollable Message History Area — Bounded Decreased Width & White Background */}
            <div
              ref={scrollRef}
              onScroll={handleChatScroll}
              className="flex-1 min-h-0 overflow-y-auto bg-white p-4 scroll-smooth"
            >
              <div className="w-full max-w-2xl mx-auto flex flex-col gap-3">
                {thread.thread.length === 0 && (
                  <div className="text-center py-12">
                    <p className="text-xs text-slate-400">
                      No messages in this chat yet. Send a greeting or template below.
                    </p>
                  </div>
                )}

                {(() => {
                  let lastDate = null;
                  return (thread.thread || []).map((m, i) => {
                    const isInbound = m.direction === 'inbound';
                    const currentDateLabel = getDateLabel(m.createdAt);
                    const showDateHeader = currentDateLabel && currentDateLabel !== lastDate;
                    if (showDateHeader) {
                      lastDate = currentDateLabel;
                    }

                    const isTemplate =
                      m.description?.startsWith('[Template:') ||
                      m.description?.startsWith('@') ||
                      m.isTemplate ||
                      m.type === 'template' ||
                      Boolean(m.templateName) ||
                      Boolean(m.templateId);

                    return (
                      <React.Fragment key={m._id || i}>
                        {showDateHeader && (
                          <div className="flex justify-center my-3">
                            <span className="text-[11px] font-medium text-slate-500 bg-slate-100 border border-slate-200/60 px-3 py-0.5 rounded-full shadow-2xs">
                              {currentDateLabel}
                            </span>
                          </div>
                        )}

                        <motion.div
                          initial={{ opacity: 0, y: 8, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ duration: 0.2 }}
                          className={cn('flex w-full', isInbound ? 'justify-start' : 'justify-end')}
                        >
                          <div className={cn('flex items-end gap-2 max-w-[80%]', !isInbound && 'flex-row-reverse')}>
                            {isInbound && (
                              <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-bold text-[10px] flex items-center justify-center shrink-0 shadow-2xs">
                                {(thread.lead.name || 'C').charAt(0).toUpperCase()}
                              </div>
                            )}

                            <div className="flex flex-col">
                              {/* Employee who sent the message/template */}
                              {!isInbound && (m.performedByName || m.performedBy?.name || m.userName || user?.name) && (
                                <div className="text-[10px] font-semibold text-slate-400 mb-0.5 text-right flex items-center justify-end gap-1">
                                  <span>Sent by:</span>
                                  <span className="text-slate-600 font-bold">{m.performedByName || m.performedBy?.name || m.userName || user?.name}</span>
                                </div>
                              )}

                              <div
                                className={cn(
                                  'text-xs leading-relaxed transition-all',
                                  isTemplate
                                    ? 'bg-transparent border-0 shadow-none p-0'
                                    : isInbound
                                    ? 'rounded-2xl rounded-tl-sm border border-slate-200 bg-slate-50 text-slate-900 px-3.5 py-2 shadow-xs'
                                    : 'rounded-2xl rounded-tr-sm bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-3.5 py-2 shadow-xs'
                                )}
                              >
                                {isTemplate ? (
                                  <RichTemplateMessageCard message={m} templates={templates} leadName={thread.lead.name} />
                                ) : (
                                  <div className="whitespace-pre-wrap break-words">{m.description}</div>
                                )}

                                <div
                                  className={cn(
                                    'text-[10px] mt-1 flex items-center justify-end gap-1',
                                    isTemplate || isInbound ? 'text-slate-400' : 'text-blue-100'
                                  )}
                                >
                                  <span>
                                    {new Date(m.createdAt).toLocaleTimeString('en-IN', {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </span>
                                  {!isInbound && (
                                    <MessageTicks status={m.deliveryStatus || m.status || 'sent'} />
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      </React.Fragment>
                    );
                  });
                })()}
                {/* Sentinel: scrolling this into view always lands on the newest message */}
                <div ref={setBottomNode} className="h-px w-full shrink-0" aria-hidden="true" />
              </div>
            </div>

            {/* Floating Scroll to Bottom */}
            {showScrollBottom && (
              <button
                type="button"
                onClick={scrollToBottom}
                className="absolute right-6 bottom-20 w-9 h-9 rounded-full bg-white text-blue-600 border border-slate-200 shadow-lg flex items-center justify-center hover:bg-slate-50 transition-all z-20"
                title="Scroll to bottom"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            )}

            {/* Input Area — Modeled directly on ChatMessages */}
            <div className="border-t border-slate-200 p-3 bg-white z-10 shrink-0">
              <div className="w-full max-w-2xl mx-auto">
                {thread.withinWindow ? (
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 focus-within:border-blue-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-100 transition-all">
                    <button
                      type="button"
                      onClick={() => setShowSendTemplateModal(true)}
                      className="px-2 py-1 rounded-lg text-xs font-semibold text-blue-600 hover:bg-blue-50 transition-colors shrink-0 flex items-center gap-1"
                      title="Select Meta Template"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Template</span>
                    </button>

                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          sendReply();
                        }
                      }}
                      placeholder="Type a message..."
                      className="flex-1 bg-transparent text-xs text-slate-900 outline-none placeholder:text-slate-400"
                    />

                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={sendReply}
                      disabled={sending || !replyText.trim()}
                      className={cn(
                        'w-8 h-8 rounded-lg flex items-center justify-center transition-colors shrink-0',
                        sending || !replyText.trim()
                          ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                          : 'bg-blue-600 text-white hover:bg-blue-700 shadow-xs'
                      )}
                    >
                      <Send className="w-3.5 h-3.5" />
                    </motion.button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
                    <div>
                      <div className="text-xs font-bold text-amber-900">24-Hour Session Closed</div>
                      <div className="text-[11px] text-amber-700">
                        To message this customer, send a pre-approved Meta WhatsApp template.
                      </div>
                    </div>
                    <button
                      onClick={() => setShowSendTemplateModal(true)}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 transition-colors shrink-0 flex items-center gap-1.5 shadow-xs"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Select Template</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Meta WhatsApp Template Selection Modal ───────────────────────── */}
      {showSendTemplateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Select Meta Template</h3>
                <p className="text-[11px] text-slate-500">
                  Sends directly to +91 {thread?.lead?.phone} via official WhatsApp API
                </p>
              </div>
              <button
                onClick={() => {
                  setShowSendTemplateModal(false);
                  setSelectedTemplateId(null);
                  setTemplateSearchText('');
                }}
                className="p-1 rounded-lg hover:bg-slate-200 text-slate-500 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 border-b border-slate-100 bg-white">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                <input
                  value={templateSearchText}
                  onChange={(e) => setTemplateSearchText(e.target.value)}
                  placeholder="Search template name or text..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2.5">
              {templates
                .filter(
                  (t) =>
                    (t.name || t.shortcut || '').toLowerCase().includes(templateSearchText.toLowerCase()) ||
                    (t.body || '').toLowerCase().includes(templateSearchText.toLowerCase())
                )
                .map((tmpl) => {
                  const isSelected = selectedTemplateId === tmpl.id;
                  return (
                    <div
                      key={tmpl.id}
                      onClick={() => setSelectedTemplateId(tmpl.id)}
                      className={cn(
                        'p-3 rounded-xl border cursor-pointer transition-all',
                        isSelected
                          ? 'border-blue-600 bg-blue-50/60 shadow-xs'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      )}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-slate-900">{tmpl.shortcut || tmpl.name}</span>
                        <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded px-1.5 py-0.2">
                          {tmpl.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                        {tmpl.body}
                      </p>
                    </div>
                  );
                })}
            </div>

            <div className="p-3 border-t border-slate-200 flex items-center justify-end gap-2 bg-slate-50/50">
              <button
                onClick={() => {
                  setShowSendTemplateModal(false);
                  setSelectedTemplateId(null);
                  setTemplateSearchText('');
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleSendRealTemplate}
                disabled={!selectedTemplateId || sendingTemplate}
                className={cn(
                  'px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5',
                  !selectedTemplateId || sendingTemplate
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700 shadow-xs'
                )}
              >
                <Send className="w-3.5 h-3.5" />
                <span>{sendingTemplate ? 'Sending...' : 'Send Message'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Add Template Form ──────────────────────────────────────────────────────────
function AddTemplateForm({ onCancel, onSave, integrationId }) {
  const [name, setName] = useState('');
  const [type, setType] = useState('Marketing');
  const [language, setLanguage] = useState('English');
  const [headerType, setHeaderType] = useState('Text');
  const [headerText, setHeaderText] = useState('');
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);
  const [message, setMessage] = useState('');
  const [footer, setFooter] = useState('');
  const [buttons, setButtons] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');
  const fileRef = useRef(null);

  const addButton = (btnType) => {
    if (buttons.length >= 3) return;
    setButtons((p) => [...p, { type: btnType, text: '', value: '' }]);
  };
  const removeButton = (i) => setButtons((p) => p.filter((_, idx) => idx !== i));
  const updateButton = (i, field, val) =>
    setButtons((p) => p.map((b, idx) => (idx === i ? { ...b, [field]: val } : b)));

  const handleMedia = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setMediaFile(f);
    const reader = new FileReader();
    reader.onload = (ev) => setMediaPreview(ev.target.result);
    reader.readAsDataURL(f);
  };

  const handleSubmit = async () => {
    if (!name.trim()) return setSubmitError('Template name is required.');
    if (!message.trim()) return setSubmitError('Message body is required.');
    setSubmitError('');
    setSubmitSuccess('');
    setSubmitting(true);
    try {
      const endpoint = integrationId
        ? `/integrations/${integrationId}/whatsapp/templates`
        : '/integrations/whatsapp/templates';
      const res = await api.post(endpoint, {
        name,
        category: type,
        language,
        headerType,
        headerText,
        mediaBase64: mediaPreview,
        mediaMimeType: mediaFile?.type || 'image/png',
        message,
        footer,
        buttons,
      });
      setSubmitSuccess(`Template submitted to Meta! Status: ${res.data.status || 'PENDING'}`);
      onSave();
    } catch (err) {
      setSubmitError(err.response?.data?.message || err.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 max-w-2xl mx-auto">
      <div className="mb-6">
        <h2 className="text-lg font-bold text-slate-900">Create Meta WhatsApp Template</h2>
        <p className="text-xs text-slate-500">
          Templates are submitted to Meta for verification and pre-approval.
        </p>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-1">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Template Name <span className="text-red-500">*</span>
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. welcome_offer"
              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-blue-500"
            >
              <option>Marketing</option>
              <option>Utility</option>
              <option>Authentication</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Language</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-blue-500"
            >
              <option>English</option>
              <option>Hindi</option>
              <option>Telugu</option>
              <option>Tamil</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Header Type</label>
          <select
            value={headerType}
            onChange={(e) => {
              setHeaderType(e.target.value);
              setMediaFile(null);
              setMediaPreview(null);
            }}
            className="w-full sm:w-64 px-3 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-blue-500"
          >
            <option value="Text">Text</option>
            <option value="Media">Media (Image/Video)</option>
            <option value="None">None</option>
          </select>
        </div>

        {headerType === 'Text' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Header Text</label>
            <input
              value={headerText}
              onChange={(e) => setHeaderText(e.target.value)}
              maxLength={60}
              placeholder="Short catchy header"
              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-blue-500"
            />
          </div>
        )}

        {headerType === 'Media' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Upload Media</label>
            <div
              onClick={() => fileRef.current?.click()}
              className="border-2 border-dashed border-slate-200 rounded-xl p-4 text-center cursor-pointer hover:bg-slate-50 transition-colors"
            >
              {mediaPreview ? (
                <div className="flex items-center justify-center gap-3">
                  <img src={mediaPreview} alt="preview" className="h-16 w-24 object-cover rounded-md" />
                  <span className="text-xs text-slate-600">{mediaFile?.name}</span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1 text-slate-500">
                  <UploadCloud className="w-6 h-6 text-slate-400" />
                  <span className="text-xs font-medium">Click to upload media</span>
                </div>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*,video/*" className="hidden" onChange={handleMedia} />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Message Body <span className="text-red-500">*</span>
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={4}
            placeholder="Hi {{1}}, welcome to our platform!"
            className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Footer Text</label>
          <input
            value={footer}
            onChange={(e) => setFooter(e.target.value)}
            maxLength={60}
            placeholder="Optional footer text"
            className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Buttons</label>
          <div className="flex gap-2 mb-2">
            {['Quick Reply', 'Phone Number', 'URL'].map((b) => (
              <button
                key={b}
                type="button"
                disabled={buttons.length >= 3}
                onClick={() => addButton(b)}
                className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-50"
              >
                + {b}
              </button>
            ))}
          </div>

          {buttons.map((btn, i) => (
            <div key={i} className="flex gap-2 items-center mb-2 bg-slate-50 p-2 rounded-lg">
              <span className="text-[11px] font-bold text-slate-600 min-w-20">{btn.type}</span>
              <input
                placeholder="Button Label"
                value={btn.text}
                onChange={(e) => updateButton(i, 'text', e.target.value)}
                className="flex-1 px-2 py-1 text-xs border border-slate-200 rounded bg-white"
              />
              {btn.type !== 'Quick Reply' && (
                <input
                  placeholder={btn.type === 'URL' ? 'https://...' : '+91...'}
                  value={btn.value}
                  onChange={(e) => updateButton(i, 'value', e.target.value)}
                  className="flex-1 px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                />
              )}
              <button
                type="button"
                onClick={() => removeButton(i)}
                className="text-red-500 hover:text-red-700 px-1 text-sm font-bold"
              >
                ✕
              </button>
            </div>
          ))}
        </div>

        {submitError && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-xs">
            {submitError}
          </div>
        )}
        {submitSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-xs">
            {submitSuccess}
          </div>
        )}

        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="px-5 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit to Meta'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Templates Tab ─────────────────────────────────────────────────────────────
function TemplatesTab() {
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [previewId, setPreviewId] = useState(null);
  const [integrationId, setIntegrationId] = useState(null);

  const loadTemplates = useCallback(() => {
    setLoading(true);
    api.get('/integrations/whatsapp/templates')
      .then((res) => {
        const raw = res.data?.templates || [];
        if (Array.isArray(raw) && raw.length > 0) return raw;
        return api.get('/message-templates', { params: { type: 'whatsapp' } })
          .then((mRes) => mRes.data?.templates || mRes.data || []);
      })
      .catch(() => {
        return api.get('/message-templates', { params: { type: 'whatsapp' } })
          .then((mRes) => mRes.data?.templates || mRes.data || [])
          .catch(() => []);
      })
      .then((raw) => {
        const mapped = (raw || []).map((t) => parseTemplateDoc(t)).filter(Boolean);
        setTemplates(mapped);
        if (mapped.length > 0) {
          setPreviewId((prev) => (prev && mapped.some((m) => m.id === prev) ? prev : mapped[0].id));
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    api.get('/integrations')
      .then((res) => {
        const integrations = res.data?.integrations || [];
        const wa = integrations.find((i) => i.type === 'whatsapp_cloud' && i.status === 'active');
        if (wa) setIntegrationId(wa._id);
      })
      .catch(() => {});
    loadTemplates();
  }, [loadTemplates]);

  const syncWithMeta = async () => {
    setSyncing(true);
    try {
      const endpoint = integrationId
        ? `/integrations/${integrationId}/whatsapp/templates/sync`
        : '/integrations/whatsapp/templates/sync';
      await api.post(endpoint);
      loadTemplates();
    } catch {} finally {
      setSyncing(false);
    }
  };

  const filtered = templates.filter(
    (t) =>
      (t.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (t.category || '').toLowerCase().includes(search.toLowerCase())
  );

  const selectedTemplate = templates.find((t) => t.id === previewId);

  if (creating) {
    return (
      <AddTemplateForm
        integrationId={integrationId}
        onCancel={() => setCreating(false)}
        onSave={() => {
          setCreating(false);
          loadTemplates();
        }}
      />
    );
  }

  return (
    <div className="flex flex-1 min-h-0 h-full bg-white">
      {/* Templates List */}
      <div className="w-80 md:w-88 border-r border-slate-200 flex flex-col h-full bg-white shrink-0">
        <div className="p-4 border-b border-slate-200">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-900">{templates.length} Templates</h2>
            <div className="flex items-center gap-1.5">
              <button
                onClick={syncWithMeta}
                disabled={syncing}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold"
                title="Sync from Meta"
              >
                <RefreshCw className={cn('w-3.5 h-3.5', syncing && 'animate-spin')} />
              </button>
              <button
                onClick={() => setCreating(true)}
                className="px-2.5 py-1 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create</span>
              </button>
            </div>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search templates..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {loading && <div className="p-8 text-center text-xs text-slate-400">Loading templates...</div>}
          {!loading && filtered.length === 0 && (
            <div className="p-8 text-center text-xs text-slate-400">No templates found.</div>
          )}
          {!loading &&
            filtered.map((t) => {
              const isSelected = previewId === t.id;
              return (
                <div
                  key={t.id}
                  onClick={() => setPreviewId(t.id)}
                  className={cn(
                    'p-3 cursor-pointer transition-all border-l-4',
                    isSelected
                      ? 'bg-blue-50/70 border-blue-600'
                      : 'border-transparent hover:bg-slate-50'
                  )}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-slate-900 truncate">{t.name}</span>
                    <span
                      className={cn(
                        'text-[10px] font-semibold px-1.5 py-0.2 rounded',
                        t.status === 'APPROVED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : t.status === 'PENDING'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-red-50 text-red-700'
                      )}
                    >
                      {t.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 line-clamp-1">{t.body}</div>
                </div>
              );
            })}
        </div>
      </div>

      {/* Template Detail View */}
      <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
        {selectedTemplate ? (
          <div className="max-w-2xl mx-auto space-y-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">{selectedTemplate.name}</h3>
                <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                  <span className="font-semibold text-blue-600 uppercase text-[10px]">
                    {selectedTemplate.category}
                  </span>
                  <span>•</span>
                  <span>Language: {selectedTemplate.language}</span>
                  <span>•</span>
                  <span className="font-medium text-emerald-600">{selectedTemplate.status}</span>
                </div>
              </div>

              <button
                onClick={async () => {
                  if (window.confirm(`Delete template "${selectedTemplate.name}"?`)) {
                    try {
                      await api.delete(`/message-templates/${selectedTemplate.id}`);
                      loadTemplates();
                    } catch (err) {
                      alert('Failed to delete template');
                    }
                  }
                }}
                className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                title="Delete Template"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {/* Template Card Render */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                Message Preview
              </h4>
              <div className="max-w-md mx-auto">
                <RichTemplateMessageCard
                  message={{
                    description: `[Template: ${selectedTemplate.name}]`,
                    templateId: selectedTemplate.id,
                  }}
                  templates={[selectedTemplate]}
                  leadName="Customer Name"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center text-xs text-slate-400">
            Select a template from the list to preview details.
          </div>
        )}
      </div>
    </div>
  );
}

// ── Automation Tab (Auto-Greeting & Courses Bot) ───────────────────────────────
function AutomationTab() {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [selectedCourseIdx, setSelectedCourseIdx] = useState(0);
  const [testPhone, setTestPhone] = useState('');
  const [sendingTest, setSendingTest] = useState(false);
  const [testResult, setTestResult] = useState('');

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/whatsapp-inbox/automation/config');
      if (res.data?.config) {
        setConfig(res.data.config);
      }
    } catch (err) {
      console.error('Failed to load WhatsApp automation config:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const handleSave = async () => {
    if (!config) return;
    setSaving(true);
    setSaveMessage('');
    try {
      const res = await api.put('/whatsapp-inbox/automation/config', config);
      if (res.data?.config) setConfig(res.data.config);
      setSaveMessage('✅ WhatsApp Greeting & Courses Automation saved!');
      setTimeout(() => setSaveMessage(''), 4000);
    } catch (err) {
      setSaveMessage('❌ ' + (err.response?.data?.message || 'Failed to save configuration'));
    } finally {
      setSaving(false);
    }
  };

  const handleSendTestGreeting = async () => {
    const cleanPhone = String(testPhone || '').replace(/\D/g, '').slice(-10);
    if (cleanPhone.length !== 10) {
      setTestResult('❌ Enter a valid 10-digit WhatsApp number');
      return;
    }
    setSendingTest(true);
    setTestResult('');
    try {
      const res = await api.post('/whatsapp-inbox/automation/send-greeting', { phone: cleanPhone });
      setTestResult('✅ ' + (res.data?.message || 'Greeting & Courses Menu sent!'));
      setTimeout(() => setTestResult(''), 5000);
    } catch (err) {
      setTestResult('❌ ' + (err.response?.data?.message || 'Failed to send test message'));
    } finally {
      setSendingTest(false);
    }
  };

  const updateCourseField = (idx, field, value) => {
    setConfig((prev) => {
      if (!prev) return prev;
      const updated = [...(prev.courses || [])];
      updated[idx] = { ...updated[idx], [field]: value };
      if (field === 'name' && (!updated[idx].shortTitle || updated[idx].shortTitle === prev.courses[idx]?.name?.slice(0, 24))) {
        updated[idx].shortTitle = String(value).slice(0, 24);
      }
      return { ...prev, courses: updated };
    });
  };

  const addCourse = () => {
    setConfig((prev) => {
      if (!prev) return prev;
      const current = prev.courses || [];
      if (current.length >= 10) {
        alert('Meta WhatsApp Interactive List supports up to 10 courses maximum.');
        return prev;
      }
      const next = [
        ...current,
        {
          id: `course_custom_${Date.now()}`,
          name: 'New IT Course',
          shortTitle: 'New IT Course',
          duration: '4 Months',
          fee: '₹25,000',
          mode: 'Online & Offline (Classroom)',
          highlights: '100% Practical Training, Real-Time Projects & Placement Assistance.',
        },
      ];
      setSelectedCourseIdx(next.length - 1);
      return { ...prev, courses: next };
    });
  };

  const removeCourse = (idx) => {
    setConfig((prev) => {
      if (!prev) return prev;
      const updated = (prev.courses || []).filter((_, i) => i !== idx);
      setSelectedCourseIdx((s) => Math.max(0, Math.min(s, updated.length - 1)));
      return { ...prev, courses: updated };
    });
  };

  if (loading || !config) {
    return (
      <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
        Loading WhatsApp Automation settings...
      </div>
    );
  }

  const courses = config.courses || [];
  const previewCourse = courses[selectedCourseIdx] || courses[0];

  return (
    <div className="flex flex-1 min-h-0 h-full bg-slate-50/40 overflow-hidden flex-col lg:flex-row">
      {/* Left Column: Configuration Form */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 border-r border-slate-200 bg-white">
        {/* Top Banner & Master Toggle */}
        <div className="p-4 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-emerald-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">
                  WhatsApp Greeting & Courses Bot Automation
                </h2>
                <span
                  className={cn(
                    'text-[10px] font-bold px-2 py-0.5 rounded-full uppercase',
                    config.enabled
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : 'bg-slate-200 text-slate-600'
                  )}
                >
                  {config.enabled ? 'Active' : 'Paused'}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Automatically greets students when they message your Meta WhatsApp number and sends an interactive Courses Menu with Syllabus, Fees & Free Demo booking.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <label className="inline-flex items-center cursor-pointer gap-2">
              <input
                type="checkbox"
                checked={Boolean(config.enabled)}
                onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all relative peer-checked:bg-emerald-600" />
              <span className="text-xs font-bold text-slate-800">
                {config.enabled ? 'Bot Enabled' : 'Bot Disabled'}
              </span>
            </label>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors shadow-xs disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>

        {saveMessage && (
          <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
            {saveMessage}
          </div>
        )}

        {/* Greeting Message Settings */}
        <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              1. Welcome Greeting Message Settings
            </h3>
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={config.replyToAllFirstMessages !== false}
                onChange={(e) => setConfig({ ...config, replyToAllFirstMessages: e.target.checked })}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Auto-greet on any first inbound message + keywords (Hi, Hello, Courses, Fees)</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Greeting Header (Max 60 chars)
              </label>
              <input
                value={config.greetingHeader || ''}
                maxLength={60}
                onChange={(e) => setConfig({ ...config, greetingHeader: e.target.value })}
                className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-blue-500"
                placeholder="👋 Welcome to AOTMS!"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Courses Button Text (Max 20 chars)
              </label>
              <input
                value={config.listButtonLabel || ''}
                maxLength={20}
                onChange={(e) => setConfig({ ...config, listButtonLabel: e.target.value })}
                className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-blue-500"
                placeholder="📚 View Courses"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Counsellor Helpline Number
              </label>
              <input
                value={config.counsellorPhone || ''}
                onChange={(e) => setConfig({ ...config, counsellorPhone: e.target.value })}
                className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-blue-500"
                placeholder="+91 80199 42233"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Greeting Message Body <span className="text-slate-400 font-normal">(Use {'{{name}}'} for student name)</span>
            </label>
            <textarea
              rows={5}
              value={config.greetingBody || ''}
              onChange={(e) => setConfig({ ...config, greetingBody: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg outline-none focus:border-blue-500 leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Footer Text (Max 60 chars)
            </label>
            <input
              value={config.greetingFooter || ''}
              maxLength={60}
              onChange={(e) => setConfig({ ...config, greetingFooter: e.target.value })}
              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Courses Catalog Manager */}
        <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                2. Courses Menu & Auto-Reply Details ({courses.length}/10 Courses)
              </h3>
              <p className="text-[11px] text-slate-500">
                When a student selects a course from the WhatsApp menu, the bot automatically replies with these details + Book Free Demo button.
              </p>
            </div>
            <button
              type="button"
              onClick={addCourse}
              className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold hover:bg-blue-100 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Course</span>
            </button>
          </div>

          {/* Course Pills Selector */}
          <div className="flex flex-wrap gap-1.5">
            {courses.map((c, idx) => (
              <button
                key={c.id || idx}
                type="button"
                onClick={() => setSelectedCourseIdx(idx)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all flex items-center gap-1.5',
                  selectedCourseIdx === idx
                    ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                )}
              >
                <span>{idx + 1}. {c.shortTitle || c.name}</span>
              </button>
            ))}
          </div>

          {/* Active Course Editor */}
          {previewCourse && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-700">
                  Editing Course #{selectedCourseIdx + 1}: {previewCourse.name}
                </span>
                {courses.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeCourse(selectedCourseIdx)}
                    className="text-xs font-semibold text-red-600 hover:text-red-700 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Full Course Name
                  </label>
                  <input
                    value={previewCourse.name || ''}
                    onChange={(e) => updateCourseField(selectedCourseIdx, 'name', e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    WhatsApp Menu Row Title (Max 24 chars)
                  </label>
                  <input
                    value={previewCourse.shortTitle || ''}
                    maxLength={24}
                    onChange={(e) => updateCourseField(selectedCourseIdx, 'shortTitle', e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Duration
                  </label>
                  <input
                    value={previewCourse.duration || ''}
                    onChange={(e) => updateCourseField(selectedCourseIdx, 'duration', e.target.value)}
                    placeholder="e.g. 4 Months"
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Course Fee
                  </label>
                  <input
                    value={previewCourse.fee || ''}
                    onChange={(e) => updateCourseField(selectedCourseIdx, 'fee', e.target.value)}
                    placeholder="e.g. ₹25,000"
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Training Mode
                  </label>
                  <input
                    value={previewCourse.mode || ''}
                    onChange={(e) => updateCourseField(selectedCourseIdx, 'mode', e.target.value)}
                    placeholder="Online & Offline"
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Key Syllabus & Highlights
                </label>
                <textarea
                  rows={2}
                  value={previewCourse.highlights || ''}
                  onChange={(e) => updateCourseField(selectedCourseIdx, 'highlights', e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-blue-500"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Live WhatsApp Bot Preview & Instant Test Sender */}
      <div className="w-full lg:w-96 bg-slate-100/80 p-4 sm:p-5 flex flex-col gap-4 overflow-y-auto shrink-0">
        {/* Quick Test Box */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-2.5">
          <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <Send className="w-3.5 h-3.5 text-blue-600" />
            <span>Test Greeting & Courses Bot Now</span>
          </h4>
          <p className="text-[11px] text-slate-500">
            Send the interactive Greeting & Courses Menu directly to any WhatsApp number:
          </p>
          <div className="flex gap-2">
            <input
              value={testPhone}
              onChange={(e) => setTestPhone(e.target.value)}
              placeholder="Enter 10-digit mobile..."
              className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-blue-500"
            />
            <button
              type="button"
              onClick={handleSendTestGreeting}
              disabled={sendingTest}
              className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 disabled:opacity-50 shrink-0"
            >
              {sendingTest ? 'Sending...' : 'Send Test'}
            </button>
          </div>
          {testResult && (
            <div className="text-[11px] font-semibold text-slate-700 bg-slate-50 p-2 rounded-lg border border-slate-200">
              {testResult}
            </div>
          )}
        </div>

        {/* Live Mobile WhatsApp Simulation Preview */}
        <div className="bg-[#efeae2] rounded-2xl border border-slate-300 shadow-sm overflow-hidden flex flex-col">
          <div className="bg-[#075e54] text-white px-4 py-2.5 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-emerald-500 text-white font-bold text-xs flex items-center justify-center">
              A
            </div>
            <div>
              <div className="text-xs font-bold leading-tight">Academy of Tech Masters</div>
              <div className="text-[10px] text-emerald-100">Official Business Account • Automated</div>
            </div>
          </div>

          <div className="p-3 space-y-3 text-xs">
            {/* Simulated Student Inbound */}
            <div className="flex justify-start">
              <div className="bg-white rounded-xl rounded-tl-none px-3 py-1.5 shadow-2xs text-slate-800 max-w-[75%]">
                Hi, I want course details
              </div>
            </div>

            {/* Simulated Bot Greeting + List */}
            <div className="flex justify-end">
              <div className="bg-[#d9fdd3] rounded-xl rounded-tr-none p-3 shadow-2xs text-slate-900 max-w-[92%] space-y-1.5">
                <div className="font-bold text-slate-900">{config.greetingHeader}</div>
                <div className="whitespace-pre-wrap text-[11px] leading-relaxed text-slate-800">
                  {(config.greetingBody || '').replace(/\{\{\s*name\s*\}\}/gi, 'Student')}
                </div>
                <div className="text-[10px] text-slate-500">{config.greetingFooter}</div>
                <div className="pt-1.5 border-t border-emerald-200 text-center font-bold text-blue-600 text-xs">
                  {config.listButtonLabel || '📚 View Courses'}
                </div>
              </div>
            </div>

            {/* Simulated Course Detail Reply */}
            {previewCourse && (
              <div className="flex justify-end">
                <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-2xs text-slate-900 max-w-[92%] space-y-1.5">
                  <div className="font-bold text-xs text-blue-700">
                    🎓 {previewCourse.shortTitle || previewCourse.name}
                  </div>
                  <div className="text-[11px] space-y-0.5 text-slate-700">
                    <div><strong>📘 Course:</strong> {previewCourse.name}</div>
                    <div><strong>⏳ Duration:</strong> {previewCourse.duration}</div>
                    <div><strong>💰 Fee:</strong> {previewCourse.fee}</div>
                    <div className="pt-1 text-[10px] text-slate-600">{previewCourse.highlights}</div>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex flex-col gap-1 text-center text-[11px] font-bold text-blue-600">
                    <div className="py-1 bg-slate-50 rounded">📅 Book Free Demo</div>
                    <div className="py-1 bg-slate-50 rounded">📞 Talk to Expert</div>
                    <div className="py-1 bg-slate-50 rounded">📚 All Courses</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main WhatsApp CRM Shell ────────────────────────────────────────────────────
export default function WhatsApp() {
  const [activeTab, setActiveTab] = useState('inbox');
  const [syncingData, setSyncingData] = useState(false);
  const [syncSuccess, setSyncSuccess] = useState(false);
  const activeItem = NAV_ITEMS.find((n) => n.key === activeTab) || NAV_ITEMS[0];

  const handleSyncData = async () => {
    setSyncingData(true);
    setSyncSuccess(false);
    try {
      await api.post('/integrations/whatsapp/templates/sync').catch(() => {});
      await api.get('/contacts').catch(() => {});
      await api.get('/whatsapp-inbox').catch(() => {});
      setSyncSuccess(true);
      setTimeout(() => setSyncSuccess(false), 3000);
      window.dispatchEvent(new CustomEvent('wa_data_synced'));
    } catch (err) {
    } finally {
      setSyncingData(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-84px)] max-h-[calc(100vh-84px)] bg-slate-50 w-full overflow-hidden">
      {/* Sub-Navbar Moved Down & Fully Responsive */}
      <div className="w-full max-w-7xl mx-auto px-2 sm:px-4 pt-2.5 sm:pt-3 pb-1 shrink-0 z-20">
        <header className="bg-white border border-slate-200/90 rounded-2xl px-3 sm:px-5 py-2 sm:py-2.5 flex items-center justify-between shadow-xs gap-2 flex-wrap sm:flex-nowrap">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs shrink-0">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-slate-900 leading-tight truncate">WhatsApp CRM</div>
                <div className="text-[10px] text-blue-600 font-semibold leading-tight mt-0.5 truncate">
                  Business Suite
                </div>
              </div>
            </div>

            <div className="h-4 w-px bg-slate-200 mx-0.5 sm:mx-1 shrink-0" />

            <HamburgerMenu activeTab={activeTab} onSelect={setActiveTab} />

            <div className="hidden md:flex items-center gap-1.5 ml-1 text-xs font-semibold text-slate-700">
              <span className="text-blue-600">{activeItem.icon}</span>
              <span>{activeItem.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Responsive Quick Tab Toggle Buttons */}
            <div className="flex items-center p-0.5 bg-slate-100 rounded-xl border border-slate-200/80">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={cn(
                    'px-2.5 sm:px-3 py-1 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5',
                    activeTab === item.key
                      ? 'bg-white text-blue-700 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  )}
                >
                  <span className={activeTab === item.key ? 'text-blue-600' : 'text-slate-400'}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>

            <button
              onClick={handleSyncData}
              disabled={syncingData}
              className={cn(
                'px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all shadow-2xs',
                syncSuccess
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : syncingData
                  ? 'bg-blue-50 text-blue-700 border-blue-200 cursor-not-allowed'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              )}
            >
              <RefreshCw className={cn('w-3.5 h-3.5', syncingData && 'animate-spin')} />
              <span className="hidden sm:inline">{syncingData ? 'Syncing...' : syncSuccess ? 'Synced' : 'Sync'}</span>
            </button>
          </div>
        </header>
      </div>

      {/* Main Body — Responsive Decreased Width */}
      <main className="flex-1 min-h-0 w-full max-w-7xl mx-auto p-2 sm:p-4 pt-1 sm:pt-2 flex flex-col overflow-hidden">
        <div className="flex-1 min-h-0 flex flex-col bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
          {activeTab === 'inbox' && <InboxTab onSendTemplate={() => setActiveTab('templates')} />}
          {activeTab === 'templates' && <TemplatesTab />}
          {activeTab === 'automation' && <AutomationTab />}
        </div>
      </main>
    </div>
  );
}
