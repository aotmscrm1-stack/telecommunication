import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { FaRegClock } from 'react-icons/fa6';

/**
 * Every pending reminder (call-backs that are due and leads still waiting for a
 * note) is collected here. Instead of a floating card that covers the page, the
 * navbar shows a <ReminderBell /> with a count; clicking it opens the list as a
 * dropdown. Each row has an "Add Note" action and "Clear all" dismisses the list.
 *
 * The list lives in a tiny store so the bell and panel re-render when it changes.
 */

let items = [];
const listeners = new Set();

const emit = () => {
  listeners.forEach((listener) => {
    try { listener(); } catch (_) {}
  });
};

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const getSnapshot = () => items;

export const getActiveReminders = () => items;

/** Adds (or refreshes) reminders. The navbar bell shows the new count. */
export function addReminders(nextItems = []) {
  const safe = (nextItems || []).filter((item) => item && item.key);
  if (!safe.length) return;

  const byKey = new Map(items.map((item) => [item.key, item]));
  const addedAt = Date.now();
  safe.forEach((item) => {
    const prev = byKey.get(item.key);
    const own = Number(item.sortAt);
    // Sort time: the reminder's own time if it has one (a call-back's scheduled
    // time), otherwise when it first appeared in the list.
    const sortAt = Number.isFinite(own) && own > 0 ? own : (prev?.sortAt || addedAt);
    byKey.set(item.key, { ...item, sortAt });
  });
  // Newest first.
  items = Array.from(byKey.values()).sort((a, b) => (b.sortAt || 0) - (a.sortAt || 0));

  emit();
}

export function removeReminder(key) {
  if (!key) return;
  const next = items.filter((item) => item.key !== key);
  if (next.length === items.length) return;
  items = next;
  emit();
}

export function clearAllReminders() {
  if (!items.length) return;
  items = [];
  emit();
}

const useReminders = () => useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

const openNote = (item) => {
  removeReminder(item.key);
  try {
    window.dispatchEvent(
      new CustomEvent('redirect-to-lead-note', {
        detail: item.detail || {},
      })
    );
  } catch (_) {}
};

function ReminderPanel({ onClose = () => {} }) {
  const list = useReminders();
  const handleClearAll = () => { clearAllReminders(); onClose(); };
  const handleOpenNote = (item) => { openNote(item); onClose(); };

  if (!list.length) {
    return (
      <div className="w-[318px] max-w-[92vw] bg-white border border-sky-200/90 rounded-2xl shadow-xl text-slate-500 text-xs font-sans px-4 py-6 text-center">
        No pending reminders
      </div>
    );
  }

  return (
    <div className="w-[318px] max-w-[92vw] bg-white border border-sky-200/90 rounded-2xl shadow-xl text-slate-800 select-none font-sans overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-sky-100/70 bg-sky-50/70">
        <span className="text-[11.5px] font-bold text-sky-700 flex items-center gap-1.5">
          <span>⏰</span>
          <span>Reminders</span>
          <span className="rounded-full bg-sky-600 text-white text-[10px] font-bold px-1.5 py-[1px] leading-none">
            {list.length}
          </span>
        </span>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={handleClearAll}
            className="text-[10.5px] font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-1.5 py-1 rounded-md transition-colors cursor-pointer"
            title="Dismiss every reminder"
          >
            Clear all
          </button>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 text-xs cursor-pointer leading-none p-1 rounded hover:bg-slate-100 transition-colors"
            title="Close"
          >
            ✕
          </button>
        </div>
      </div>

      <div className="max-h-[296px] overflow-y-auto divide-y divide-slate-100">
        {list.map((item) => (
          <div key={item.key} className="flex items-start justify-between gap-2 px-3 py-2">
            <div className="min-w-0 flex-1 flex flex-col gap-0.5">
              <div className="text-[12px] font-bold text-slate-900 truncate" title={item.name}>
                {`👤 ${item.name || 'Lead'}`}
              </div>
              {item.timeText ? (
                <div className="text-[10px] text-slate-500 truncate" title={item.timeText}>
                  {`🕒 ${item.timeText}`}
                </div>
              ) : null}
              {item.statusText ? (
                <div className="text-[10px] text-slate-500 truncate" title={item.statusText}>
                  {`📞 ${item.statusText}`}
                </div>
              ) : null}
              {item.counsellorName ? (
                <div className="text-[10px] text-slate-600 truncate" title={`Counsellor: ${item.counsellorName}`}>
                  <span>🎯 </span>
                  <span className="text-slate-500 font-medium">Counsellor: </span>
                  <span className="font-semibold text-slate-800">{item.counsellorName}</span>
                </div>
              ) : null}
              <div className="text-[10px] text-slate-600 truncate" title={`Campaign: ${item.campaignName || 'Direct'}`}>
                <span>📢 </span>
                <span className="text-slate-500 font-medium">Campaign: </span>
                <span
                  className={
                    item.campaignName
                      ? 'font-semibold text-sky-800 bg-sky-50 px-1 rounded border border-sky-100/80'
                      : 'italic text-slate-500'
                  }
                >
                  {item.campaignName || 'Direct'}
                </span>
              </div>
              {item.kindLabel ? (
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  {item.kindLabel}
                </span>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => handleOpenNote(item)}
              className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-white bg-orange-500 hover:bg-orange-600 shadow-xs transition-all cursor-pointer shrink-0 self-center active:scale-95 flex items-center gap-1"
            >
              <span>✏️</span>
              <span>Add Note</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Navbar button: clock icon with a count badge; click to open the reminder list. */
export function ReminderBell({ className = '', style = {} }) {
  const list = useReminders();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const count = list.length;

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`w-9 h-9 rounded-full flex items-center justify-center transition-all relative cursor-pointer ${className}`}
        style={style}
        title={count ? `${count} pending reminder${count === 1 ? '' : 's'}` : 'Reminders'}
        aria-label={`Reminders${count ? `, ${count} pending` : ''}`}
        aria-expanded={open}
      >
        <FaRegClock className="w-4 h-4" style={{ color: '#1d4ed8' }} />
        {count > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-orange-500 text-white text-[10px] font-bold leading-[18px] text-center border-2 border-white">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-11 z-[60]">
          <ReminderPanel onClose={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}

export default ReminderPanel;
