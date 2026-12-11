import { motion } from 'framer-motion';

/**
 * Premium page header used across CRM modules.
 *
 *   <PageHero
 *     icon={FaTrophy}
 *     eyebrow="Performance"
 *     title="Leaderboard"
 *     subtitle="Who is calling the most today"
 *     accent="from-amber-400 to-orange-600"
 *     actions={<button>…</button>}
 *     stats={[{ label: 'Calls today', value: 53 }]}
 *   />
 */
export default function PageHero({
  icon: Icon,
  eyebrow,
  title,
  subtitle,
  badge,
  actions,
  stats,
  accent = 'from-sky-500 to-indigo-600',
  className = '',
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className={`relative overflow-hidden rounded-[24px] mb-5 px-5 py-5 sm:px-7 sm:py-6 text-white bg-gradient-to-br from-[#0b1430] via-[#0f1f4d] to-[#1e1b4b] shadow-[0_28px_56px_-30px_rgba(15,31,77,0.85)] ${className}`}
    >
      <div className="pointer-events-none absolute -top-24 -right-12 w-72 h-72 rounded-full bg-orange-500/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 left-0 w-80 h-80 rounded-full bg-sky-500/20 blur-3xl" />
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.18) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
          maskImage: 'linear-gradient(90deg, transparent, black 45%, black 75%, transparent)',
          WebkitMaskImage: 'linear-gradient(90deg, transparent, black 45%, black 75%, transparent)',
        }}
      />

      <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-4 min-w-0">
          {Icon && (
            <div className={`w-12 h-12 shrink-0 rounded-2xl bg-gradient-to-br ${accent} flex items-center justify-center shadow-lg shadow-black/30 ring-1 ring-white/20`}>
              <Icon className="w-5 h-5 text-white" />
            </div>
          )}
          <div className="min-w-0">
            {eyebrow && (
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-sky-200/80">{eyebrow}</div>
            )}
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-[22px] sm:text-[26px] leading-tight font-extrabold tracking-tight !text-white">{title}</h1>
              {badge && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-orange-200">
                  {badge}
                </span>
              )}
            </div>
            {subtitle && <p className="mt-1 text-[13px] text-slate-300 max-w-2xl">{subtitle}</p>}
          </div>
        </div>
        {actions && <div className="crm-hero-actions flex items-center gap-2 flex-wrap">{actions}</div>}
      </div>

      {stats?.length > 0 && (
        <div className={`relative mt-5 grid gap-3 grid-cols-2 ${stats.length >= 4 ? 'md:grid-cols-4' : stats.length === 3 ? 'md:grid-cols-3' : ''}`}>
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl bg-white/[0.07] border border-white/10 px-4 py-3 backdrop-blur">
              <div className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
                {s.icon && <s.icon className="w-3 h-3 text-orange-300" />}
                {s.label}
              </div>
              <div className="mt-1 text-xl font-extrabold tabular-nums tracking-tight">{s.value}</div>
              {s.hint && <div className="text-[10.5px] text-slate-400 mt-0.5">{s.hint}</div>}
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
