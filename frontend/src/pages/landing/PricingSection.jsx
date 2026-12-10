import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  Sparkles,
  Zap,
  ShieldCheck,
  ArrowRight,
  Plus,
  Minus,
} from 'lucide-react';
import { SpotlightCard } from '../../components/ui/SpotlightCard';

const fmt = (n) => n.toLocaleString('en-IN');

// ── Seat tiers shared by all three products ─────────────────────────────────
// Basic is the minimum entry (5 users); every price here is per user per month.
const SEAT_TIERS = [
  { id: 'basic', name: 'Basic', users: 5, perUser: 699, monthTotal: 3500, popular: false },
  { id: 'standard', name: 'Standard', users: 10, perUser: 599, monthTotal: 6000, popular: true },
  { id: 'premium', name: 'Premium', users: 15, perUser: 499, monthTotal: 7500, popular: false },
];

// ── AI calling credits ──────────────────────────────────────────────────────
// ₹6 per minute. Each pack = 600 credits (₹3,600) + 50 free credits.
const CREDIT_PACK = 600;
const CREDIT_BONUS = 50;
const CREDIT_RATE = 6;
const CREDIT_MAX_PACKS = 10;

const MANUAL_FEATURES = [
  'Dashboard, departments & role-based access',
  'Leads, campaigns, Meta sheet import & contacts',
  'Attendance, live employee tracking & daily activity',
  'Quotations, invoices, fee receipts, payslips & letters',
  'Call recordings with audio playback — till audio recordings',
];

const WHATSAPP_FEATURES = [
  'WhatsApp blast campaigns with templates & scheduling',
  'Automated WhatsApp chatbots & quick replies',
  'AI call transcripts & call summaries',
  'Android mobile app — leads, TODOs, attendance & recordings',
  'Push notifications for follow-ups and call backs',
];

const AI_FEATURES = [
  'AI agent calls every new lead and qualifies it',
  'Hot leads are handed to your team instantly',
  'Transcript, summary and outcome logged for each AI call',
  'Monitor AI calls live as they happen',
  'Runs on top of your WhatsApp automation setup',
];

const PLANS = [
  {
    id: 'manual',
    eyebrow: 'Product 01',
    name: 'CRM — Manual',
    tag: 'Till audio recordings',
    blurb:
      'The complete manual CRM your floor runs on every day: leads, attendance, tracking, finance documents and recorded calls. Nothing automated, nothing extra to pay for.',
    pills: ['Manual calling', 'Audio recordings', 'Minimum 5 users'],
    inherits: null,
    tiers: SEAT_TIERS.map((t) => ({
      key: `${t.id}-manual`,
      name: t.name,
      popular: t.popular,
      amount: fmt(t.perUser),
      unit: '/ user / mo',
      subline: `₹${fmt(t.monthTotal)} / month for ${t.users} users`,
      limits: [
        { label: 'Users', value: `${t.users} included` },
        { label: 'Monthly total', value: `₹${fmt(t.monthTotal)}` },
      ],
      groups: [{ title: 'What you get', items: MANUAL_FEATURES }],
      cta: 'Get Started',
    })),
  },
  {
    id: 'whatsapp',
    eyebrow: 'Product 02',
    name: 'CRM + WhatsApp Automation',
    tag: 'Transcript + Mobile App',
    blurb:
      'Everything in the manual CRM, plus WhatsApp blasting and chatbots, AI call transcripts and the mobile app your field team carries.',
    pills: ['WhatsApp automation', 'Call transcripts', 'Mobile app'],
    inherits: 'Everything in CRM — Manual',
    tiers: [
      { ...SEAT_TIERS[0], blasts: 500, conversations: 5000 },
      { ...SEAT_TIERS[1], blasts: 1500, conversations: 15000 },
      { ...SEAT_TIERS[2], blasts: 2500, conversations: 25000 },
    ].map((t) => ({
      key: `${t.id}-wa`,
      name: t.name,
      popular: t.popular,
      amount: fmt(t.perUser),
      unit: '/ user / mo',
      subline: `₹${fmt(t.monthTotal)} / month for ${t.users} users`,
      limits: [
        { label: 'Users', value: `${t.users} included` },
        { label: 'WhatsApp blasts', value: fmt(t.blasts) },
        { label: 'Conversations', value: fmt(t.conversations) },
        { label: 'Monthly total', value: `₹${fmt(t.monthTotal)}` },
      ],
      groups: [{ title: 'Added on top of the manual CRM', items: WHATSAPP_FEATURES }],
      cta: 'Get Started',
    })),
  },
  {
    id: 'ai',
    eyebrow: 'Product 03',
    name: 'CRM + WhatsApp Automation + AI Calling',
    tag: 'AI calling ₹6 / min',
    blurb:
      'Everything in the WhatsApp plan, plus an AI agent that calls, qualifies and logs leads on its own. Pay for AI minutes with credits instead of a per-seat AI fee.',
    pills: ['AI calling ₹6 / min', 'Credits with free bonus', 'Minimum 600 credits'],
    inherits: 'Everything in CRM + WhatsApp Automation',
    tiers: SEAT_TIERS.map((t) => ({
      key: `${t.id}-ai`,
      name: t.name,
      popular: t.popular,
      amount: '3,600',
      unit: '/ mo onwards',
      subline: `${t.users} users · 600 credits + 50 free`,
      limits: [
        { label: 'Users', value: `${t.users} included` },
        { label: 'AI calling', value: '₹6 / min' },
        { label: 'Minimum credits', value: '600 + 50 free' },
      ],
      groups: [{ title: 'AI calling, on top of WhatsApp automation', items: AI_FEATURES }],
      cta: 'Get Started',
    })),
  },
];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.7, delay },
});

function TierCard({ tier, onGetStarted }) {
  return (
    <SpotlightCard
      spotlightColor="rgba(255, 92, 53, 0.10)"
      className={`hs-price__card ${tier.popular ? 'hs-price__card--popular' : ''}`}
    >
      <div>
        <div className="hs-price__name-row">
          <h3 className="hs-price__name">{tier.name}</h3>
          <span className={`hs-price__tag ${tier.popular ? 'hs-price__tag--popular' : ''}`}>
            {tier.name === 'Basic' ? 'Minimum' : tier.popular ? 'Most picked' : 'Best rate'}
          </span>
        </div>

        {/* Price figures */}
        <div className="hs-price__figures">
          <div className="hs-price__amount-row">
            <span className="hs-price__currency">₹</span>
            <span className="hs-price__amount">{tier.amount}</span>
            <span className="hs-price__unit">{tier.unit}</span>
          </div>

          <div className="hs-price__billing">
            <CheckCircle2 size={13} />
            <span>{tier.subline}</span>
          </div>

          <div className="hs-price__gst">Billed monthly · inclusive of 18% GST</div>
        </div>

        {/* Plan limits — the numbers buyers compare first */}
        {tier.limits.length > 0 && (
          <div className="hs-price__limits">
            {tier.limits.map((limit) => (
              <div className="hs-price__limit" key={limit.label}>
                <span className="hs-price__limit-label">{limit.label}</span>
                <span className="hs-price__limit-value">{limit.value}</span>
              </div>
            ))}
          </div>
        )}

        {/* Feature bullets */}
        <div className="hs-price__features">
          {tier.groups.map((group) => (
            <div className="hs-price__group" key={group.title}>
              <p className="hs-price__group-title">{group.title}</p>
              <ul>
                {group.items.map((feat) => (
                  <li key={feat}>
                    <span className={`hs-price__tick ${tier.popular ? 'hs-price__tick--popular' : ''}`}>
                      <Check size={12} strokeWidth={2.8} />
                    </span>
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        className={`hs-price__cta ${tier.popular ? 'hs-price__cta--primary' : ''}`}
        onClick={onGetStarted}
      >
        <span>{tier.cta}</span>
        <ArrowRight size={16} />
      </button>
    </SpotlightCard>
  );
}

export const PricingSection = () => {
  const navigate = useNavigate();
  const [creditPacks, setCreditPacks] = useState(1);

  const goToLogin = () => navigate('/login');

  const credits = CREDIT_PACK * creditPacks;
  const bonusCredits = CREDIT_BONUS * creditPacks;
  const creditPrice = credits * CREDIT_RATE;

  return (
    <section id="pricing" className="hs-price">
      <div className="hs-price__inner">
        {/* ══════════════════════════════════════════════
            HEADER & TITLE
            ══════════════════════════════════════════════ */}
        <div className="hs-price__head">
          <motion.span className="hs-eyebrow" {...fadeUp(0)}>
            <Sparkles size={13} strokeWidth={2.4} />
            THREE STACKS · ONE CRM
          </motion.span>

          <motion.h2 className="hs-price__title" {...fadeUp(0.1)}>
            Simple, Transparent Pricing
          </motion.h2>

          <motion.p className="hs-price__lede" {...fadeUp(0.2)}>
            Start with the manual CRM, add WhatsApp automation when your floor is ready, then switch
            on AI calling and pay only for the minutes it uses. Every plan is monthly, per user, and
            fully cumulative — nothing is taken away when you upgrade.
          </motion.p>
        </div>

        {/* ══════════════════════════════════════════════
            PRODUCT 01 · MANUAL CRM
            ══════════════════════════════════════════════ */}
        {PLANS.map((plan) => (
          <div className="hs-plan" key={plan.id}>
            <div className="hs-plan__head">
              <span className="hs-plan__eyebrow">{plan.eyebrow}</span>
              <h3 className="hs-plan__title">{plan.name}</h3>
              <span className="hs-plan__tag">{plan.tag}</span>
              <p className="hs-plan__blurb">{plan.blurb}</p>
              <div className="hs-plan__pills">
                {plan.pills.map((pill) => (
                  <span className="hs-plan__pill" key={pill}>
                    {pill}
                  </span>
                ))}
              </div>
              {plan.inherits && (
                <div className="hs-plan__inherits">
                  <span className="hs-price__tick hs-price__tick--popular">
                    <Check size={12} strokeWidth={2.8} />
                  </span>
                  <span>
                    <strong>{plan.inherits}</strong> — every feature, unchanged
                  </span>
                </div>
              )}
            </div>

            <div className="pricing-grid">
              {plan.tiers.map((tier, idx) => (
                <motion.div
                  key={tier.key}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: idx * 0.1 }}
                  style={{ height: '100%' }}
                >
                  <TierCard tier={tier} onGetStarted={goToLogin} />
                </motion.div>
              ))}
            </div>

            {/* AI calling credits calculator — only for Product 03 */}
            {plan.id === 'ai' && (
              <div className="hs-creds">
                <div className="hs-creds__copy">
                  <span className="hs-creds__eyebrow">AI Calling Credits</span>
                  <h4 className="hs-creds__title">
                    ₹6 per minute. Buy credits in packs — every pack carries free bonus credits.
                  </h4>
                  <p className="hs-creds__lede">
                    The minimum purchase is 600 credits for ₹3,600, and that pack already includes 50
                    free credits. Use the + control to add more packs; each step adds 600 more
                    credits plus another 50 free.
                  </p>
                  <ul className="hs-creds__list">
                    <li>
                      <Check size={12} strokeWidth={2.8} /> 1 credit = 1 AI call minute
                    </li>
                    <li>
                      <Check size={12} strokeWidth={2.8} /> Free credits never expire while the plan is
                      active
                    </li>
                    <li>
                      <Check size={12} strokeWidth={2.8} /> Credits work across all three seat tiers
                    </li>
                  </ul>
                </div>

                <div className="hs-creds__panel">
                  <span className="hs-creds__panel-label">Choose your monthly pack</span>

                  <div className="hs-creds__stepper">
                    <button
                      type="button"
                      className="hs-creds__step-btn"
                      onClick={() => setCreditPacks((p) => Math.max(1, p - 1))}
                      disabled={creditPacks <= 1}
                      aria-label="Remove one credit pack"
                    >
                      <Minus size={16} />
                    </button>

                    <div className="hs-creds__pack">
                      <div className="hs-creds__credits">
                        {fmt(credits)} <span>credits</span>
                      </div>
                      <div className="hs-creds__bonus">+ {fmt(bonusCredits)} credits free</div>
                    </div>

                    <button
                      type="button"
                      className="hs-creds__step-btn"
                      onClick={() => setCreditPacks((p) => Math.min(CREDIT_MAX_PACKS, p + 1))}
                      disabled={creditPacks >= CREDIT_MAX_PACKS}
                      aria-label="Add one credit pack"
                    >
                      <Plus size={16} />
                    </button>
                  </div>

                  <div className="hs-creds__minutes">
                    {fmt(credits + bonusCredits)} AI call minutes at ₹{CREDIT_RATE}/min
                  </div>

                  <div className="hs-creds__total">
                    <span>Total</span>
                    <strong>₹{fmt(creditPrice)}</strong>
                    <span className="hs-creds__unit">/ month · incl. 18% GST</span>
                  </div>

                  <button type="button" className="hs-creds__cta" onClick={goToLogin}>
                    <span>Get Started</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}

        <p className="hs-price__note">
          * All plan prices are per month, per user, and include 18% GST. Basic starts at the 5-user
          minimum. AI calling is charged at ₹6 per minute from your credit balance — the minimum pack
          is 600 credits (₹3,600) with 50 free credits, and every additional pack adds another 50
          free. The one-time setup charge is billed separately from the monthly plan.
        </p>

        {/* ══════════════════════════════════════════════
            TRUST FOOTER & ASSURANCE
            ══════════════════════════════════════════════ */}
        <div className="hs-price__trust">
          <span>
            <ShieldCheck size={15} />
            Setup Charges Billed Separately
          </span>
          <span className="hs-price__dot">•</span>
          <span>
            <Zap size={15} />
            Paid Plans Only — No Free Trial
          </span>
        </div>

        {/* ══════════════════════════════════════════════
            ONE-TIME SETUP & HANDOVER
            ══════════════════════════════════════════════ */}
        <div className="hs-setup">
          <div className="hs-setup__body">
            <span className="hs-setup__eyebrow">One-Time Setup</span>
            <h3 className="hs-setup__title">We set everything up and hand it over to you</h3>
            <p className="hs-setup__lede">
              Our team configures the whole CRM, imports your lead sheets, connects WhatsApp and
              Meta, creates your users and departments, trains your team and hands over a working
              account — ready to use from day one.
            </p>
            <ul className="hs-setup__list">
              <li>
                <Check size={12} strokeWidth={2.8} />
                Account setup &amp; branding
              </li>
              <li>
                <Check size={12} strokeWidth={2.8} />
                Lead sheets &amp; data import
              </li>
              <li>
                <Check size={12} strokeWidth={2.8} />
                WhatsApp, Meta &amp; email connections
              </li>
              <li>
                <Check size={12} strokeWidth={2.8} />
                Users, departments &amp; permissions
              </li>
              <li>
                <Check size={12} strokeWidth={2.8} />
                Team training &amp; handover
              </li>
            </ul>
          </div>

          <div className="hs-setup__price">
            <span className="hs-setup__price-label">One-time setup charge</span>
            <div className="hs-setup__amount-row">
              <span className="hs-setup__currency">₹</span>
              <span className="hs-setup__amount">14,999</span>
            </div>
            <span className="hs-setup__unit">one-time · incl. 18% GST</span>
            <span className="hs-setup__hosting">Domain &amp; hosting are arranged by you</span>
            <button type="button" className="hs-setup__cta" onClick={goToLogin}>
              <span>Get Started</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>

      <style>{`
        .hs-price {
          position: relative;
          background: var(--hs-white);
          padding: clamp(56px, 7vw, 96px) 0;
          font-family: var(--hs-ui);
          overflow: hidden;
        }
        .hs-price__inner {
          position: relative;
          z-index: 1;
          max-width: 1300px;
          margin: 0 auto;
          padding: 0 clamp(16px, 3vw, 40px);
        }

        /* ── header ─────────────────────────────────────────────── */
        .hs-price__head {
          text-align: center;
          max-width: 720px;
          margin: 0 auto clamp(20px, 2.6vw, 30px);
        }
        .hs-price__title {
          margin: 22px 0 14px;
          font-family: var(--hs-serif);
          font-weight: 400;
          font-size: clamp(30px, 4vw, 46px);
          line-height: 1.1;
          letter-spacing: -0.015em;
          color: var(--hs-navy);
        }
        .hs-price__lede {
          margin: 0 auto;
          max-width: 640px;
          font-size: 16px;
          line-height: 1.75;
          color: var(--hs-muted);
        }

        /* ── product plan blocks ────────────────────────────────── */
        .hs-plan {
          margin-top: clamp(36px, 4.4vw, 56px);
          padding-top: clamp(28px, 3.4vw, 42px);
          border-top: 1px solid var(--hs-line);
        }
        .hs-plan:first-of-type { border-top: none; padding-top: 0; }
        .hs-plan__head {
          text-align: center;
          max-width: 760px;
          margin: 0 auto clamp(20px, 2.4vw, 30px);
        }
        .hs-plan__eyebrow {
          display: inline-block;
          margin-bottom: 8px;
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: .12em;
          text-transform: uppercase;
          color: var(--hs-orange-active);
        }
        .hs-plan__title {
          margin: 0 0 8px;
          font-family: var(--hs-serif);
          font-weight: 400;
          font-size: clamp(22px, 2.6vw, 32px);
          line-height: 1.15;
          letter-spacing: -0.01em;
          color: var(--hs-navy);
        }
        .hs-plan__tag {
          display: inline-block;
          margin-bottom: 10px;
          padding: 3px 10px;
          border-radius: 4px;
          background: var(--hs-canvas);
          border: 1px solid var(--hs-line);
          color: var(--hs-muted);
          font-size: 10.5px;
          font-weight: 650;
        }
        .hs-plan__blurb {
          margin: 0 auto;
          max-width: 660px;
          font-size: 13.5px;
          line-height: 1.7;
          color: var(--hs-muted);
        }
        .hs-plan__pills {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 8px;
          margin-top: 14px;
        }
        .hs-plan__pill {
          padding: 5px 11px;
          border-radius: 999px;
          background: var(--hs-canvas);
          border: 1px solid var(--hs-line);
          font-size: 11.5px;
          font-weight: 650;
          color: var(--hs-navy-soft);
        }
        .hs-plan__inherits {
          display: inline-flex;
          align-items: flex-start;
          gap: 8px;
          margin-top: 16px;
          padding: 7px 14px;
          border-radius: 8px;
          background: var(--hs-orange-soft);
          border: 1px solid var(--hs-orange-line);
          font-size: 12.5px;
          line-height: 1.5;
          color: var(--hs-navy-soft);
          text-align: left;
        }
        .hs-plan__inherits strong { font-weight: 700; color: var(--hs-navy); }

        /* ── cards ─────────────────────────────────────────────── */
        .hs-price__card {
          height: 100%;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 28px 26px;
          background: var(--hs-white);
          border: 1px solid var(--hs-line);
          border-radius: 12px;
          box-shadow: 0 1px 2px rgba(33, 51, 67, .05);
          transition: transform .3s cubic-bezier(0.22, 1, 0.36, 1), box-shadow .3s ease, border-color .3s ease;
        }
        .hs-price__card:hover {
          transform: translateY(-4px);
          box-shadow: 0 18px 44px -24px rgba(33, 51, 67, .35);
        }
        .hs-price__card--popular {
          background: linear-gradient(180deg, var(--hs-orange-soft) 0%, var(--hs-white) 42%);
          border: 1.5px solid var(--hs-orange);
          box-shadow: 0 22px 54px -30px rgba(255, 92, 53, .55), 0 2px 10px rgba(33, 51, 67, .04);
        }
        .hs-price__card--popular:hover {
          box-shadow: 0 28px 62px -28px rgba(255, 92, 53, .6), 0 4px 16px rgba(33, 51, 67, .06);
        }

        .hs-price__name-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 8px;
        }
        .hs-price__name {
          margin: 0;
          font-size: 21px;
          font-weight: 700;
          letter-spacing: -0.02em;
          color: var(--hs-navy);
        }
        .hs-price__tag {
          padding: 3px 8px;
          border-radius: 4px;
          background: var(--hs-canvas);
          border: 1px solid var(--hs-line);
          color: var(--hs-muted);
          font-size: 10.5px;
          font-weight: 650;
        }
        .hs-price__tag--popular {
          background: var(--hs-orange-soft);
          border-color: var(--hs-orange-line);
          color: var(--hs-orange-active);
        }

        .hs-price__figures {
          padding: 18px 0;
          margin: 14px 0 24px;
          border-top: 1px solid var(--hs-line);
          border-bottom: 1px solid var(--hs-line);
        }
        .hs-price__amount-row { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; }
        .hs-price__currency { font-size: 22px; font-weight: 500; color: var(--hs-muted); }
        .hs-price__amount {
          font-family: var(--hs-serif);
          font-size: clamp(34px, 3.4vw, 44px);
          font-weight: 600;
          line-height: 1;
          letter-spacing: -0.02em;
          color: var(--hs-navy);
        }
        .hs-price__unit { font-size: 12.5px; font-weight: 600; color: var(--hs-muted); }
        .hs-price__billing {
          display: flex;
          align-items: center;
          gap: 5px;
          margin-top: 8px;
          font-size: 12px;
          font-weight: 600;
          color: var(--hs-forest);
        }
        .hs-price__gst {
          margin-top: 6px;
          font-size: 11.5px;
          font-weight: 600;
          letter-spacing: .01em;
          color: var(--hs-muted);
        }

        /* ── plan limits ───────────────────────────────────────── */
        .hs-price__limits {
          display: flex;
          flex-direction: column;
          gap: 9px;
          margin-bottom: 26px;
          padding: 14px 15px;
          background: var(--hs-canvas);
          border: 1px solid var(--hs-line);
          border-radius: 8px;
        }
        .hs-price__card--popular .hs-price__limits {
          background: rgba(255, 255, 255, .72);
        }
        .hs-price__limit {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 14px;
          font-size: 12.5px;
          line-height: 1.35;
        }
        .hs-price__limit-label {
          color: var(--hs-muted);
          font-weight: 600;
        }
        .hs-price__limit-value {
          color: var(--hs-navy);
          font-weight: 700;
          text-align: right;
        }

        /* ── feature groups ───────────────────────────────────── */
        .hs-price__group + .hs-price__group { margin-top: 20px; }
        .hs-price__group-title {
          margin: 0 0 10px;
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: .10em;
          text-transform: uppercase;
          color: var(--hs-navy);
          opacity: .5;
        }
        .hs-price__features { margin-bottom: 30px; }
        .hs-price__features ul {
          display: flex;
          flex-direction: column;
          gap: 11px;
          margin: 0;
          padding: 0;
          list-style: none;
        }
        .hs-price__features li {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          font-size: 13.5px;
          line-height: 1.5;
          color: var(--hs-navy-soft);
        }
        .hs-price__tick {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 18px;
          height: 18px;
          flex: 0 0 auto;
          margin-top: 1px;
          border-radius: 50%;
          background: var(--hs-canvas);
          color: var(--hs-navy);
        }
        .hs-price__tick--popular { background: var(--hs-orange-soft); color: var(--hs-orange-active); }

        /* ── CTA ───────────────────────────────────────────────── */
        .hs-price__cta {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
          padding: 14px 20px;
          border-radius: 5px;
          border: 1.5px solid var(--hs-line-strong);
          background: var(--hs-white);
          color: var(--hs-navy);
          font-family: inherit;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          transition: background .18s ease, color .18s ease, border-color .18s ease, box-shadow .18s ease;
        }
        .hs-price__cta:hover {
          background: var(--hs-forest);
          border-color: var(--hs-forest);
          color: #fff;
        }
        .hs-price__cta--primary {
          background: var(--hs-orange);
          border-color: var(--hs-orange);
          color: #fff;
          box-shadow: 0 10px 26px -14px rgba(255, 92, 53, .8);
        }
        .hs-price__cta--primary:hover {
          background: var(--hs-orange-hover);
          border-color: var(--hs-orange-hover);
          color: #fff;
          box-shadow: 0 14px 32px -12px rgba(255, 92, 53, .8);
        }

        /* ── AI credits calculator ─────────────────────────────── */
        .hs-creds {
          display: grid;
          grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
          gap: clamp(20px, 2.6vw, 34px);
          margin-top: 24px;
          padding: clamp(20px, 2.6vw, 30px);
          border: 1px solid var(--hs-line);
          border-radius: 12px;
          background: var(--hs-canvas);
        }
        .hs-creds__eyebrow {
          display: inline-block;
          margin-bottom: 10px;
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: .10em;
          text-transform: uppercase;
          color: var(--hs-orange-active);
        }
        .hs-creds__title {
          margin: 0 0 10px;
          font-family: var(--hs-serif);
          font-weight: 400;
          font-size: clamp(19px, 2vw, 24px);
          line-height: 1.3;
          letter-spacing: -0.01em;
          color: var(--hs-navy);
        }
        .hs-creds__lede {
          margin: 0 0 14px;
          font-size: 13px;
          line-height: 1.7;
          color: var(--hs-muted);
        }
        .hs-creds__list {
          display: flex;
          flex-direction: column;
          gap: 7px;
          margin: 0;
          padding: 0;
          list-style: none;
        }
        .hs-creds__list li {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          font-size: 12.5px;
          line-height: 1.5;
          color: var(--hs-navy-soft);
        }
        .hs-creds__list svg { flex: 0 0 auto; margin-top: 3px; color: var(--hs-forest); }

        .hs-creds__panel {
          display: flex;
          flex-direction: column;
          gap: 10px;
          padding: 18px;
          border: 1px solid var(--hs-line);
          border-radius: 10px;
          background: var(--hs-white);
        }
        .hs-creds__panel-label {
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: .08em;
          text-transform: uppercase;
          color: var(--hs-muted);
        }
        .hs-creds__stepper {
          display: grid;
          grid-template-columns: 40px minmax(0, 1fr) 40px;
          align-items: center;
          gap: 10px;
        }
        .hs-creds__step-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 40px;
          height: 40px;
          border-radius: 8px;
          border: 1.5px solid var(--hs-line-strong);
          background: var(--hs-white);
          color: var(--hs-navy);
          cursor: pointer;
          transition: background .18s ease, border-color .18s ease, color .18s ease;
        }
        .hs-creds__step-btn:hover:not(:disabled) {
          background: var(--hs-forest);
          border-color: var(--hs-forest);
          color: #fff;
        }
        .hs-creds__step-btn:disabled { opacity: .4; cursor: not-allowed; }
        .hs-creds__pack { text-align: center; }
        .hs-creds__credits {
          font-family: var(--hs-serif);
          font-size: clamp(24px, 2.4vw, 30px);
          font-weight: 600;
          line-height: 1;
          letter-spacing: -0.02em;
          color: var(--hs-navy);
        }
        .hs-creds__credits span {
          font-family: var(--hs-ui);
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 0;
          color: var(--hs-muted);
        }
        .hs-creds__bonus {
          margin-top: 5px;
          font-size: 12px;
          font-weight: 700;
          color: var(--hs-forest);
        }
        .hs-creds__minutes {
          text-align: center;
          font-size: 11.5px;
          font-weight: 600;
          color: var(--hs-muted);
        }
        .hs-creds__total {
          display: flex;
          align-items: baseline;
          justify-content: center;
          flex-wrap: wrap;
          gap: 6px;
          padding-top: 10px;
          border-top: 1px solid var(--hs-line);
          font-size: 12px;
          font-weight: 600;
          color: var(--hs-muted);
        }
        .hs-creds__total strong {
          font-family: var(--hs-serif);
          font-size: 28px;
          font-weight: 600;
          letter-spacing: -0.02em;
          color: var(--hs-navy);
        }
        .hs-creds__unit { font-size: 11px; }
        .hs-creds__cta {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
          margin-top: 4px;
          padding: 12px 18px;
          border-radius: 5px;
          border: 1.5px solid var(--hs-orange);
          background: var(--hs-orange);
          color: #fff;
          font-family: inherit;
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
          transition: background .18s ease, border-color .18s ease;
        }
        .hs-creds__cta:hover { background: var(--hs-orange-hover); border-color: var(--hs-orange-hover); }

        /* ── trust strip + note ────────────────────────────────── */
        .hs-price__note {
          margin: 24px auto 0;
          max-width: 760px;
          text-align: center;
          font-size: 12.5px;
          line-height: 1.65;
          color: var(--hs-muted);
        }
        .hs-price__trust {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 24px;
          margin-top: clamp(28px, 3.4vw, 44px);
          padding: 16px 24px;
          border: 1px solid var(--hs-line);
          border-radius: 10px;
          background: var(--hs-canvas);
          font-size: 12.5px;
          font-weight: 600;
          color: var(--hs-navy-soft);
        }
        .hs-price__trust span { display: inline-flex; align-items: center; gap: 7px; }
        .hs-price__trust svg { color: var(--hs-orange-active); }
        .hs-price__dot { color: var(--hs-line-strong); }

        /* ── one-time setup & handover ──────────────────────────── */
        .hs-setup {
          display: grid;
          grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr);
          gap: 28px;
          margin-top: clamp(28px, 3.4vw, 44px);
          padding: clamp(22px, 2.6vw, 32px);
          border: 1px solid var(--hs-line);
          border-radius: 12px;
          background: var(--hs-canvas);
        }
        .hs-setup__eyebrow {
          display: inline-block;
          margin-bottom: 10px;
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: .10em;
          text-transform: uppercase;
          color: var(--hs-orange-active);
        }
        .hs-setup__title {
          margin: 0 0 10px;
          font-family: var(--hs-serif);
          font-weight: 400;
          font-size: clamp(20px, 2vw, 26px);
          line-height: 1.25;
          letter-spacing: -0.01em;
          color: var(--hs-navy);
        }
        .hs-setup__lede {
          margin: 0 0 16px;
          max-width: 660px;
          font-size: 13.5px;
          line-height: 1.7;
          color: var(--hs-muted);
        }
        .hs-setup__list {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 8px 18px;
          margin: 0;
          padding: 0;
          list-style: none;
        }
        .hs-setup__list li {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          font-size: 13px;
          line-height: 1.5;
          color: var(--hs-navy-soft);
        }
        .hs-setup__list svg {
          flex: 0 0 auto;
          margin-top: 3px;
          color: var(--hs-forest);
        }
        .hs-setup__price {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          justify-content: center;
          gap: 4px;
          padding-left: 28px;
          border-left: 1px solid var(--hs-line);
        }
        .hs-setup__price-label {
          font-size: 11px;
          font-weight: 700;
          letter-spacing: .08em;
          text-transform: uppercase;
          color: var(--hs-muted);
        }
        .hs-setup__amount-row { display: flex; align-items: baseline; gap: 4px; }
        .hs-setup__currency { font-size: 20px; font-weight: 500; color: var(--hs-muted); }
        .hs-setup__amount {
          font-family: var(--hs-serif);
          font-size: clamp(32px, 3.2vw, 40px);
          font-weight: 600;
          line-height: 1;
          letter-spacing: -0.02em;
          color: var(--hs-navy);
        }
        .hs-setup__unit { font-size: 12.5px; font-weight: 600; color: var(--hs-forest); }
        .hs-setup__hosting {
          margin-top: 6px;
          font-size: 12px;
          line-height: 1.5;
          color: var(--hs-muted);
        }
        .hs-setup__cta {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
          margin-top: 16px;
          padding: 12px 18px;
          border-radius: 5px;
          border: 1.5px solid var(--hs-forest);
          background: var(--hs-forest);
          color: #fff;
          font-family: inherit;
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
          transition: background .18s ease, border-color .18s ease;
        }
        .hs-setup__cta:hover {
          background: var(--hs-navy);
          border-color: var(--hs-navy);
        }
        @media (max-width: 900px) {
          .hs-setup { grid-template-columns: 1fr; gap: 20px; }
          .hs-setup__price {
            padding-left: 0;
            padding-top: 20px;
            border-left: none;
            border-top: 1px solid var(--hs-line);
          }
          .hs-setup__list { grid-template-columns: 1fr; }
          .hs-creds { grid-template-columns: 1fr; }
        }

        /* ── grid ──────────────────────────────────────────────── */
        .pricing-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 24px;
          align-items: stretch;
          width: 100%;
        }
        @media (max-width: 1140px) {
          .pricing-grid { grid-template-columns: 1fr; max-width: 520px; margin: 0 auto; gap: 28px; }
        }
        @media (max-width: 680px) {
          .pricing-grid { grid-template-columns: 1fr; max-width: 100%; gap: 20px; }
        }
      `}</style>
    </section>
  );
};

export default PricingSection;
