import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FaPhoneVolume, FaRobot, FaLanguage, FaChartLine, FaArrowRight,
  FaBolt, FaMicrophoneLines, FaCircleCheck,
} from 'react-icons/fa6';

const FEATURES = [
  {
    icon: FaRobot,
    title: 'AI voice agent',
    text: 'Calls every new lead within minutes and qualifies them before your team picks up.',
    tint: 'from-sky-500 to-blue-600',
    glow: 'shadow-sky-500/30',
  },
  {
    icon: FaLanguage,
    title: 'Indian languages',
    text: 'Natural conversations in English, Telugu, Hindi and more, including mixed-language replies.',
    tint: 'from-orange-400 to-rose-500',
    glow: 'shadow-orange-500/30',
  },
  {
    icon: FaChartLine,
    title: 'Built into your CRM',
    text: 'Outcomes, recordings and hot leads land straight in your pipeline and reports.',
    tint: 'from-emerald-400 to-teal-600',
    glow: 'shadow-emerald-500/30',
  },
];

const STEPS = [
  'Lead arrives from Meta, JustDial or your sheet',
  'AI calls within minutes and asks your questions',
  'Interested leads go to a telecaller with a summary',
];

const BARS = Array.from({ length: 28 }, (_, i) => i);

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: 0.08 * i, duration: 0.5, ease: 'easeOut' } }),
};

export default function AICallingComingSoon() {
  return (
    <div className="relative min-h-[80vh] overflow-hidden px-4 py-10 sm:py-14">
      {/* Background glows */}
      <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[720px] h-[720px] rounded-full bg-gradient-to-br from-sky-300/30 via-indigo-300/20 to-orange-300/30 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 -right-24 w-[360px] h-[360px] rounded-full bg-orange-300/20 blur-3xl" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage: 'radial-gradient(rgba(14,116,144,0.18) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
          maskImage: 'radial-gradient(ellipse at center, black 35%, transparent 75%)',
          WebkitMaskImage: 'radial-gradient(ellipse at center, black 35%, transparent 75%)',
        }}
      />

      <div className="relative max-w-5xl mx-auto">
        {/* Hero */}
        <div className="text-center">
          <motion.div
            variants={fadeUp} initial="hidden" animate="show" custom={0}
            className="relative mx-auto w-24 h-24 mb-6"
          >
            {[0, 1, 2].map((r) => (
              <motion.span
                key={r}
                className="absolute inset-0 rounded-full border-2 border-orange-400/50"
                animate={{ scale: [1, 1.9], opacity: [0.6, 0] }}
                transition={{ duration: 2.4, repeat: Infinity, delay: r * 0.8, ease: 'easeOut' }}
              />
            ))}
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-orange-400 via-orange-500 to-rose-500 shadow-xl shadow-orange-500/40 flex items-center justify-center">
              <FaPhoneVolume className="w-9 h-9 text-white drop-shadow" />
            </div>
          </motion.div>

          <motion.div variants={fadeUp} initial="hidden" animate="show" custom={1}>
            <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-orange-700 bg-white/80 backdrop-blur border border-orange-200 rounded-full pl-2 pr-3 py-1 shadow-sm">
              <span className="relative flex w-2 h-2">
                <span className="absolute inline-flex w-full h-full rounded-full bg-orange-400 opacity-75 animate-ping" />
                <span className="relative inline-flex w-2 h-2 rounded-full bg-orange-500" />
              </span>
              Coming soon
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp} initial="hidden" animate="show" custom={2}
            className="mt-4 text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900"
          >
            AI Calling,{' '}
            <span className="bg-gradient-to-r from-sky-600 via-indigo-600 to-orange-500 bg-clip-text text-transparent">
              built into your CRM
            </span>
          </motion.h1>

          <motion.p
            variants={fadeUp} initial="hidden" animate="show" custom={3}
            className="mt-4 max-w-2xl mx-auto text-base sm:text-lg text-slate-600"
          >
            An AI agent that calls your leads the moment they arrive, qualifies them,
            and hands the interested ones to your team. Available as an add-on to every plan.
          </motion.p>

          {/* Voice waveform */}
          <motion.div
            variants={fadeUp} initial="hidden" animate="show" custom={4}
            className="mt-8 mx-auto max-w-md flex items-center gap-3 rounded-2xl bg-white/80 backdrop-blur border border-slate-200 shadow-lg shadow-slate-200/60 px-4 py-3"
          >
            <div className="w-9 h-9 shrink-0 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center">
              <FaMicrophoneLines className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1 flex items-center justify-center gap-[3px] h-8" aria-hidden="true">
              {BARS.map((i) => (
                <motion.span
                  key={i}
                  className="w-[3px] rounded-full bg-gradient-to-t from-sky-500 to-orange-400"
                  animate={{ height: ['20%', `${35 + ((i * 37) % 60)}%`, '20%'] }}
                  transition={{ duration: 1.1 + (i % 5) * 0.15, repeat: Infinity, ease: 'easeInOut', delay: (i % 7) * 0.08 }}
                />
              ))}
            </div>
            <span className="text-[11px] font-semibold text-slate-500 shrink-0">AI agent on call</span>
          </motion.div>
        </div>

        {/* Feature cards */}
        <div className="mt-12 grid gap-4 sm:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text, tint, glow }, i) => (
            <motion.div
              key={title}
              variants={fadeUp} initial="hidden" animate="show" custom={5 + i}
              whileHover={{ y: -6 }}
              className="group relative rounded-2xl p-[1px] bg-gradient-to-br from-slate-200 via-white to-slate-200 hover:from-sky-300 hover:to-orange-300 transition-colors"
            >
              <div className="h-full rounded-2xl bg-white/90 backdrop-blur p-5 text-left shadow-lg shadow-slate-200/50">
                <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${tint} shadow-lg ${glow} flex items-center justify-center mb-4`}>
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <div className="font-bold text-slate-900 mb-1.5">{title}</div>
                <div className="text-sm text-slate-600 leading-relaxed">{text}</div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* How it works + CTA */}
        <motion.div
          variants={fadeUp} initial="hidden" animate="show" custom={8}
          className="mt-8 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 text-white p-6 sm:p-8 shadow-2xl shadow-indigo-900/30 overflow-hidden relative"
        >
          <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-orange-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-sky-500/20 blur-3xl" />
          <div className="relative grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-center">
            <div>
              <div className="flex items-center gap-2 text-orange-300 text-xs font-bold uppercase tracking-wider mb-3">
                <FaBolt /> How it will work
              </div>
              <ol className="space-y-3">
                {STEPS.map((s, i) => (
                  <li key={s} className="flex items-start gap-3">
                    <span className="mt-0.5 w-6 h-6 shrink-0 rounded-full bg-white/10 border border-white/20 text-xs font-bold flex items-center justify-center">
                      {i + 1}
                    </span>
                    <span className="text-sm sm:text-[15px] text-slate-200">{s}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="md:text-right">
              <div className="inline-flex items-center gap-2 text-xs text-slate-300 mb-3">
                <FaCircleCheck className="text-emerald-400" />
                Meanwhile, your leads are ready to call
              </div>
              <div>
                <Link
                  to="/meta-leads"
                  className="group inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-slate-900 bg-gradient-to-r from-orange-300 to-amber-200 hover:from-orange-200 hover:to-amber-100 shadow-lg shadow-orange-500/30 transition-all"
                >
                  Go to Meta Leads
                  <FaArrowRight className="transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
