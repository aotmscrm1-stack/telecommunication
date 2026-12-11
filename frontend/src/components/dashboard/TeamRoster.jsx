import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  FaEye, FaMapLocationDot, FaCircleCheck, FaXmark, FaPhone, FaHeadset, FaClock, FaEnvelope,
  FaBriefcase, FaMugHot,
} from 'react-icons/fa6';
import { reportsAPI } from '../../services/api';
import { isCallingStaff } from '../../utils/callingTeam';

/**
 * Elegant team roster for the dashboard (replaces the lanyard rail).
 * Shows each person's attendance state, today's calls from synced recordings,
 * and quick actions.
 */

const DEPT_ACCENTS = [
  ['from-sky-500 to-blue-600', '#0ea5e9'],
  ['from-orange-400 to-rose-500', '#f97316'],
  ['from-emerald-400 to-teal-600', '#10b981'],
  ['from-violet-500 to-indigo-600', '#6366f1'],
  ['from-amber-400 to-orange-600', '#f59e0b'],
  ['from-pink-500 to-rose-600', '#ec4899'],
];

const hash = (s = '') => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const accentFor = (key) => DEPT_ACCENTS[hash(key) % DEPT_ACCENTS.length];

const initials = (name = '') => name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('') || '?';

const fmtMins = (sec = 0) => {
  const m = Math.round((sec || 0) / 60);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
};

const ATTENDANCE = {
  ON_DUTY: { label: 'On duty', dot: 'bg-emerald-500', pill: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  ON_BREAK: { label: 'On break', dot: 'bg-amber-500', pill: 'bg-amber-50 text-amber-700 border-amber-200' },
  COMPLETED: { label: 'Checked out', dot: 'bg-slate-400', pill: 'bg-slate-50 text-slate-600 border-slate-200' },
  CHECKED_OUT: { label: 'Checked out', dot: 'bg-slate-400', pill: 'bg-slate-50 text-slate-600 border-slate-200' },
  NOT_STARTED: { label: 'Not checked in', dot: 'bg-rose-400', pill: 'bg-rose-50 text-rose-600 border-rose-200' },
};

function Avatar({ emp, accent }) {
  const [broken, setBroken] = useState(false);
  const src = typeof emp.avatar === 'string' && emp.avatar.trim() && !broken ? emp.avatar : null;
  return (
    <div className={`relative w-14 h-14 rounded-2xl p-[2px] bg-gradient-to-br ${accent[0]} shadow-lg`} style={{ boxShadow: `0 12px 24px -12px ${accent[1]}` }}>
      {src ? (
        <img src={src} alt={emp.name} onError={() => setBroken(true)} className="w-full h-full rounded-[14px] object-cover bg-white" />
      ) : (
        <div className="w-full h-full rounded-[14px] bg-white flex items-center justify-center">
          <span className={`text-lg font-extrabold bg-gradient-to-br ${accent[0]} bg-clip-text text-transparent`}>{initials(emp.name)}</span>
        </div>
      )}
    </div>
  );
}

export default function TeamRoster({
  employees = [],
  isAdmin = false,
  processingId,
  onView,
  onLocate,
  onApprove,
  onReject,
}) {
  const [calls, setCalls] = useState({});
  const [recentCallers, setRecentCallers] = useState(() => new Set());

  useEffect(() => {
    let alive = true;
    reportsAPI.leaderboard({ period: 'day' })
      .then((res) => {
        if (!alive) return;
        const map = {};
        (res.data?.leaderboard || []).forEach((r) => { if (r._id) map[String(r._id)] = r; });
        setCalls(map);
      })
      .catch(() => {});
    const from = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString().slice(0, 10);
    const to = new Date().toISOString().slice(0, 10);
    reportsAPI.leaderboard({ period: 'custom', startDate: from, endDate: to })
      .then((res) => {
        if (!alive) return;
        setRecentCallers(new Set((res.data?.leaderboard || []).filter((r) => r.totalCalls > 0).map((r) => String(r._id))));
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const callingTeam = useMemo(
    () => employees.filter((e) => isCallingStaff(e, recentCallers)),
    [employees, recentCallers]
  );

  const summary = useMemo(() => {
    const s = { onDuty: 0, onBreak: 0, notIn: 0, calling: 0 };
    employees.forEach((e) => {
      const st = e.todayAttendance?.status || 'NOT_STARTED';
      if (st === 'ON_DUTY') s.onDuty += 1;
      else if (st === 'ON_BREAK') s.onBreak += 1;
      else if (st === 'NOT_STARTED') s.notIn += 1;
    });
    s.calling = callingTeam.filter((e) => calls[String(e._id)]?.totalCalls).length;
    s.callingTeam = callingTeam.length;
    return s;
  }, [employees, calls, callingTeam]);

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4">
        {[
          ['On duty', summary.onDuty, 'bg-emerald-500'],
          ['On break', summary.onBreak, 'bg-amber-500'],
          ['Not checked in', summary.notIn, 'bg-rose-400'],
          ['Calling team active today', `${summary.calling}/${summary.callingTeam}`, 'bg-sky-500'],
        ].map(([label, value, dot]) => (
          <span key={label} className="inline-flex items-center gap-2 rounded-full bg-white border border-slate-200 px-3 py-1.5 text-[12px] font-semibold text-slate-700 shadow-sm">
            <span className={`w-2 h-2 rounded-full ${dot}`} />
            {label}
            <span className="tabular-nums font-extrabold text-slate-900">{value}</span>
          </span>
        ))}
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {employees.map((emp, i) => {
          const accent = accentFor(emp.department || emp.designation || emp.name);
          const att = ATTENDANCE[emp.todayAttendance?.status] || ATTENDANCE.NOT_STARTED;
          const c = calls[String(emp._id)];
          const isPending = emp.approvalStatus === 'pending';
          const caller = isCallingStaff(emp, recentCallers);
          const onCall = caller && emp.callStatus === 'On Call';
          const ta = emp.todayAttendance || {};
          return (
            <motion.div
              key={emp._id || i}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: Math.min(i * 0.03, 0.4) }}
              whileHover={{ y: -4 }}
              className="group relative overflow-hidden rounded-[22px] bg-white border border-slate-200/90 shadow-[0_1px_0_rgba(255,255,255,0.9)_inset,0_14px_32px_-20px_rgba(15,23,42,0.35)] hover:shadow-[0_24px_48px_-24px_rgba(15,23,42,0.45)] transition-shadow"
            >
              <div className={`absolute inset-x-0 top-0 h-16 bg-gradient-to-br ${accent[0]} opacity-[0.12]`} />
              <div className="relative p-4">
                <div className="flex items-start gap-3">
                  <div className="relative">
                    <Avatar emp={emp} accent={accent} />
                    <span className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${onCall ? 'bg-sky-500 animate-pulse' : att.dot}`} title={onCall ? 'On a call' : att.label} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-extrabold text-slate-900 truncate" title={emp.name}>{emp.name || 'Staff member'}</div>
                    <div className="text-[12px] text-slate-500 truncate" title={emp.designation}>{emp.designation || emp.role || 'Staff'}</div>
                    <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 truncate max-w-[140px]" title={emp.department}>
                        {emp.department || 'AOTMS'}
                      </span>
                      {caller && (
                        <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">Calling team</span>
                      )}
                      {emp.employeeId && <span className="text-[10.5px] font-semibold text-slate-400">{emp.employeeId}</span>}
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2">
                  {(caller ? [
                    [FaPhone, 'Calls', c?.totalCalls ?? 0],
                    [FaHeadset, 'Talk', fmtMins(c?.totalDuration)],
                    [FaClock, 'In at', ta.hasRecord ? ta.startTimeFormatted : '—'],
                  ] : [
                    [FaClock, 'In at', ta.hasRecord ? ta.startTimeFormatted : '—'],
                    [FaBriefcase, 'Worked', ta.hasRecord ? (ta.formattedActualWork || ta.durationFormatted || '—') : '—'],
                    [FaMugHot, 'Breaks', ta.hasRecord ? (ta.breakCount ?? 0) : '—'],
                  ]).map(([Icon, label, value]) => (
                    <div key={label} className="rounded-xl bg-slate-50 border border-slate-100 px-2.5 py-2 min-w-0">
                      <div className="text-[10px] font-semibold text-slate-500 flex items-center gap-1"><Icon className="w-2.5 h-2.5" /> {label}</div>
                      <div className="text-[13.5px] font-extrabold text-slate-900 tabular-nums truncate">{value}</div>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${isPending ? 'bg-amber-50 text-amber-700 border-amber-200' : att.pill}`}>
                    {isPending ? 'Awaiting approval' : onCall ? 'On a call now' : att.label}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {emp.email && (
                      <a href={`mailto:${emp.email}`} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-sky-700 hover:bg-sky-50 transition-colors" title={`Email ${emp.name}`}>
                        <FaEnvelope className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {isAdmin && onLocate && (
                      <button type="button" onClick={() => onLocate(emp)} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-sky-700 hover:bg-sky-50 transition-colors cursor-pointer" title="Locate on map">
                        <FaMapLocationDot className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onView?.(emp)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-bold text-white bg-slate-900 hover:bg-orange-600 transition-colors cursor-pointer"
                    >
                      <FaEye className="w-3 h-3" /> View
                    </button>
                  </div>
                </div>

                {isPending && isAdmin && (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={processingId === emp._id}
                      onClick={(e) => onApprove?.(emp, e)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                    >
                      <FaCircleCheck className="w-3 h-3" /> Approve
                    </button>
                    <button
                      type="button"
                      disabled={processingId === emp._id}
                      onClick={(e) => onReject?.(emp, e)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-bold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 disabled:opacity-60 cursor-pointer"
                    >
                      <FaXmark className="w-3 h-3" /> Reject
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
