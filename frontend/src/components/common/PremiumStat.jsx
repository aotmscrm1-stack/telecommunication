import { motion } from 'framer-motion';

/**
 * Premium stat card shared by all modules.
 *
 *   <PremiumStat icon={FiPhone} label="Calls today" value={53} hint="2h 37m" tone="orange" />
 *
 * tone: blue | orange | green | purple | amber | rose | slate, or pass `color`
 * (any hex) to derive the accent. `compact` gives a smaller tile for dense rows.
 */

const TONES = {
  blue: { grad: 'from-sky-500 to-blue-600', hex: '#0ea5e9' },
  orange: { grad: 'from-orange-400 to-rose-500', hex: '#f97316' },
  green: { grad: 'from-emerald-400 to-teal-600', hex: '#10b981' },
  purple: { grad: 'from-violet-500 to-indigo-600', hex: '#6366f1' },
  amber: { grad: 'from-amber-400 to-orange-600', hex: '#f59e0b' },
  rose: { grad: 'from-rose-500 to-pink-600', hex: '#f43f5e' },
  slate: { grad: 'from-slate-500 to-slate-700', hex: '#64748b' },
};

export function toneFromColor(color = '') {
  const c = String(color).toLowerCase();
  if (/(059669|10b981|16a34a|22c55e|047857|065f46|emerald|green)/.test(c)) return 'green';
  if (/(dc2626|ef4444|e11d48|f43f5e|rose|red)/.test(c)) return 'rose';
  if (/(9333ea|7c3aed|6366f1|4f46e5|8b5cf6|purple|violet|indigo)/.test(c)) return 'purple';
  if (/(d97706|f59e0b|b45309|amber|yellow)/.test(c)) return 'amber';
  if (/(ea580c|f97316|c2410c|fb923c|orange)/.test(c)) return 'orange';
  if (/(2563eb|0284c7|0ea5e9|1d4ed8|3b82f6|0369a1|1a73e8|0891b2|06b6d4|blue|sky|cyan)/.test(c)) return 'blue';
  return 'slate';
}

export default function PremiumStat({
  icon: Icon,
  iconNode,
  label,
  value,
  hint,
  tone,
  color,
  compact = false,
  onClick,
  className = '',
}) {
  const t = TONES[tone] || TONES[toneFromColor(color)] || TONES.blue;
  const Tag = onClick ? motion.button : motion.div;

  if (compact) {
    return (
      <Tag
        type={onClick ? 'button' : undefined}
        onClick={onClick}
        whileHover={{ y: -2 }}
        className={`relative overflow-hidden text-left rounded-2xl bg-white border border-slate-200/90 px-3 py-2.5 shadow-[0_10px_24px_-18px_rgba(15,23,42,0.45)] ${onClick ? 'cursor-pointer' : ''} ${className}`}
      >
        <span className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${t.grad}`} />
        <div className="text-[10.5px] font-semibold text-slate-500 truncate">{label}</div>
        <div className="text-[17px] font-extrabold tracking-tight tabular-nums text-slate-900 truncate">{value ?? '—'}</div>
      </Tag>
    );
  }

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      whileHover={{ y: -3 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      className={`group relative overflow-hidden text-left rounded-[20px] bg-white border border-slate-200/90 p-4 shadow-[0_1px_0_rgba(255,255,255,0.9)_inset,0_14px_32px_-20px_rgba(15,23,42,0.35)] hover:shadow-[0_22px_44px_-22px_rgba(15,23,42,0.45)] transition-shadow ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      <span className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${t.grad}`} />
      <span
        className="pointer-events-none absolute -top-12 -right-12 w-32 h-32 rounded-full blur-2xl opacity-[0.13] group-hover:opacity-25 transition-opacity"
        style={{ background: t.hex }}
      />
      <div className="relative flex items-start justify-between gap-3">
        {Icon || iconNode ? (
          <span
            className={`w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br ${t.grad} flex items-center justify-center text-white [&_svg]:!text-white`}
            style={{ boxShadow: `0 10px 20px -10px ${t.hex}` }}
          >
            {Icon ? <Icon className="w-[18px] h-[18px]" /> : iconNode}
          </span>
        ) : <span />}
        {hint && (
          <span className="text-[10.5px] font-bold text-slate-500 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-full truncate max-w-[60%]" title={typeof hint === 'string' ? hint : undefined}>
            {hint}
          </span>
        )}
      </div>
      <div className="relative mt-3">
        <div className="text-[26px] leading-none font-extrabold tracking-tight tabular-nums text-slate-900 truncate">{value ?? '—'}</div>
        <div className="mt-1.5 text-[12px] font-semibold text-slate-500 truncate">{label}</div>
      </div>
    </Tag>
  );
}
