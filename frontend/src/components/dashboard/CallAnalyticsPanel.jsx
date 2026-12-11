import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import { FaHeadset, FaArrowRight, FaTrophy, FaWaveSquare } from 'react-icons/fa6';
import { reportsAPI } from '../../services/api';

/**
 * Call analytics built from synced call recordings:
 *  - 14-day calls trend (connected vs total)
 *  - today's top callers
 *  - connect rate ring
 * Hidden pieces degrade gracefully if an endpoint is not available yet.
 */

const fmtMins = (sec = 0) => {
  const m = Math.round((sec || 0) / 60);
  if (m >= 60) return `${Math.floor(m / 60)}h ${m % 60}m`;
  return `${m}m`;
};

const dayLabel = (iso) => {
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
};

function TrendTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload || {};
  return (
    <div className="rounded-xl bg-slate-900/95 text-white px-3 py-2 shadow-xl border border-white/10 text-[12px]">
      <div className="font-bold mb-1">{dayLabel(label)}</div>
      <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-sky-400" />{row.calls} calls</div>
      <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-orange-400" />{row.connected} connected</div>
      <div className="text-slate-300 mt-0.5">{fmtMins(row.duration)} talk time · {row.callers} callers</div>
    </div>
  );
}

function Ring({ value = 0, size = 120 }) {
  const r = (size - 14) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
      <defs>
        <linearGradient id="crm-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="60%" stopColor="#4f46e5" />
          <stop offset="100%" stopColor="#f97316" />
        </linearGradient>
      </defs>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth="12" />
      <motion.circle
        cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#crm-ring)" strokeWidth="12" strokeLinecap="round"
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={{ strokeDashoffset: c - (pct / 100) * c }}
        transition={{ duration: 1.1, ease: 'easeOut' }}
      />
    </svg>
  );
}

export default function CallAnalyticsPanel() {
  const navigate = useNavigate();
  const [trend, setTrend] = useState(null);
  const [top, setTop] = useState(null);

  useEffect(() => {
    let alive = true;
    reportsAPI.callsTrend?.({ days: 14 })
      .then((res) => { if (alive) setTrend(res.data?.trend || []); })
      .catch(() => { if (alive) setTrend([]); });
    reportsAPI.leaderboard({ period: 'day' })
      .then((res) => { if (alive) setTop((res.data?.leaderboard || []).slice(0, 5)); })
      .catch(() => { if (alive) setTop([]); });
    return () => { alive = false; };
  }, []);

  const today = trend?.length ? trend[trend.length - 1] : null;
  const totals = useMemo(() => (trend || []).reduce(
    (a, r) => ({ calls: a.calls + r.calls, connected: a.connected + r.connected, duration: a.duration + r.duration }),
    { calls: 0, connected: 0, duration: 0 }
  ), [trend]);
  const connectRate = today?.calls ? Math.round((today.connected / today.calls) * 100) : 0;
  const maxTop = Math.max(1, ...(top || []).map((t) => t.totalCalls || 0));

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-6">
      {/* Trend */}
      <div className="xl:col-span-2 relative overflow-hidden rounded-[22px] border border-slate-200/80 bg-white/90 backdrop-blur p-5 shadow-[0_24px_48px_-32px_rgba(22,119,200,0.35)]">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-sky-700">
              <FaWaveSquare /> Call activity · last 14 days
            </div>
            <div className="mt-1 flex items-baseline gap-3">
              <span className="text-3xl font-extrabold text-slate-900 tabular-nums">{totals.calls.toLocaleString('en-IN')}</span>
              <span className="text-sm text-slate-500">calls · {fmtMins(totals.duration)} talk time</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/recordings')}
            className="shrink-0 inline-flex items-center gap-1.5 text-[12px] font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-100 rounded-xl px-3 py-2 transition-colors cursor-pointer"
          >
            Recordings <FaArrowRight className="w-3 h-3" />
          </button>
        </div>
        <div className="h-[220px] -ml-3">
          {trend === null ? (
            <div className="h-full rounded-xl bg-slate-100/70 animate-pulse" />
          ) : trend.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-slate-400">Trend will appear once the server update is live.</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="crm-calls" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="crm-conn" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f97316" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#f97316" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(148,163,184,0.18)" vertical={false} />
                <XAxis dataKey="date" tickFormatter={dayLabel} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} width={40} allowDecimals={false} />
                <Tooltip content={<TrendTooltip />} cursor={{ stroke: 'rgba(79,70,229,0.25)', strokeWidth: 2 }} />
                <Area type="monotone" dataKey="calls" stroke="#0ea5e9" strokeWidth={2.5} fill="url(#crm-calls)" />
                <Area type="monotone" dataKey="connected" stroke="#f97316" strokeWidth={2.5} fill="url(#crm-conn)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Connect rate + top callers */}
      <div className="relative overflow-hidden rounded-[22px] p-5 text-white bg-gradient-to-br from-slate-900 via-[#101a3a] to-indigo-950 shadow-[0_30px_60px_-30px_rgba(30,41,99,0.7)]">
        <div className="pointer-events-none absolute -top-16 -right-16 w-56 h-56 rounded-full bg-orange-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 w-56 h-56 rounded-full bg-sky-500/25 blur-3xl" />
        <div className="relative">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-orange-300">
            <FaHeadset /> Today on the phones
          </div>
          <div className="mt-3 flex items-center gap-4">
            <div className="relative">
              <Ring value={connectRate} />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-extrabold tabular-nums">{connectRate}%</span>
                <span className="text-[10px] text-slate-300 uppercase tracking-wider">connected</span>
              </div>
            </div>
            <div className="space-y-2">
              <div>
                <div className="text-2xl font-extrabold tabular-nums">{today ? today.calls.toLocaleString('en-IN') : '—'}</div>
                <div className="text-[11px] text-slate-300">calls today</div>
              </div>
              <div>
                <div className="text-lg font-bold tabular-nums">{today ? fmtMins(today.duration) : '—'}</div>
                <div className="text-[11px] text-slate-300">talk time today</div>
              </div>
            </div>
          </div>

          <div className="mt-5">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-300 mb-2">
              <FaTrophy className="text-amber-300" /> Top callers today
            </div>
            {top === null ? (
              <div className="h-24 rounded-xl bg-white/5 animate-pulse" />
            ) : top.length === 0 ? (
              <div className="text-[12px] text-slate-400">No calls recorded yet today.</div>
            ) : (
              <ul className="space-y-2">
                {top.map((t, i) => (
                  <li key={t._id || i} className="text-[12px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-semibold">{i + 1}. {t.user?.name || 'Caller'}</span>
                      <span className="tabular-nums text-slate-300 shrink-0">{t.totalCalls} · {fmtMins(t.totalDuration)}</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-sky-400 via-indigo-400 to-orange-400"
                        initial={{ width: 0 }}
                        animate={{ width: `${(t.totalCalls / maxTop) * 100}%` }}
                        transition={{ duration: 0.8, delay: i * 0.06 }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
