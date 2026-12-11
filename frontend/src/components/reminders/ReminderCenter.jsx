import React, { useSyncExternalStore } from 'react';
import { toast } from 'sonner';

/**
 * One bottom-right card holds EVERY pending reminder (call-backs that are due and
 * leads still waiting for a note) instead of a queue of near-identical popups. The
 * card has a per-row "Add Note" action and a single "Clear all" that dismisses the
 * whole list.
 *
 * The list lives in a tiny store so the panel can re-render while it is mounted
 * inside the sonner <Toaster> tree.
 */

const TOAST_ID = 'aotms-reminder-center';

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

/** Adds (or refreshes) reminders and opens the single panel. */
export function addReminders(nextItems = []) {
  const safe = (nextItems || []).filter((item) => item && item.key);
  if (!safe.length) return;

  const byKey = new Map(items.map((item) => [item.key, item]));
  safe.forEach((item) => byKey.set(item.key, item));
  items = Array.from(byKey.values());

  emit();
  mountPanel();
}

export function removeReminder(key) {
  if (!key) return;
  const next = items.filter((item) => item.key !== key);
  if (next.length === items.length) return;
  items = next;
  emit();
  closePanelIfEmpty();
}

export function clearAllReminders() {
  if (!items.length) return;
  items = [];
  emit();
  closePanelIfEmpty();
}

const closePanelIfEmpty = () => {
  if (!items.length) {
    try { toast.dismiss(TOAST_ID); } catch (_) {}
  }
};

const mountPanel = () => {
  try {
    toast.custom(() => <ReminderPanel />, {
      id: TOAST_ID,
      position: 'bottom-right',
      duration: Infinity,
      unstyled: true,
      className: '!p-0 !bg-transparent !border-0 !shadow-none !m-0 !w-auto',
    });
  } catch (_) {}
};

const handleClearAll = () => {
  clearAllReminders();
};

const handleOpenNote = (item) => {
  removeReminder(item.key);
  try {
    window.dispatchEvent(
      new CustomEvent('redirect-to-lead-note', {
        detail: item.detail || {},
      })
    );
  } catch (_) {}
};

function ReminderPanel() {
  const list = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  if (!list.length) return null;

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
            onClick={handleClearAll}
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

export default ReminderPanel;
