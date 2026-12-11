import { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FaPhone, FaGraduationCap, FaBullhorn, FaUserTie, FaCalendarDays,
  FaPlus, FaArrowRight, FaEye, FaTriangleExclamation, FaXmark,
} from 'react-icons/fa6';

/**
 * Celebration pop-up shown after a lead is saved (replaces the browser alert).
 * Also has an error variant for failed saves.
 */

const BURST_COLORS = ['#38bdf8', '#6366f1', '#f97316', '#fbbf24', '#34d399', '#f472b6'];

function Burst() {
  const pieces = useMemo(() => Array.from({ length: 26 }, (_, i) => {
    const angle = (i / 26) * Math.PI * 2 + (i % 3) * 0.15;
    const dist = 90 + (i * 37) % 70;
    return {
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist,
      color: BURST_COLORS[i % BURST_COLORS.length],
      size: 5 + (i % 4) * 2,
      round: i % 2 === 0,
      delay: (i % 6) * 0.02,
    };
  }), []);
  return (
    <div className="pointer-events-none absolute left-1/2 top-[92px] -translate-x-1/2" aria-hidden="true">
      {pieces.map((p, i) => (
        <motion.span
          key={i}
          className="absolute block"
          style={{ width: p.size, height: p.round ? p.size : p.size * 1.8, background: p.color, borderRadius: p.round ? 999 : 2 }}
          initial={{ x: 0, y: 0, opacity: 0, scale: 0.4, rotate: 0 }}
          animate={{ x: p.x, y: p.y, opacity: [0, 1, 1, 0], scale: 1, rotate: 180 + i * 20 }}
          transition={{ duration: 1.1, delay: 0.25 + p.delay, ease: 'easeOut' }}
        />
      ))}
    </div>
  );
}

function Detail({ icon: Icon, label, value }) {
  if (!value) return null;
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white/[0.06] border border-white/10 px-3.5 py-2.5 min-w-0">
      <span className="w-8 h-8 shrink-0 rounded-xl bg-white/10 flex items-center justify-center text-orange-300">
        <Icon className="w-3.5 h-3.5" />
      </span>
      <div className="min-w-0">
        <div className="text-[10.5px] uppercase tracking-[0.12em] font-bold text-slate-400">{label}</div>
        <div className="text-[13.5px] font-semibold text-white truncate" title={value}>{value}</div>
      </div>
    </div>
  );
}

export default function LeadSavedDialog({
  open,
  variant = 'success', // 'success' | 'error'
  isEdit = false,
  lead = {},
  errorMessage = '',
  onAddAnother,
  onViewLead,
  onGoToLeads,
  onClose,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const isError = variant === 'error';
  const initials = (lead.name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[10000] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label={isError ? 'Lead could not be saved' : 'Lead saved'}
        >
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-md" onClick={onClose} />

          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            style={{ fontFamily: "'Plus Jakarta Sans Variable', 'Inter', sans-serif" }}
            className="relative w-full max-w-[460px] overflow-hidden rounded-[30px] text-white shadow-[0_40px_80px_-24px_rgba(2,6,23,0.8)] ring-1 ring-white/10 bg-gradient-to-br from-[#0b1430] via-[#0f1f4d] to-[#1e1b4b]"
          >
            {/* glows + grid */}
            <div className={`pointer-events-none absolute -top-28 -right-16 w-72 h-72 rounded-full blur-3xl ${isError ? 'bg-rose-500/30' : 'bg-orange-500/30'}`} />
            <div className="pointer-events-none absolute -bottom-32 -left-16 w-80 h-80 rounded-full bg-sky-500/25 blur-3xl" />
            <div
              className="pointer-events-none absolute inset-0 opacity-25"
              style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.18) 1px, transparent 1px)', backgroundSize: '20px 20px', maskImage: 'linear-gradient(to bottom, black, transparent 65%)', WebkitMaskImage: 'linear-gradient(to bottom, black, transparent 65%)' }}
            />

            <button
              type="button"
              onClick={onClose}
              className="absolute right-4 top-4 z-10 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 flex items-center justify-center cursor-pointer transition-colors"
              aria-label="Close"
            >
              <FaXmark className="w-3.5 h-3.5" />
            </button>

            {!isError && <Burst />}

            <div className="relative px-7 pt-9 pb-7">
              {/* Badge */}
              <div className="relative mx-auto w-[92px] h-[92px]">
                {[0, 1].map((r) => (
                  <motion.span
                    key={r}
                    className={`absolute inset-0 rounded-full border-2 ${isError ? 'border-rose-400/50' : 'border-emerald-300/50'}`}
                    animate={{ scale: [1, 1.7], opacity: [0.7, 0] }}
                    transition={{ duration: 2, repeat: Infinity, delay: r * 1, ease: 'easeOut' }}
                  />
                ))}
                <motion.div
                  initial={{ scale: 0, rotate: -40 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 14, delay: 0.1 }}
                  className={`absolute inset-0 rounded-full flex items-center justify-center shadow-xl ${isError
                    ? 'bg-gradient-to-br from-rose-400 to-rose-600 shadow-rose-500/40'
                    : 'bg-gradient-to-br from-emerald-300 via-emerald-400 to-teal-500 shadow-emerald-500/40'}`}
                >
                  {isError ? (
                    <FaTriangleExclamation className="w-9 h-9 text-white" />
                  ) : (
                    <svg viewBox="0 0 52 52" className="w-11 h-11" fill="none">
                      <motion.path
                        d="M14 27 L23 36 L39 17"
                        stroke="white"
                        strokeWidth="5.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.45, delay: 0.35, ease: 'easeOut' }}
                      />
                    </svg>
                  )}
                </motion.div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-center mt-5"
              >
                <div className={`inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] px-3 py-1 rounded-full border ${isError ? 'text-rose-200 bg-rose-500/10 border-rose-300/20' : 'text-emerald-200 bg-emerald-500/10 border-emerald-300/20'}`}>
                  {isError ? 'Not saved' : isEdit ? 'Lead updated' : 'New lead added'}
                </div>
                <h2 className="mt-3 text-[26px] leading-tight font-extrabold tracking-tight !text-white">
                  {isError
                    ? 'Something went wrong'
                    : (
                      <>
                        {isEdit ? 'Changes saved for ' : 'Welcome aboard, '}
                        <span className="bg-gradient-to-r from-orange-300 via-amber-200 to-orange-400 bg-clip-text text-transparent">{lead.name || 'new lead'}</span>
                      </>
                    )}
                </h2>
                <p className="mt-1.5 text-[13.5px] text-slate-300">
                  {isError
                    ? (errorMessage || 'The lead could not be saved. Please check the details and try again.')
                    : isEdit
                      ? 'Everything is up to date in your pipeline.'
                      : 'The lead is in your pipeline and ready for the first call.'}
                </p>
              </motion.div>

              {!isError && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="mt-6"
                >
                  <div className="flex items-center gap-3 rounded-2xl bg-white/[0.08] border border-white/10 px-3.5 py-3 mb-2.5">
                    <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 flex items-center justify-center font-extrabold">{initials}</span>
                    <div className="min-w-0 flex-1">
                      <div className="font-bold truncate">{lead.name}</div>
                      <div className="text-[12px] text-slate-300 flex items-center gap-1.5"><FaPhone className="w-2.5 h-2.5" /> +91 {lead.phone}</div>
                    </div>
                    {lead.status && (
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-sky-400/15 text-sky-200 border border-sky-300/20">{lead.status}</span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <Detail icon={FaGraduationCap} label="Course" value={lead.course} />
                    <Detail icon={FaBullhorn} label="Campaign" value={lead.campaign} />
                    <Detail icon={FaUserTie} label="Assigned to" value={lead.assignee} />
                    <Detail icon={FaCalendarDays} label="Next follow-up" value={lead.followUp} />
                  </div>
                </motion.div>
              )}

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="mt-6 grid gap-2.5"
              >
                {isError ? (
                  <button type="button" onClick={onClose} className="w-full py-3 rounded-2xl font-bold text-slate-900 bg-gradient-to-r from-orange-300 to-amber-200 hover:brightness-105 shadow-lg shadow-orange-500/30 cursor-pointer">
                    Go back and fix
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={onGoToLeads}
                      className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-slate-900 bg-gradient-to-r from-orange-300 to-amber-200 hover:brightness-105 shadow-lg shadow-orange-500/30 cursor-pointer"
                    >
                      Go to All Leads <FaArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <div className="grid grid-cols-2 gap-2.5">
                      {!isEdit && onAddAnother && (
                        <button type="button" onClick={onAddAnother} className="inline-flex items-center justify-center gap-2 py-2.5 rounded-2xl font-semibold bg-white/10 hover:bg-white/15 border border-white/15 cursor-pointer">
                          <FaPlus className="w-3 h-3 text-orange-300" /> Add another
                        </button>
                      )}
                      {onViewLead && (
                        <button type="button" onClick={onViewLead} className={`inline-flex items-center justify-center gap-2 py-2.5 rounded-2xl font-semibold bg-white/10 hover:bg-white/15 border border-white/15 cursor-pointer ${isEdit || !onAddAnother ? 'col-span-2' : ''}`}>
                          <FaEye className="w-3 h-3 text-sky-300" /> View lead
                        </button>
                      )}
                    </div>
                  </>
                )}
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
