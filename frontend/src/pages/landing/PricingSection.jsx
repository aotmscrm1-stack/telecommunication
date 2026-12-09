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
} from 'lucide-react';
import { SpotlightCard } from '../../components/ui/SpotlightCard';

const PRICING_TIERS = [
  {
    id: 'basic',
    name: 'Basic',
    tag: 'Manual CRM',
    description:
      'The complete manual CRM — dashboard, departments, leads, attendance, tracking and every finance document. No automation cost.',
    monthlyPrice: 999,
    yearlyPrice: 699,
    savingsText: 'Save ₹3,600/yr',
    popular: false,
    buttonText: 'Get Started',
    limits: [
      { label: 'Campaigns', value: '2 campaigns · 1,000 leads' },
      { label: 'Meta Sheets', value: '2 sheets · 500 leads each' },
    ],
    inherits: null,
    groups: [
      {
        title: 'Workspace & Team',
        items: [
          'Dashboard & Departments',
          'Team members with role-based access',
          'TODO list & Digital Calendar',
          'Daily Activity Schedule',
          'Email CRM',
        ],
      },
      {
        title: 'Leads & Campaigns',
        items: [
          'Add a lead one by one or import from Excel',
          '2 Meta Sheet integrations · 500 leads each',
          '2 campaigns · up to 1,000 leads',
          'Contacts book',
        ],
      },
      {
        title: 'Attendance & Tracking',
        items: [
          'Attendance punch-in / punch-out & records',
          'Live employee tracking',
        ],
      },
      {
        title: 'Finance & Documents',
        items: [
          'Quotation & Invoice',
          'Fee receipts & payslips',
          'Offer letters',
        ],
      },
    ],
  },
  {
    id: 'standard',
    name: 'Standard',
    tag: 'WhatsApp Automation',
    description:
      'Everything in Basic, plus WhatsApp automation, more lead volume, team performance reporting and recorded, transcribed calls.',
    monthlyPrice: 1899,
    yearlyPrice: 1299,
    savingsText: 'Save ₹7,200/yr · 32% Off',
    popular: true,
    buttonText: 'Get Started',
    limits: [
      { label: 'WhatsApp Blasting', value: '2,000 contacts' },
      { label: 'Conversations', value: '2,500' },
      { label: 'Campaigns', value: '6 campaigns · 2,000 leads' },
      { label: 'Meta Sheets', value: '6 sheets · 1,000 leads each' },
    ],
    inherits: 'Everything in Basic',
    groups: [
      {
        title: 'WhatsApp Automation',
        items: [
          'WhatsApp blast to 2,000 contacts',
          '2,500 WhatsApp conversations',
          '20 automated WhatsApp chat bots',
          'Templates, quick replies & scheduled sends',
        ],
      },
      {
        title: 'Reports & Team Performance',
        items: [
          'Leaderboard & performance dashboard',
          'Reports across leads, calls & attendance',
          'Interactive maps of team & lead coverage',
          'Team Operations & idle lead tracking',
        ],
      },
      {
        title: 'Calls',
        items: [
          'Call recordings with playback',
          'AI call transcripts & summaries',
        ],
      },
      {
        title: 'Extra Documents',
        items: [
          'B2B quotation & B2B invoice',
          'Experience, relieving & internship letters',
        ],
      },
    ],
  },
  {
    id: 'premium',
    name: 'Premium',
    tag: 'AI Calling',
    description:
      'Everything in Standard, plus an AI agent that calls, qualifies and logs leads on its own — running on a server dedicated to you.',
    monthlyPrice: 3499,
    yearlyPrice: 2499,
    savingsText: 'Save ₹12,000/yr',
    popular: false,
    buttonText: 'Get Started',
    limits: [
      { label: 'AI Calling', value: 'Included' },
      { label: 'Leads & Campaigns', value: 'Unlimited' },
      { label: 'Meta Sheet Integrations', value: 'Unlimited' },
      { label: 'Support', value: 'Dedicated manager' },
    ],
    voice: [
      {
        name: 'Expressive',
        price: '\u20b95 / min',
        desc: 'More expressive voices for everyday sales and support.',
      },
      {
        name: 'Lifelike',
        price: '\u20b96.8 / min',
        desc: 'Our most lifelike voices, for calls where the voice is the brand.',
      },
    ],
    inherits: 'Everything in Standard',
    groups: [
      {
        title: 'AI Calling',
        items: [
          'AI agent calls every new lead automatically',
          'It qualifies the lead and logs the outcome',
          'Hot leads are handed to your team instantly',
          'Recording, transcript & AI summary for each call',
          'Monitor AI calls live as they happen',
        ],
      },
      {
        title: 'Connect & Control',
        items: [
          'Connect the software you already use (API & webhooks)',
          'See who changed what, and when',
          'Add your own fields & buttons, and control who can use them',
        ],
      },
      {
        title: 'Hosting & Support',
        items: [
          'Your own server — no other company shares it',
          'One named manager who knows your setup',
          'Guaranteed reply time when something breaks',
        ],
      },
    ],
  },
];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.7, delay },
});

export const PricingSection = () => {
  const navigate = useNavigate();
  const [billingCycle, setBillingCycle] = useState('yearly'); // 'monthly' | 'yearly'
  const isYearly = billingCycle === 'yearly';

  return (
    <section id="pricing" className="hs-price">
      <div className="hs-price__inner">
        {/* ══════════════════════════════════════════════
            HEADER & TITLE
            ══════════════════════════════════════════════ */}
        <div className="hs-price__head">
          <motion.span className="hs-eyebrow" {...fadeUp(0)}>
            <Sparkles size={13} strokeWidth={2.4} />
            PRICING FOR THE WHOLE STACK
          </motion.span>

          <motion.h2 className="hs-price__title" {...fadeUp(0.1)}>
            Simple, Transparent Pricing
          </motion.h2>

          <motion.p className="hs-price__lede" {...fadeUp(0.2)}>
            Start with the manual CRM your floor needs today, then switch on WhatsApp automation and
            AI calling as the team grows. Every plan is cumulative — nothing is taken away. One-time
            setup charges are billed separately, with no hidden costs.
          </motion.p>
        </div>

        {/* ══════════════════════════════════════════════
            MONTHLY / YEARLY TOGGLE SWITCHER
            ══════════════════════════════════════════════ */}
        <div className="hs-price__toggle-wrap">
          <div className="hs-price__toggle">
            <button
              type="button"
              className="hs-price__toggle-btn"
              data-active={!isYearly}
              onClick={() => setBillingCycle('monthly')}
            >
              Monthly Billing
            </button>

            <button
              type="button"
              className="hs-price__toggle-btn"
              data-active={isYearly}
              onClick={() => setBillingCycle('yearly')}
            >
              Yearly Billing
              <span className="hs-price__save">SAVE UP TO 32%</span>
            </button>
          </div>
        </div>

        {/* ══════════════════════════════════════════════
            3-TIER PRICING CARDS
            ══════════════════════════════════════════════ */}
        <div className="pricing-grid">
          {PRICING_TIERS.map((tier, idx) => {
            const price = isYearly ? tier.yearlyPrice : tier.monthlyPrice;

            return (
              <motion.div
                key={tier.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.12 }}
                style={{ height: '100%' }}
              >
                <SpotlightCard
                  spotlightColor="rgba(255, 92, 53, 0.10)"
                  className={`hs-price__card ${tier.popular ? 'hs-price__card--popular' : ''}`}
                >
                  <div>
                    {/* Tier name */}
                    <div className="hs-price__name-row">
                      <h3 className="hs-price__name">{tier.name}</h3>
                      <span className={`hs-price__tag ${tier.popular ? 'hs-price__tag--popular' : ''}`}>
                        {tier.tag}
                      </span>
                    </div>

                    <p className="hs-price__desc">{tier.description}</p>

                    {/* Price figures */}
                    <div className="hs-price__figures">
                      <div className="hs-price__amount-row">
                        <span className="hs-price__currency">₹</span>
                        <span className="hs-price__amount">{price.toLocaleString('en-IN')}</span>
                        <span className="hs-price__unit">/ mo</span>
                      </div>

                      <div className={`hs-price__billing ${isYearly ? '' : 'hs-price__billing--muted'}`}>
                        {isYearly ? (
                          <>
                            <CheckCircle2 size={13} />
                            <span>Billed annually ({tier.savingsText})</span>
                          </>
                        ) : (
                          <span>Billed monthly · cancel anytime</span>
                        )}
                      </div>

                      <div className="hs-price__gst">+ 18% GST extra</div>
                    </div>

                    {/* Plan limits — the numbers buyers compare first */}
                    {tier.limits.length > 0 && (
                      <div className={`hs-price__limits ${tier.voice ? 'hs-price__limits--tight' : ''}`}>
                        {tier.limits.map((limit) => (
                          <div className="hs-price__limit" key={limit.label}>
                            <span className="hs-price__limit-label">{limit.label}</span>
                            <span className="hs-price__limit-value">{limit.value}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* AI voice — priced per calling minute */}
                    {tier.voice && (
                      <div className="hs-price__voice">
                        <div className="hs-price__voice-head">
                          <span className="hs-price__voice-title">AI Voice</span>
                          <span className="hs-price__voice-note">billed per minute</span>
                        </div>
                        {tier.voice.map((voice) => (
                          <div className="hs-price__voice-row" key={voice.name}>
                            <div className="hs-price__voice-main">
                              <span className="hs-price__voice-name">{voice.name}</span>
                              <span className="hs-price__voice-price">{voice.price}</span>
                            </div>
                            <p className="hs-price__voice-desc">{voice.desc}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Feature bullets, grouped so the card stays scannable */}
                    <div className="hs-price__features">
                      {tier.inherits ? (
                        <div className="hs-price__inherits">
                          <span className="hs-price__tick hs-price__tick--popular">
                            <Check size={12} strokeWidth={2.8} />
                          </span>
                          <span>
                            <strong>{tier.inherits}</strong> — every feature, unchanged
                          </span>
                        </div>
                      ) : (
                        <div className="hs-price__features-label">What you get</div>
                      )}

                      {tier.groups.map((group) => (
                        <div className="hs-price__group" key={group.title}>
                          <p className="hs-price__group-title">{group.title}</p>
                          <ul>
                            {group.items.map((feat) => (
                              <li key={feat}>
                                <span
                                  className={`hs-price__tick ${tier.popular ? 'hs-price__tick--popular' : ''}`}
                                >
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

                  {/* Action CTA */}
                  <button
                    type="button"
                    className={`hs-price__cta ${tier.popular ? 'hs-price__cta--primary' : ''}`}
                    onClick={() => navigate('/login')}
                  >
                    <span>{tier.buttonText}</span>
                    <ArrowRight size={16} />
                  </button>
                </SpotlightCard>
              </motion.div>
            );
          })}
        </div>

        <p className="hs-price__note">
          * All plan prices exclude 18% GST. AI calling minutes are billed per minute as used. The
          one-time setup charge is billed separately from the monthly plan, and a GST invoice is
          issued for every payment.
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
              <span className="hs-setup__amount">1,4999</span>
            </div>
            <span className="hs-setup__unit">one-time · + 18% GST</span>
            <span className="hs-setup__hosting">Domain &amp; hosting are arranged by you</span>
            <button type="button" className="hs-setup__cta" onClick={() => navigate('/login')}>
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
          margin: 0 auto clamp(28px, 3.4vw, 44px);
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

        /* ── billing toggle ────────────────────────────────────── */
        .hs-price__toggle-wrap {
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: clamp(32px, 4vw, 48px);
        }
        .hs-price__toggle {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 5px;
          background: var(--hs-canvas);
          border: 1px solid var(--hs-line);
          border-radius: 8px;
        }
        .hs-price__toggle-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 9px 20px;
          border: 1px solid transparent;
          border-radius: 5px;
          background: transparent;
          color: var(--hs-muted);
          font-family: inherit;
          font-size: 13.5px;
          font-weight: 600;
          cursor: pointer;
          transition: background .2s ease, color .2s ease, border-color .2s ease;
        }
        .hs-price__toggle-btn[data-active='true'] {
          background: var(--hs-white);
          border-color: var(--hs-line);
          color: var(--hs-navy);
          box-shadow: 0 1px 2px rgba(33, 51, 67, .06);
        }
        .hs-price__save {
          padding: 3px 9px;
          border-radius: 999px;
          background: var(--hs-orange-soft);
          color: var(--hs-orange-active);
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: .04em;
        }
        .hs-price__toggle-btn[data-active='true'] .hs-price__save {
          background: var(--hs-orange);
          color: #fff;
        }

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

        .hs-price__badge {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          margin-bottom: 18px;
          padding: 9px 16px;
          border-radius: 5px;
          background: var(--hs-canvas);
          border: 1px solid var(--hs-line);
          color: var(--hs-muted);
          font-size: 11px;
          font-weight: 700;
          letter-spacing: .08em;
          text-transform: uppercase;
        }
        .hs-price__badge--popular {
          background: var(--hs-orange);
          border-color: var(--hs-orange);
          color: #fff;
          letter-spacing: .10em;
          box-shadow: 0 6px 18px -8px rgba(255, 92, 53, .7);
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
        .hs-price__desc {
          margin: 0 0 24px;
          min-height: 40px;
          font-size: 13px;
          line-height: 1.6;
          color: var(--hs-muted);
        }

        .hs-price__figures {
          padding: 18px 0;
          margin-bottom: 24px;
          border-top: 1px solid var(--hs-line);
          border-bottom: 1px solid var(--hs-line);
        }
        .hs-price__amount-row { display: flex; align-items: baseline; gap: 6px; }
        .hs-price__currency { font-size: 22px; font-weight: 500; color: var(--hs-muted); }
        .hs-price__amount {
          font-family: var(--hs-serif);
          font-size: clamp(36px, 3.6vw, 46px);
          font-weight: 600;
          line-height: 1;
          letter-spacing: -0.02em;
          color: var(--hs-navy);
        }
        .hs-price__unit { font-size: 13px; font-weight: 500; color: var(--hs-muted); }
        .hs-price__billing {
          display: flex;
          align-items: center;
          gap: 5px;
          margin-top: 8px;
          font-size: 12px;
          font-weight: 600;
          color: var(--hs-forest);
        }
        .hs-price__billing--muted { color: var(--hs-muted); font-weight: 500; }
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

        /* ── AI voice per-minute pricing ───────────────────────── */
        .hs-price__limits--tight { margin-bottom: 12px; }
        .hs-price__voice {
          margin-bottom: 26px;
          padding: 14px 15px;
          background: var(--hs-canvas);
          border: 1px solid var(--hs-line);
          border-radius: 8px;
        }
        .hs-price__voice-head {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 10px;
        }
        .hs-price__voice-title {
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: .10em;
          text-transform: uppercase;
          color: var(--hs-muted);
        }
        .hs-price__voice-note { font-size: 11px; font-weight: 600; color: var(--hs-muted); }
        .hs-price__voice-row + .hs-price__voice-row {
          margin-top: 10px;
          padding-top: 10px;
          border-top: 1px dashed var(--hs-line);
        }
        .hs-price__voice-main {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 12px;
        }
        .hs-price__voice-name { font-size: 12.5px; font-weight: 700; color: var(--hs-navy); }
        .hs-price__voice-price {
          font-size: 12.5px;
          font-weight: 700;
          color: var(--hs-forest);
          white-space: nowrap;
        }
        .hs-price__voice-desc {
          margin: 3px 0 0;
          font-size: 11.5px;
          line-height: 1.5;
          color: var(--hs-muted);
        }

        /* ── feature groups ───────────────────────────────────── */
        .hs-price__inherits {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          margin-bottom: 20px;
          padding-bottom: 18px;
          border-bottom: 1px solid var(--hs-line);
          font-size: 13.5px;
          line-height: 1.5;
          color: var(--hs-navy-soft);
        }
        .hs-price__inherits strong { font-weight: 700; color: var(--hs-navy); }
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
        .hs-price__features-label {
          margin-bottom: 14px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: .10em;
          text-transform: uppercase;
          color: var(--hs-muted);
        }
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

        /* ── trust strip + FAQ ─────────────────────────────────── */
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
