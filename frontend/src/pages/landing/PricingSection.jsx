import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, CheckCircle2, Sparkles, Zap, ShieldCheck, ArrowRight, Plus, Minus } from 'lucide-react';
import { SpotlightCard } from '../../components/ui/SpotlightCard';

const fmt = (n) => n.toLocaleString('en-IN');

// ── Seats ────────────────────────────────────────────────────────────────────
// Every plan is billed per user per month. Seats move in steps of 5 (5 → 10 → 15)
// and the per-user rate drops at each step, so only the three published rates apply.
const MIN_USERS = 5;
const MAX_USERS = 15;
const SEAT_STEP = 5;

// ── AI calling credits (Premium add-on) ─────────────────────────────────────
// ₹6 per minute. Each pack = 600 credits (₹3,600) + 50 free credits.
const CREDIT_PACK = 600;
const CREDIT_BONUS = 50;
const CREDIT_RATE = 6;
const CREDIT_MAX_PACKS = 3;

const seatBand = (seats, users) =>
  seats.reduce((band, seat) => (users >= seat.users ? seat : band), seats[0]);

// ── Three products, one card each ───────────────────────────────────────────
// Product 01 Basic → Product 02 Standard → Product 03 Premium. Every price is a
// per-user monthly price on annual billing and already includes 18% GST.
const PLANS = [
  {
    id: 'basic',
    eyebrow: 'Product 01',
    name: 'Basic',
    headline: 'Manual CRM',
    tag: 'Entry plan',
    popular: false,
    seats: [
      { users: 5, rate: 499 },
      { users: 10, rate: 399 },
      { users: 15, rate: 299 },
    ],
    inherits: null,
    limits: () => [
      { label: 'Leads & Campaigns', value: '2 campaigns · 1,000 leads' },
      { label: 'Meta Sheet Integrations', value: '2 sheets · 500 leads each' },
    ],
    featuresLabel: 'What you get',
    features: [
      'Dashboard, departments & roles',
      'TODO, calendar & daily schedule',
      'Email CRM',
      'Leads: manual add or Excel import',
      'Contacts book',
      'Attendance & live tracking',
      'Manual calling & recordings',
      'Quotation, invoice & fee receipts',
      'Payslips & offer letters',
    ],
  },
  {
    id: 'standard',
    eyebrow: 'Product 02',
    name: 'Standard',
    headline: 'WhatsApp Automation',
    tag: 'Most picked',
    popular: true,
    seats: [
      { users: 5, rate: 699, blasts: 500, conversations: 5000 },
      { users: 10, rate: 599, blasts: 1500, conversations: 15000 },
      { users: 15, rate: 499, blasts: 2500, conversations: 25000 },
    ],
    inherits: 'Everything in Basic — every feature, unchanged',
    limits: ({ band }) => [
      { label: 'Leads & Campaigns', value: '6 campaigns · 2,000 leads' },
      { label: 'Meta Sheet Integrations', value: '6 sheets · 1,000 leads each' },
      { label: 'WhatsApp Blasting', value: `${fmt(band.blasts)} contacts` },
      { label: 'Conversations', value: fmt(band.conversations) },
    ],
    featuresLabel: 'Added in Standard',
    features: [
      'WhatsApp blasts, templates & scheduling',
      '20 automated chat bots',
      'Leaderboard & team reports',
      'Coverage maps & idle-lead tracking',
      'Android app & push notifications',
      'AI transcripts & call summaries',
      'B2B quote, invoice & HR letters',
    ],
  },
  {
    id: 'premium',
    eyebrow: 'Product 03',
    name: 'Premium',
    headline: 'AI Calling',
    tag: 'Full automation',
    popular: false,
    seats: [
      { users: 5, rate: 899, blasts: 700, conversations: 7000 },
      { users: 10, rate: 799, blasts: 1700, conversations: 17000 },
      { users: 15, rate: 699, blasts: 2700, conversations: 27000 },
    ],
    inherits: 'Everything in Standard — every feature, unchanged',
    limits: ({ band }) => [
      { label: 'Leads & Campaigns', value: 'Unlimited' },
      { label: 'Meta Sheet Integrations', value: 'Unlimited' },
      { label: 'WhatsApp Blasting', value: `${fmt(band.blasts)} contacts` },
      { label: 'Conversations', value: fmt(band.conversations) },
      { label: 'AI Calling', value: '7,500 mins / month' },
      { label: 'Support', value: 'Dedicated manager' },
    ],
    featuresLabel: 'Added in Premium',
    features: [
      'AI calls, qualifies & logs each lead',
      'Hot leads handed over instantly',
      'Live AI call monitoring',
      'Recording, transcript & summary per call',
      '₹6/min after 7,500 · credits never expire',
      'API, webhooks & audit trail',
      'Custom fields, buttons & permissions',
      'Own private server',
      'Named manager, guaranteed reply',
    ],
  },
];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.7, delay },
});

function PlanCard({ plan, users, credit, onGetStarted }) {
  const band = seatBand(plan.seats, users);
  const ctx = { users, band };
  const total = users * band.rate;
  const grandTotal = credit ? total + credit.price : total;
  const limits = plan.limits(ctx);

  return (
    <SpotlightCard
      spotlightColor="rgba(255, 92, 53, 0.10)"
      className={`hs-price__card ${plan.popular ? 'hs-price__card--popular' : ''}`}
    >
      <div>
        <div className="hs-price__eyebrow-row">
          <span className="hs-price__eyebrow">{plan.eyebrow}</span>
          <span className={`hs-price__tag ${plan.popular ? 'hs-price__tag--popular' : ''}`}>
            {plan.tag}
          </span>
        </div>

        <h3 className="hs-price__name">{plan.name}</h3>
        <p className="hs-price__headline">{plan.headline}</p>

        {/* Price figures — always reflect the current seat count */}
        <div className="hs-price__figures">
          <div className="hs-price__amount-row">
            <span className="hs-price__currency">₹</span>
            <span className="hs-price__amount">{fmt(band.rate)}</span>
            <span className="hs-price__unit">/ user / mo</span>
          </div>

          <div className="hs-price__billing">
            <CheckCircle2 size={13} />
            <span>
              ₹{fmt(total)} / month for {users} users
            </span>
          </div>

          {credit && (
            <div className="hs-price__total">
              Total with credits <strong>₹{fmt(grandTotal)}</strong> / month
            </div>
          )}

          <div className="hs-price__gst">Inclusive of 18% GST · billed annually</div>
        </div>

        {/* AI calling credits — Premium only, feeds the total above */}
        {credit && (
          <div className="hs-cred">
            <div className="hs-cred__head">
              <span className="hs-cred__eyebrow">AI Calling Credits</span>
              <span className="hs-cred__rate">₹{CREDIT_RATE} / min</span>
            </div>

            <div className="hs-cred__stepper">
              <button
                type="button"
                className="hs-cred__btn"
                onClick={() => credit.onStep(-1)}
                disabled={credit.packs <= 1}
                aria-label="Remove one credit pack"
              >
                <Minus size={14} />
              </button>

              <div className="hs-cred__mid">
                <span className="hs-cred__count">
                  {fmt(credit.credits)} credits <em>+{fmt(credit.bonus)} free</em>
                </span>
                <span className="hs-cred__meta">
                  {fmt(credit.minutes)} AI call minutes · ₹{fmt(credit.price)} / month
                </span>
              </div>

              <button
                type="button"
                className="hs-cred__btn"
                onClick={() => credit.onStep(1)}
                disabled={credit.packs >= credit.max}
                aria-label="Add one credit pack"
              >
                <Plus size={14} />
              </button>
            </div>

            <p className="hs-cred__note">
              {CREDIT_PACK} credits + {CREDIT_BONUS} free per pack · up to {credit.max} packs a month
            </p>
          </div>
        )}

        {/* Cumulative scope — every plan keeps the plan below it in full */}
        {plan.inherits && (
          <div className="hs-price__inherits">
            <span className={`hs-price__tick ${plan.popular ? 'hs-price__tick--popular' : ''}`}>
              <Check size={12} strokeWidth={2.8} />
            </span>
            <span>{plan.inherits}</span>
          </div>
        )}

        {/* Plan limits — the numbers buyers compare first */}
        <div className="hs-price__limits">
          {limits.map((limit) => (
            <div className="hs-price__limit" key={limit.label}>
              <span className="hs-price__limit-label">{limit.label}</span>
              <span className="hs-price__limit-value">{limit.value}</span>
            </div>
          ))}
        </div>

        {/* Feature bullets — one flat list per card */}
        <div className="hs-price__features">
          <p className="hs-price__features-label">{plan.featuresLabel}</p>
          <ul>
            {plan.features.map((feat) => (
              <li key={feat}>
                <span className={`hs-price__tick ${plan.popular ? 'hs-price__tick--popular' : ''}`}>
                  <Check size={11} strokeWidth={3} />
                </span>
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <button
        type="button"
        className={`hs-price__cta ${plan.popular ? 'hs-price__cta--primary' : ''}`}
        onClick={onGetStarted}
      >
        <span>Get Started</span>
        <ArrowRight size={16} />
      </button>
    </SpotlightCard>
  );
}

export const PricingSection = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState(MIN_USERS);
  const [creditPacks, setCreditPacks] = useState(1);

  const goToLogin = () => navigate('/login');

  const stepUsers = (delta) =>
    setUsers((current) => Math.min(MAX_USERS, Math.max(MIN_USERS, current + delta)));

  // Credits are bought on top of the 7,500 AI minutes that ship with Premium.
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
            THREE PLANS · ONE PLATFORM
          </motion.span>

          <motion.h2 className="hs-price__title" {...fadeUp(0.1)}>
            Simple, Transparent Pricing
          </motion.h2>

          <motion.p className="hs-price__lede" {...fadeUp(0.2)}>
            Pick the manual CRM, add WhatsApp automation, or switch on AI calling. Priced per user —
            and the rate drops as your team grows.
          </motion.p>
        </div>

        {/* ══════════════════════════════════════════════
            SEAT COUNT — drives all three cards at once
            ══════════════════════════════════════════════ */}
        <div className="hs-seats">
          <div className="hs-seats__copy">
            <span className="hs-seats__label">Team size</span>
            <span className="hs-seats__hint">
              {MIN_USERS} to {MAX_USERS} users, in steps of {SEAT_STEP} — the per-user rate drops at
              every step
            </span>
          </div>

          <div className="hs-seats__stepper">
            <button
              type="button"
              className="hs-seats__btn"
              onClick={() => stepUsers(-SEAT_STEP)}
              disabled={users <= MIN_USERS}
              aria-label="Remove five users"
            >
              <Minus size={16} />
            </button>

            <div className="hs-seats__value">
              {users}
              <span>users</span>
            </div>

            <button
              type="button"
              className="hs-seats__btn"
              onClick={() => stepUsers(SEAT_STEP)}
              disabled={users >= MAX_USERS}
              aria-label="Add five users"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>

        {/* ══════════════════════════════════════════════
            BASIC · STANDARD · PREMIUM
            ══════════════════════════════════════════════ */}
        <div className="pricing-grid">
          {PLANS.map((plan, idx) => (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
              style={{ height: '100%' }}
            >
              <PlanCard
                plan={plan}
                users={users}
                credit={
                  plan.id === 'premium'
                    ? {
                        packs: creditPacks,
                        credits,
                        bonus: bonusCredits,
                        minutes: credits + bonusCredits,
                        price: creditPrice,
                        max: CREDIT_MAX_PACKS,
                        onStep: (delta) =>
                          setCreditPacks((p) =>
                            Math.min(CREDIT_MAX_PACKS, Math.max(1, p + delta)),
                          ),
                      }
                    : null
                }
                onGetStarted={goToLogin}
              />
            </motion.div>
          ))}
        </div>

        <p className="hs-price__note">
          * Prices are per user, per month, on annual billing and inclusive of 18% GST. Seats are
          sold in steps of {SEAT_STEP} ({MIN_USERS}, 10 or {MAX_USERS} users) and the rate drops at
          every step. Premium totals include the AI credits bought in its card; minutes beyond those
          credits and the 7,500 included are billed at ₹{CREDIT_RATE} per minute. Setup is charged
          separately.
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
          <span className="hs-price__dot">•</span>
          <span>
            <CheckCircle2 size={15} />
            No Lock-In · GST Invoice For Every Payment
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
          margin: 0 auto clamp(28px, 3.4vw, 40px);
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

        /* ── seat stepper ─────────────────────────────────────────── */
        .hs-seats {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          flex-wrap: wrap;
          max-width: 720px;
          margin: 0 auto clamp(24px, 3vw, 34px);
          padding: 14px 18px;
          border: 1px solid var(--hs-line);
          border-radius: 10px;
          background: var(--hs-canvas);
        }
        .hs-seats__copy { display: flex; flex-direction: column; gap: 3px; }
        .hs-seats__label {
          font-size: 11.5px;
          font-weight: 700;
          letter-spacing: .08em;
          text-transform: uppercase;
          color: var(--hs-muted);
        }
        .hs-seats__hint {
          font-size: 13px;
          line-height: 1.5;
          color: var(--hs-navy-soft);
        }
        .hs-seats__stepper {
          display: grid;
          grid-template-columns: 40px minmax(0, 1fr) 40px;
          align-items: center;
          gap: 10px;
          min-width: 190px;
        }
        .hs-seats__btn {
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
        .hs-seats__btn:hover:not(:disabled) {
          background: var(--hs-forest);
          border-color: var(--hs-forest);
          color: #fff;
        }
        .hs-seats__btn:disabled { opacity: .35; cursor: not-allowed; }
        .hs-seats__value {
          display: flex;
          align-items: baseline;
          justify-content: center;
          gap: 5px;
          font-family: var(--hs-serif);
          font-size: 26px;
          font-weight: 600;
          line-height: 1;
          letter-spacing: -0.02em;
          color: var(--hs-navy);
        }
        .hs-seats__value span {
          font-family: var(--hs-ui);
          font-size: 11.5px;
          font-weight: 600;
          letter-spacing: 0;
          color: var(--hs-muted);
        }

        /* ── grid ──────────────────────────────────────────────── */
        .pricing-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 24px;
          align-items: stretch;
          width: 100%;
        }

        /* ── cards ─────────────────────────────────────────────── */
        /* One shared height across the row: the CTA always sits on the same line. */
        .hs-price__card {
          height: 100%;
          display: flex;
          flex-direction: column;
          padding: 22px;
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

        .hs-price__eyebrow-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 10px;
        }
        .hs-price__eyebrow {
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: .12em;
          text-transform: uppercase;
          color: var(--hs-orange-active);
        }
        .hs-price__tag {
          padding: 3px 8px;
          border-radius: 4px;
          background: var(--hs-canvas);
          border: 1px solid var(--hs-line);
          color: var(--hs-muted);
          font-size: 10.5px;
          font-weight: 650;
          white-space: nowrap;
        }
        .hs-price__tag--popular {
          background: var(--hs-orange-soft);
          border-color: var(--hs-orange-line);
          color: var(--hs-orange-active);
        }

        .hs-price__name {
          margin: 0;
          font-size: 22px;
          font-weight: 700;
          letter-spacing: -0.02em;
          color: var(--hs-navy);
        }
        .hs-price__headline {
          margin: 4px 0 0;
          font-size: 14px;
          font-weight: 650;
          letter-spacing: .01em;
          color: var(--hs-muted);
        }

                .hs-price__figures {
          padding: 13px 0;
          margin: 13px 0 14px;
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
        .hs-price__unit { font-size: 13.5px; font-weight: 600; color: var(--hs-muted); }
        .hs-price__billing {
          display: flex;
          align-items: flex-start;
          gap: 5px;
          margin-top: 7px;
          font-size: 12.5px;
          font-weight: 600;
          line-height: 1.45;
          color: var(--hs-forest);
        }
        .hs-price__billing svg { flex: 0 0 auto; margin-top: 2px; }
        .hs-price__gst {
          margin-top: 5px;
          font-size: 12px;
          font-weight: 600;
          letter-spacing: .01em;
          color: var(--hs-muted);
        }

        /* ── plan limits ───────────────────────────────────────── */
        .hs-price__limits {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 1px;
          margin-bottom: 13px;
          padding: 1px;
          background: var(--hs-line);
          border: 1px solid var(--hs-line);
          border-radius: 8px;
          overflow: hidden;
        }
        .hs-price__card--popular .hs-price__limits { background: var(--hs-orange-line); }
        .hs-price__limit {
          display: flex;
          flex-direction: column;
          gap: 3px;
          padding: 8px 10px;
          background: var(--hs-canvas);
        }
        .hs-price__card--popular .hs-price__limit { background: rgba(255, 255, 255, .9); }
        .hs-price__limit--wide,
        .hs-price__limit:last-child:nth-child(odd) { grid-column: 1 / -1; }
        .hs-price__limit-label {
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .07em;
          text-transform: uppercase;
          color: var(--hs-muted);
        }
        .hs-price__limit-value {
          font-size: 13px;
          font-weight: 700;
          line-height: 1.35;
          color: var(--hs-navy);
        }

        /* ── inheritance banner ────────────────────────────────── */
        .hs-price__inherits {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          margin-bottom: 12px;
          padding: 8px 10px;
          border-radius: 8px;
          background: var(--hs-orange-soft);
          border: 1px solid var(--hs-orange-line);
          font-size: 12.5px;
          font-weight: 600;
          line-height: 1.45;
          color: var(--hs-navy-soft);
        }

        /* ── features ──────────────────────────────────────────── */
        .hs-price__features { margin-bottom: 20px; }
        .hs-price__features-label {
          margin: 0 0 10px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: .10em;
          text-transform: uppercase;
          color: var(--hs-navy);
          opacity: .45;
        }
        .hs-price__features ul {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin: 0;
          padding: 0;
          list-style: none;
        }
        .hs-price__features li {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          font-size: 14px;
          line-height: 1.45;
          color: var(--hs-navy-soft);
        }
        .hs-price__tick {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 16px;
          height: 16px;
          flex: 0 0 auto;
          margin-top: 3px;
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
          margin-top: auto;
          padding: 12px 18px;
          border-radius: 5px;
          border: 1.5px solid var(--hs-line-strong);
          background: var(--hs-white);
          color: var(--hs-navy);
          font-family: inherit;
          font-size: 14.5px;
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

        /* ── AI calling credits (Premium only) ────────────────── */
        .hs-cred {
          margin-bottom: 14px;
          padding: 11px;
          border: 1px solid var(--hs-orange-line);
          border-radius: 8px;
          background: var(--hs-white);
        }
        .hs-cred__head {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 8px;
          margin-bottom: 9px;
        }
        .hs-cred__eyebrow {
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .09em;
          text-transform: uppercase;
          color: var(--hs-orange-active);
        }
        .hs-cred__rate {
          font-size: 10.5px;
          font-weight: 700;
          color: var(--hs-muted);
        }
        .hs-cred__stepper {
          display: grid;
          grid-template-columns: 30px minmax(0, 1fr) 30px;
          align-items: center;
          gap: 8px;
        }
        .hs-cred__btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 30px;
          height: 30px;
          border-radius: 6px;
          border: 1.5px solid var(--hs-line-strong);
          background: var(--hs-white);
          color: var(--hs-navy);
          cursor: pointer;
          transition: background .18s ease, border-color .18s ease, color .18s ease;
        }
        .hs-cred__btn:hover:not(:disabled) {
          background: var(--hs-forest);
          border-color: var(--hs-forest);
          color: #fff;
        }
        .hs-cred__btn:disabled { opacity: .35; cursor: not-allowed; }
        .hs-cred__mid {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
          text-align: center;
        }
        .hs-cred__count {
          font-size: 13px;
          font-weight: 700;
          line-height: 1.3;
          color: var(--hs-navy);
        }
        .hs-cred__count em {
          font-style: normal;
          font-weight: 700;
          color: var(--hs-forest);
        }
        .hs-cred__meta {
          font-size: 11px;
          font-weight: 600;
          line-height: 1.35;
          color: var(--hs-muted);
        }
        .hs-cred__note {
          margin: 8px 0 0;
          font-size: 10.5px;
          line-height: 1.45;
          text-align: center;
          color: var(--hs-muted);
        }

        /* Premium grand total — plan + credits */
        .hs-price__total {
          display: flex;
          align-items: baseline;
          gap: 6px;
          margin-top: 8px;
          padding-top: 8px;
          border-top: 1px dashed var(--hs-line);
          font-size: 12px;
          font-weight: 700;
          color: var(--hs-navy-soft);
        }
        .hs-price__total strong {
          font-family: var(--hs-serif);
          font-size: 20px;
          font-weight: 600;
          line-height: 1;
          letter-spacing: -0.02em;
          color: var(--hs-navy);
        }

        /* ── trust strip + note ────────────────────────────────── */
        .hs-price__note {
          margin: 20px auto 0;
          max-width: 780px;
          text-align: center;
          font-size: 13px;
          line-height: 1.6;
          color: var(--hs-muted);
        }
        .hs-price__trust {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 18px 24px;
          margin-top: clamp(22px, 2.6vw, 32px);
          padding: 14px 20px;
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

        /* ── responsive ────────────────────────────────────────── */
        @media (max-width: 1140px) {
          .pricing-grid { grid-template-columns: 1fr; max-width: 520px; margin: 0 auto; gap: 28px; }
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
        }
        @media (max-width: 680px) {
          .pricing-grid { grid-template-columns: 1fr; max-width: 100%; gap: 20px; }
          .hs-price__card { padding: 24px 20px; }
          .hs-seats { flex-direction: column; align-items: stretch; gap: 12px; }
          .hs-seats__stepper { min-width: 0; }
          .hs-price__limits { grid-template-columns: 1fr; }
        }
      `}</style>
    </section>
  );
};

export default PricingSection;
