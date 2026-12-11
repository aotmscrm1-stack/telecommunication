import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  Sparkles,
  Zap,
  ShieldCheck,
  ArrowRight,
  Plus,
  Minus,
  MessageCircle,
  PhoneCall,
  Calculator,
  ChevronDown,
  Info,
  X,
  Phone,
  Layers,
  FileText,
} from 'lucide-react';
import { SpotlightCard } from '../../components/ui/SpotlightCard';

const fmt = (n) => Number(n || 0).toLocaleString('en-IN');
const fmtDec = (n) =>
  Number(n || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const GST_RATE = 0.18;
const MIN_USERS = 5;
const PRESET_SEATS = [5, 10, 20, 50, 100];

// ── CRM Subscription Plans (Exclusive of 18% GST, Minimum 5 Users) ──────────
const PLANS = [
  {
    id: 'basic',
    eyebrow: 'Plan 01',
    name: 'Basic',
    headline: 'Manual CRM',
    tag: 'Essential CRM',
    popular: false,
    baseRate: 599,
    inherits: null,
    featuresLabel: 'Included in Basic',
    features: [
      'Manual CRM & Manual Lead Entry',
      'Business Dashboard & CRM Statistics',
      'To-Do Management & Digital Calendar',
      'Basic Customer Management & Reporting',
      'Department, Attendance & Daily Schedule',
      'Quotations, Invoices & Fee Receipts',
      'Mobile App Call Recording Sync',
    ],
  },
  {
    id: 'standard',
    eyebrow: 'Plan 02',
    name: 'Standard',
    headline: 'CRM + WhatsApp Automation',
    tag: 'Most Popular',
    popular: true,
    baseRate: 799,
    inherits: 'Everything in Basic Plan included',
    featuresLabel: 'Added in Standard',
    features: [
      'WhatsApp Contacts, Inbox & Templates',
      'WhatsApp Bulk Broadcasting (Meta charges extra)',
      'WhatsApp Automation Workflows',
      'Marketing Campaign Management',
      'Meta Lead Integration (FB / IG Forms)',
      'Google Sheets Live Sync Integration',
      'Multilingual Call Transcription & Live Tracking',
      'B2B Finance Docs, Payslips & HR Letters',
    ],
    note: 'After the included free conversations are used, each additional conversation is billed at ₹1.20.',
  },
  {
    id: 'premium',
    eyebrow: 'Plan 03',
    name: 'Premium',
    headline: 'Complete CRM + AI Calling',
    tag: 'Full Automation',
    popular: false,
    baseRate: 999,
    inherits: 'Everything in Basic & Standard included',
    featuresLabel: 'Added in Premium',
    features: [
      'AI Calling Integration & Usage Management',
      'AI Calling Credit Wallet (₹6/min prepaid packs)',
      'Advanced Multi-Step WhatsApp Automation',
      'Advanced Performance & Compliance Analytics',
      'Zoho CRM & 99acres Business Integrations',
      'Developer API Access Tokens & Webhooks',
      'Priority Onboarding & Dedicated Support',
    ],
  },
];

// ── Feature Comparison Matrix (All 12 Modules) ──────────────────────────────
const COMPARISON_ROWS = [
  { module: 'Dashboard', feature: 'Business Dashboard, CRM Stats & Overview', basic: 'Included', standard: 'Included', premium: 'Included' },
  { module: 'To-Do & Calendar', feature: 'To-Do Task Management & Digital Calendar', basic: 'Included', standard: 'Included', premium: 'Included' },
  { module: 'Leads & Marketing', feature: 'Manual Lead Entry & All Leads Management', basic: 'Included', standard: 'Included', premium: 'Included' },
  { module: 'Leads & Marketing', feature: 'Marketing Campaign Management', basic: 'Limited', standard: 'Included', premium: 'Included' },
  { module: 'Leads & Marketing', feature: 'Meta Lead Integration & Google Sheets Sync', basic: 'Not Included', standard: 'Included', premium: 'Included' },
  { module: 'WhatsApp Suite', feature: 'WhatsApp Contacts, Inbox & Template Manager', basic: 'Not Included', standard: 'Included', premium: 'Included' },
  { module: 'WhatsApp Suite', feature: 'WhatsApp Bulk Broadcasting (Meta API Usage)', basic: 'Not Included', standard: 'Additional Charges', premium: 'Additional Charges' },
  { module: 'WhatsApp Suite', feature: 'Standard WhatsApp Automation Workflows', basic: 'Not Included', standard: 'Included', premium: 'Included' },
  { module: 'WhatsApp Suite', feature: 'Advanced Multi-Step WhatsApp Automation', basic: 'Not Included', standard: 'Not Included', premium: 'Included' },
  { module: 'AI Calling', feature: 'AI Calling Integration & Credit Wallet (₹6/min)', basic: 'Not Included', standard: 'Not Included', premium: 'Additional Charges' },
  { module: 'AI Calling', feature: 'Dedicated AI Calling Phone Number', basic: 'Not Included', standard: 'Not Included', premium: 'Additional Charges' },
  { module: 'Performance', feature: 'Employee Performance & Compliance Analytics', basic: 'Limited', standard: 'Included', premium: 'Included' },
  { module: 'Finance & HR', feature: 'Quotations, Invoices & Fee Receipts', basic: 'Included', standard: 'Included', premium: 'Included' },
  { module: 'Finance & HR', feature: 'B2B Quotations/Invoices, Payslips & HR Letters', basic: 'Not Included', standard: 'Included', premium: 'Included' },
  { module: 'Management', feature: 'Departments, Attendance & Daily Activity Schedule', basic: 'Included', standard: 'Included', premium: 'Included' },
  { module: 'Management', feature: 'Client Demo Booking & Call Recordings', basic: 'Limited', standard: 'Included', premium: 'Included' },
  { module: 'Mobile App', feature: 'Call Recording Sync & Management', basic: 'Included', standard: 'Included', premium: 'Included' },
  { module: 'Mobile App', feature: 'Multilingual Call Transcription & Transcripts', basic: 'Not Included', standard: 'Included', premium: 'Included' },
  { module: 'Live Tracking', feature: 'Employee Live GPS Tracking', basic: 'Not Included', standard: 'Included', premium: 'Included' },
  { module: 'Email', feature: 'Business Email, Quotation & Invoice Sharing', basic: 'Limited', standard: 'Included', premium: 'Included' },
  { module: 'Integrations', feature: 'WhatsApp, Facebook & Google Sheets', basic: 'Not Included', standard: 'Included', premium: 'Included' },
  { module: 'Integrations', feature: 'Zoho CRM & 99acres Integrations', basic: 'Not Included', standard: 'Not Included', premium: 'Included' },
  { module: 'Developer', feature: 'API Access Tokens & Developer Access', basic: 'Not Included', standard: 'Not Included', premium: 'Included' },
];

// ── Official Meta WhatsApp India (+91) Per-Message Rates (Effective Oct 1, 2026) ──
const META_CATEGORIES = [
  {
    id: 'marketing',
    label: 'Marketing',
    rate: 0.8631,
    summary: 'Promotional offers, discounts, launches, festive & re-engagement broadcasts.',
    badge: '₹0.8631 / msg + GST',
  },
  {
    id: 'utility',
    label: 'Utility',
    rate: 0.115,
    summary: 'Order/fee confirmations, payment alerts, demo reminders & delivery updates.',
    badge: '₹0.1150 / msg + GST',
  },
  {
    id: 'authentication',
    label: 'Authentication',
    rate: 0.115,
    summary: 'One-Time Passcodes (OTPs), login & account verification messages.',
    badge: '₹0.1150 / msg + GST',
  },
  {
    id: 'service',
    label: 'Service',
    rate: 0.115,
    summary: 'First 1,000 eligible customer support replies/mo/number FREE; ₹0.1150 thereafter.',
    badge: '1,000 Free / mo, then ₹0.1150',
  },
];

const BROADCAST_SIZES = [1000, 5000, 10000, 25000, 50000, 100000];

// ── AI Calling Credit Packages (Premium Plan) ───────────────────────────────
const AI_CREDIT_PACKAGES = [
  {
    id: 'pkg-a',
    name: 'Package A',
    paidCredits: 600,
    bonusCredits: 50,
    basePrice: 3600,
    gst: 648,
    totalPrice: 4248,
    tag: 'Starter Pack',
  },
  {
    id: 'pkg-b',
    name: 'Package B',
    paidCredits: 1200,
    bonusCredits: 100,
    basePrice: 7200,
    gst: 1296,
    totalPrice: 8496,
    tag: 'Growth Pack',
    popular: true,
  },
  {
    id: 'pkg-c',
    name: 'Package C',
    paidCredits: 1800,
    bonusCredits: 150,
    basePrice: 10800,
    gst: 1944,
    totalPrice: 12744,
    tag: 'Scale Pack',
  },
];

// ── Customer FAQs ───────────────────────────────────────────────────────────
const FAQS = [
  {
    q: 'Why is a minimum of 5 users required across all plans?',
    a: 'Our CRM is engineered for B2B sales, counselling, and operations teams. The 5-user minimum ensures dedicated cloud infrastructure, onboarding support, and role-based workflows stay commercially sustainable without hidden charges.',
  },
  {
    q: 'Are Meta WhatsApp messaging charges included in the CRM subscription?',
    a: 'No. WhatsApp Business API messaging charges are separate from your CRM subscription. You pay Meta directly (or as per actual delivered usage) based on Meta’s official India per-message rate card (Marketing ₹0.8631, Utility ₹0.1150, Authentication ₹0.1150, Service ₹0.1150 after 1,000 free/month) plus 18% GST. We charge ₹0 markup per message.',
  },
  {
    q: 'Are incoming WhatsApp messages from customers charged?',
    a: 'No. All user-initiated incoming messages are 100% free. Additionally, the first 1,000 eligible Service replies per business phone number every calendar month are free, and replies inside a 72-hour Click-to-WhatsApp Ad Free Entry Point Window are also free.',
  },
  {
    q: 'What is covered in the ₹15,000 (+ 18% GST = ₹17,700) One-Time Setup Fee?',
    a: 'Standard setup includes company profile & branding, CRM pipeline configuration, user & department setup, WhatsApp Cloud API & Meta Lead integration assistance, Google Sheets sync, initial automation & AI Calling configuration, and 2 live team training sessions.',
  },
  {
    q: 'How does the AI Calling credit system & free bonus work?',
    a: 'AI Calling (Premium Plan) uses prepaid credits where 1 Credit = 1 Minute at ₹6/credit (+ 18% GST). Every package includes free bonus credits (600+50, 1,200+100, or 1,800+150) that are never charged separately, lowering your effective cost to ₹5.54/min before GST.',
  },
  {
    q: 'Is the AI Calling phone number included in the Premium Plan or Credit Packs?',
    a: 'No. AI Calling requires a dedicated telecom/virtual phone number. Customers must purchase or arrange their own phone number; purchase, monthly rental, KYC/activation, and telecom provider charges are billed separately.',
  },
  {
    q: 'How is 18% GST calculated? Do you charge GST twice?',
    a: '18% GST is applied strictly once to taxable CRM subscriptions, setup fees, and AI Calling credit packs. GST is shown separately on every tax invoice. When Meta bills your business account directly, Meta applies its own GST — we never apply duplicate GST.',
  },
  {
    q: 'Can we upgrade/downgrade plans, add users, or get refunds on unused credits?',
    a: 'Yes! You can add extra users (above 5) or upgrade from Basic → Standard → Premium anytime with prorated billing. Downgrades apply from the next billing cycle. Unused AI Calling credits roll over while your Premium subscription stays active, and are non-refundable and non-transferable.',
  },
];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.55, delay },
});

function StatusPill({ value }) {
  const cls =
    value === 'Included'
      ? 'hs-pill hs-pill--inc'
      : value === 'Limited'
      ? 'hs-pill hs-pill--lim'
      : value === 'Additional Charges'
      ? 'hs-pill hs-pill--add'
      : 'hs-pill hs-pill--no';
  return <span className={cls}>{value}</span>;
}

function PlanCard({ plan, users, onGetStarted }) {
  // baseRate is the GST-INCLUSIVE per-user price; derive the pre-GST base + tax.
  const inclusivePerUser = plan.baseRate;
  const basePerUser = Math.round((inclusivePerUser / (1 + GST_RATE)) * 100) / 100;
  const gstPerUser = Math.round((inclusivePerUser - basePerUser) * 100) / 100;
  const finalPerUser = inclusivePerUser;

  const monthlyBase = Math.round(basePerUser * users * 100) / 100;
  const monthlyGst = Math.round(gstPerUser * users * 100) / 100;
  const monthlyTotal = Math.round((monthlyBase + monthlyGst) * 100) / 100;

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

        {/* GST-Inclusive Price Prominent + Exact Base & Tax Breakdown */}
        <div className="hs-price__figures">
          <div className="hs-price__amount-row">
            <span className="hs-price__currency">₹</span>
            <span className="hs-price__amount">{fmtDec(finalPerUser)}</span>
            <span className="hs-price__unit">/ user / mo</span>
          </div>
          <div className="hs-price__gst">
            Base ₹{fmtDec(basePerUser)} + 18% GST (₹{fmtDec(gstPerUser)}) · Incl. GST
          </div>

          <div className="hs-price__team-box">
            <div className="hs-price__team-row">
              <span>{users} Users Base</span>
              <strong>₹{fmtDec(monthlyBase)}</strong>
            </div>
            <div className="hs-price__team-row">
              <span>18% GST</span>
              <span>₹{fmtDec(monthlyGst)}</span>
            </div>
            <div className="hs-price__team-row hs-price__team-row--total">
              <span>Total Payable / mo</span>
              <strong>₹{fmtDec(monthlyTotal)}</strong>
            </div>
          </div>
        </div>

        {plan.inherits && (
          <div className="hs-price__inherits">
            <span className={`hs-price__tick ${plan.popular ? 'hs-price__tick--popular' : ''}`}>
              <Check size={12} strokeWidth={2.8} />
            </span>
            <span>{plan.inherits}</span>
          </div>
        )}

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

        {plan.note && (
          <p className="hs-price__note-line">{plan.note}</p>
        )}
      </div>

      <button
        type="button"
        className={`hs-price__cta ${plan.popular ? 'hs-price__cta--primary' : ''}`}
        onClick={onGetStarted}
      >
        <span>Get Started ({users} Users)</span>
        <ArrowRight size={16} />
      </button>
    </SpotlightCard>
  );
}

export const PricingSection = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState(MIN_USERS);
  const [showComparison, setShowComparison] = useState(false);
  const [showMetaDetailsModal, setShowMetaDetailsModal] = useState(false);

  // WhatsApp Broadcasting Cost Calculator State
  const [waCategory, setWaCategory] = useState('marketing');
  const [waVolume, setWaVolume] = useState(10000);

  // FAQ Accordion State
  const [openFaq, setOpenFaq] = useState(0);

  const goToLogin = () => navigate('/login');

  const selectedMetaCat = META_CATEGORIES.find((c) => c.id === waCategory) || META_CATEGORIES[0];
  const billableVolume =
    waCategory === 'service' ? Math.max(0, waVolume - 1000) : waVolume;
  const metaBaseCost = billableVolume * selectedMetaCat.rate;
  const metaGst = metaBaseCost * GST_RATE;
  const metaTotal = metaBaseCost + metaGst;

  return (
    <section id="pricing" className="hs-price">
      <div className="hs-price__inner">
        {/* ══════════════════════════════════════════════
            SECTION 1: HEADER & CRM SUBSCRIPTION PLANS
            ══════════════════════════════════════════════ */}
        <div className="hs-price__head">
          <motion.span className="hs-eyebrow" {...fadeUp(0)}>
            <Sparkles size={13} strokeWidth={2.4} />
            TRANSPARENT B2B SAAS PRICING · INDIA (INR)
          </motion.span>

          <motion.h2 className="hs-price__title" {...fadeUp(0.08)}>
            Simple, Auditable CRM &amp; Automation Pricing
          </motion.h2>

          <motion.p className="hs-price__lede" {...fadeUp(0.14)}>
            Start with Manual CRM, upgrade to WhatsApp Automation, or scale with AI Calling.
            Minimum 5 users per plan. CRM subscriptions, Meta WhatsApp usage, and AI Calling credits
            are kept 100% separate and transparent.
          </motion.p>
        </div>

        {/* Team Size Selector (5, 10, 20, 50, 100 + custom stepper) */}
        <div className="hs-seats">
          <div className="hs-seats__copy">
            <span className="hs-seats__label">Select Team Size (Min. 5 Users)</span>
            <span className="hs-seats__hint">
              Pick a preset or adjust seat count — all prices update with exact 18% GST breakdown
            </span>
          </div>

          <div className="hs-seats__controls">
            <div className="hs-seats__presets">
              {PRESET_SEATS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setUsers(preset)}
                  className={`hs-seats__preset ${users === preset ? 'hs-seats__preset--active' : ''}`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="hs-seats__stepper">
              <button
                type="button"
                className="hs-seats__btn"
                onClick={() => setUsers((u) => Math.max(MIN_USERS, u - 1))}
                disabled={users <= MIN_USERS}
                aria-label="Decrease users"
              >
                <Minus size={15} />
              </button>
              <div className="hs-seats__value">
                {users}
                <span>users</span>
              </div>
              <button
                type="button"
                className="hs-seats__btn"
                onClick={() => setUsers((u) => Math.min(500, u + 1))}
                aria-label="Increase users"
              >
                <Plus size={15} />
              </button>
            </div>
          </div>
        </div>

        {/* 3 Plan Cards */}
        <div className="pricing-grid">
          {PLANS.map((plan, idx) => (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: idx * 0.08 }}
              style={{ height: '100%' }}
            >
              <PlanCard plan={plan} users={users} onGetStarted={goToLogin} />
            </motion.div>
          ))}
        </div>

        <div className="hs-price__trust">
          <span>
            <ShieldCheck size={15} />
            18% GST Itemized Separately (Never Double-Charged)
          </span>
          <span className="hs-price__dot">•</span>
          <span>
            <Zap size={15} />
            Minimum 5 Users · Instant Plan Upgrades
          </span>
          <span className="hs-price__dot">•</span>
          <span>
            <CheckCircle2 size={15} />
            ₹0 Markup on Official Meta WhatsApp Cloud API
          </span>
        </div>

        {/* ══════════════════════════════════════════════
            SECTION 2: DETAILED FEATURE COMPARISON MATRIX
            ══════════════════════════════════════════════ */}
        <div className="hs-block">
          <div className="hs-block__head">
            <div>
              <span className="hs-block__eyebrow">
                <Layers size={13} /> Complete Feature Comparison
              </span>
              <h3 className="hs-block__title">Compare All 12 CRM Modules Across Plans</h3>
            </div>
            <button
              type="button"
              className="hs-toggle-btn"
              onClick={() => setShowComparison((v) => !v)}
            >
              <span>{showComparison ? 'Hide Comparison Matrix' : 'View Full Feature Matrix'}</span>
              <ChevronDown
                size={16}
                style={{ transform: showComparison ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}
              />
            </button>
          </div>

          {showComparison && (
            <div className="hs-table-wrap">
              <table className="hs-table">
                <thead>
                  <tr>
                    <th>Module</th>
                    <th>Feature</th>
                    <th>Basic (₹599/u)</th>
                    <th>Standard (₹799/u)</th>
                    <th>Premium (₹999/u)</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={`${row.module}-${row.feature}`}>
                      <td className="hs-table__mod">{row.module}</td>
                      <td>{row.feature}</td>
                      <td><StatusPill value={row.basic} /></td>
                      <td><StatusPill value={row.standard} /></td>
                      <td><StatusPill value={row.premium} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ══════════════════════════════════════════════
            SECTION 3: ONE-TIME SETUP FEE
            ══════════════════════════════════════════════ */}
        <div className="hs-setup">
          <div className="hs-setup__body">
            <span className="hs-setup__eyebrow">One-Time Setup &amp; Onboarding</span>
            <h3 className="hs-setup__title">End-to-End CRM, WhatsApp &amp; AI Configuration</h3>
            <p className="hs-setup__lede">
              A separate one-time onboarding charge so your entire team goes live cleanly from day one.
              Custom ERP development, legacy migrations &gt;10,000 records, and third-party telecom/domain
              fees are quoted separately.
            </p>
            <ul className="hs-setup__list">
              {[
                'Company profile, branding & workspace setup',
                'CRM pipelines, departments & user roles',
                'Meta WhatsApp Cloud API & webhook setup',
                'WhatsApp automation & initial template setup',
                'Meta Lead Forms & Google Sheets live sync',
                'AI Calling setup (Premium) & team training',
              ].map((item) => (
                <li key={item}>
                  <Check size={12} strokeWidth={2.8} />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="hs-setup__price">
            <span className="hs-setup__price-label">One-Time Setup Fee</span>
            <div className="hs-setup__amount-row">
              <span className="hs-setup__currency">₹</span>
              <span className="hs-setup__amount">17,700</span>
            </div>
            <span className="hs-setup__unit">Base ₹15,000 + 18% GST (₹2,700)</span>
            <span className="hs-setup__hosting">
              Billed once · Separate from monthly subscription
            </span>
            <button type="button" className="hs-setup__cta" onClick={goToLogin}>
              <span>Book Setup &amp; Onboarding</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>

        {/* ══════════════════════════════════════════════
            SECTION 4 & 5: META WHATSAPP PRICING + USAGE CALCULATOR
            ══════════════════════════════════════════════ */}
        <div className="hs-block hs-wa-block">
          <div className="hs-block__head">
            <div>
              <span className="hs-block__eyebrow">
                <MessageCircle size={13} /> Official Meta WhatsApp Business API (India +91)
              </span>
              <h3 className="hs-block__title">
                Pay-As-You-Go WhatsApp Messaging (Oct 1, 2026 Rate Card)
              </h3>
              <p className="hs-block__sub">
                WhatsApp messaging charges are <strong>separate from CRM subscription fees</strong> and
                billed strictly per <strong>delivered</strong> message at Meta&apos;s official India rates
                (+ 18% GST). We do not hide Meta costs or advertise unlimited broadcasting.
              </p>
            </div>
            <button
              type="button"
              className="hs-toggle-btn"
              onClick={() => setShowMetaDetailsModal(true)}
            >
              <Info size={15} />
              <span>Detailed Meta Billing Guide</span>
            </button>
          </div>

          {/* 4 Meta Category Summary Cards */}
          <div className="hs-meta-grid">
            {META_CATEGORIES.map((cat) => (
              <div
                key={cat.id}
                onClick={() => setWaCategory(cat.id)}
                className={`hs-meta-card ${waCategory === cat.id ? 'hs-meta-card--active' : ''}`}
              >
                <div className="hs-meta-card__top">
                  <strong>{cat.label}</strong>
                  <span>{cat.badge}</span>
                </div>
                <p>{cat.summary}</p>
              </div>
            ))}
          </div>

          {/* Interactive WhatsApp Broadcasting Cost Calculator */}
          <div className="hs-calc">
            <div className="hs-calc__left">
              <div className="hs-calc__title">
                <Calculator size={16} />
                <span>WhatsApp Broadcasting Cost Calculator (India +91)</span>
              </div>

              <div className="hs-calc__label">1. Select Message Category</div>
              <div className="hs-calc__chips">
                {META_CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setWaCategory(c.id)}
                    className={`hs-chip ${waCategory === c.id ? 'hs-chip--active' : ''}`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="hs-calc__label">2. Select Campaign Volume (Delivered Messages)</div>
              <div className="hs-calc__chips">
                {BROADCAST_SIZES.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setWaVolume(sz)}
                    className={`hs-chip ${waVolume === sz ? 'hs-chip--active' : ''}`}
                  >
                    {fmt(sz)}
                  </button>
                ))}
              </div>

              <p className="hs-calc__hint">
                * Promotional broadcasts use <strong>Marketing</strong> rates (₹0.8631/msg).
                {waCategory === 'service' &&
                  ' First 1,000 eligible service messages/month/number are FREE.'}
              </p>
            </div>

            <div className="hs-calc__right">
              <div className="hs-calc__row">
                <span>Messages ({selectedMetaCat.label})</span>
                <strong>{fmt(waVolume)} msgs</strong>
              </div>
              {waCategory === 'service' && (
                <div className="hs-calc__row">
                  <span>Billable After 1,000 Free Tier</span>
                  <strong>{fmt(billableVolume)} msgs</strong>
                </div>
              )}
              <div className="hs-calc__row">
                <span>Meta Base Cost (₹{selectedMetaCat.rate.toFixed(4)}/msg)</span>
                <strong>₹{fmtDec(metaBaseCost)}</strong>
              </div>
              <div className="hs-calc__row">
                <span>Applicable Meta GST (18%)</span>
                <span>₹{fmtDec(metaGst)}</span>
              </div>
              <div className="hs-calc__row">
                <span>CRM Platform Per-Message Fee</span>
                <strong style={{ color: 'var(--hs-forest)' }}>₹0.00</strong>
              </div>
              <div className="hs-calc__row hs-calc__row--total">
                <span>Estimated Customer Payable (Meta Bill)</span>
                <strong>₹{fmtDec(metaTotal)}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════════
            SECTION 6, 7 & 8: AI CALLING CREDIT PACKAGES + PHONE NUMBER NOTICE
            ══════════════════════════════════════════════ */}
        <div className="hs-block">
          <div className="hs-block__head">
            <div>
              <span className="hs-block__eyebrow">
                <PhoneCall size={13} /> Premium Plan Add-On · 1 Credit = 1 Minute
              </span>
              <h3 className="hs-block__title">AI Calling Credit Packages + Free Bonus Credits</h3>
              <p className="hs-block__sub">
                Prepaid AI Calling credits priced at <strong>₹6 / Credit (Minute)</strong> + 18% GST.
                Bonus credits are completely free and never charged separately. Rate covers AI voice
                model, STT, TTS &amp; calling infrastructure.
              </p>
            </div>
          </div>

          <div className="hs-ai-grid">
            {AI_CREDIT_PACKAGES.map((pkg) => {
              const totalMins = pkg.paidCredits + pkg.bonusCredits;
              const effExcl = pkg.basePrice / totalMins;
              const effIncl = pkg.totalPrice / totalMins;
              return (
                <div
                  key={pkg.id}
                  className={`hs-ai-card ${pkg.popular ? 'hs-ai-card--popular' : ''}`}
                >
                  <div className="hs-ai-card__top">
                    <span className="hs-ai-card__name">{pkg.name}</span>
                    <span className="hs-ai-card__tag">{pkg.tag}</span>
                  </div>

                  <div className="hs-ai-card__credits">
                    {fmt(pkg.paidCredits)} Credits{' '}
                    <em>+ {fmt(pkg.bonusCredits)} Free Bonus</em>
                  </div>
                  <div className="hs-ai-card__mins">
                    Total Available: <strong>{fmt(totalMins)} Calling Minutes</strong>
                  </div>

                  <div className="hs-ai-card__price-box">
                    <div className="hs-ai-card__total">₹{fmt(pkg.totalPrice)}</div>
                    <div className="hs-ai-card__gst">
                      Base ₹{fmt(pkg.basePrice)} + 18% GST (₹{fmt(pkg.gst)})
                    </div>
                    <div className="hs-ai-card__eff">
                      Effective: ₹{fmtDec(effExcl)}/min (excl. GST) · ₹{fmtDec(effIncl)}/min (incl. GST)
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Section 8: Separate AI Calling Phone Number Notice */}
          <div className="hs-phone-notice">
            <Phone size={18} />
            <div>
              <strong>Dedicated AI Calling Phone Number Charges (Billed Separately):</strong> AI Calling
              requires a separate telecom/virtual phone number. Customers purchase or arrange their own
              number; phone number purchase, monthly rental, KYC/activation, and telecom provider
              charges are separate from CRM subscriptions and AI credit packages and are itemized
              independently on invoices.
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════════
            SECTION 9, 10, 11 & 12: FAQs, GST, TERMS & UPGRADES
            ══════════════════════════════════════════════ */}
        <div className="hs-block">
          <div className="hs-block__head">
            <div>
              <span className="hs-block__eyebrow">
                <FileText size={13} /> Billing Transparency &amp; FAQs
              </span>
              <h3 className="hs-block__title">Frequently Asked Questions &amp; Subscription Terms</h3>
            </div>
          </div>

          <div className="hs-faq-list">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="hs-faq-item">
                  <button
                    type="button"
                    className="hs-faq-q"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      size={16}
                      style={{
                        transform: isOpen ? 'rotate(180deg)' : 'none',
                        transition: 'transform 0.2s',
                        flexShrink: 0,
                      }}
                    />
                  </button>
                  {isOpen && <div className="hs-faq-a">{item.a}</div>}
                </div>
              );
            })}
          </div>

          <div className="hs-terms-strip">
            <div>
              <strong>Upgrades &amp; Seat Expansion:</strong> Upgrade Basic → Standard → Premium or add
              seats above the 5-user minimum anytime with prorated billing. Downgrades apply on your
              next renewal cycle.
            </div>
            <div>
              <strong>Meta Compliance &amp; Opt-In Policy:</strong> Customers must maintain explicit
              recipient opt-in, submit templates for Meta approval, and comply with Meta&apos;s INR
              billing migration mandate (effective January 1, 2027) and WhatsApp Business Platform
              policies.
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════
          DETAILED META WHATSAPP BILLING GUIDE MODAL
          ══════════════════════════════════════════════ */}
      <AnimatePresence>
        {showMetaDetailsModal && (
          <div className="hs-modal-overlay" onClick={() => setShowMetaDetailsModal(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="hs-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="hs-modal__head">
                <div>
                  <span className="hs-block__eyebrow">Official Meta Cloud API Documentation</span>
                  <h3>Detailed WhatsApp Pricing &amp; Billing Rules (India +91)</h3>
                </div>
                <button
                  type="button"
                  className="hs-modal__close"
                  onClick={() => setShowMetaDetailsModal(false)}
                >
                  <X size={18} />
                </button>
              </div>
              <div className="hs-modal__body">
                <ul>
                  <li>
                    <strong>Per-Delivered-Message Billing:</strong> Meta retired conversation-based
                    pricing on July 1, 2025. You are billed strictly per <em>delivered</em> message
                    (undelivered messages are not charged).
                  </li>
                  <li>
                    <strong>Active India (+91) Rate Card (Effective Oct 1, 2026):</strong> Marketing
                    ₹0.8631 · Utility ₹0.1150 · Authentication ₹0.1150 · Service ₹0.1150 after first
                    1,000 free/month per business phone number (all rates excl. 18% GST).
                  </li>
                  <li>
                    <strong>Oct 1, 2026 Utility Rule:</strong> Utility templates delivered inside an
                    active 24-hour customer service window are billable at ₹0.1150/msg.
                  </li>
                  <li>
                    <strong>72-Hour Free Entry Point Window:</strong> Chats initiated via
                    Click-to-WhatsApp Ads or Facebook Page CTA buttons unlock a 72-hour free messaging
                    window once replied to within 24 hours.
                  </li>
                  <li>
                    <strong>Mandatory INR Billing Migration (Jan 1, 2027):</strong> Eligible Indian
                    Meta Business Portfolios must migrate to INR billing by December 31, 2026 to avoid
                    message delivery interruption starting January 1, 2027.
                  </li>
                  <li>
                    <strong>Volume Tiers &amp; International Auth:</strong> Meta automatically applies
                    monthly volume-tier discounts on high-volume Utility &amp; Authentication templates.
                    International businesses sending OTPs to India are subject to Meta&apos;s
                    Authentication-International rate card.
                  </li>
                  <li>
                    <strong>Tax &amp; Provider Transparency:</strong> Meta charges 18% GST directly on
                    Indian Meta billing profiles. Our CRM connects via official Cloud API with ₹0
                    per-message markup and never double-charges GST.
                  </li>
                </ul>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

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
        .hs-price__head {
          text-align: center;
          max-width: 760px;
          margin: 0 auto clamp(28px, 3.4vw, 40px);
        }
        .hs-price__title {
          margin: 18px 0 12px;
          font-family: var(--hs-serif);
          font-weight: 400;
          font-size: clamp(30px, 4vw, 46px);
          line-height: 1.1;
          letter-spacing: -0.015em;
          color: var(--hs-navy);
        }
        .hs-price__lede {
          margin: 0 auto;
          max-width: 680px;
          font-size: 15.5px;
          line-height: 1.7;
          color: var(--hs-muted);
        }

        /* ── Seat Selector ────────────────────────────────────── */
        .hs-seats {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          flex-wrap: wrap;
          max-width: 880px;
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
          color: var(--hs-navy);
        }
        .hs-seats__hint { font-size: 12.5px; color: var(--hs-muted); }
        .hs-seats__controls {
          display: flex;
          align-items: center;
          gap: 14px;
          flex-wrap: wrap;
        }
        .hs-seats__presets { display: flex; gap: 6px; }
        .hs-seats__preset {
          padding: 6px 11px;
          border-radius: 6px;
          border: 1px solid var(--hs-line-strong);
          background: var(--hs-white);
          color: var(--hs-navy);
          font-size: 12.5px;
          font-weight: 700;
          cursor: pointer;
          transition: all .15s ease;
        }
        .hs-seats__preset--active {
          background: var(--hs-orange);
          border-color: var(--hs-orange);
          color: #fff;
        }
        .hs-seats__stepper {
          display: grid;
          grid-template-columns: 36px minmax(72px, 1fr) 36px;
          align-items: center;
          gap: 8px;
        }
        .hs-seats__btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 36px;
          height: 36px;
          border-radius: 8px;
          border: 1.5px solid var(--hs-line-strong);
          background: var(--hs-white);
          color: var(--hs-navy);
          cursor: pointer;
        }
        .hs-seats__btn:disabled { opacity: .35; cursor: not-allowed; }
        .hs-seats__value {
          display: flex;
          align-items: baseline;
          justify-content: center;
          gap: 4px;
          font-family: var(--hs-serif);
          font-size: 24px;
          font-weight: 600;
          color: var(--hs-navy);
        }
        .hs-seats__value span {
          font-family: var(--hs-ui);
          font-size: 11px;
          font-weight: 600;
          color: var(--hs-muted);
        }

        /* ── Plan Grid & Cards ────────────────────────────────── */
        .pricing-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 24px;
          align-items: stretch;
        }
        .hs-price__card {
          height: 100%;
          display: flex;
          flex-direction: column;
          padding: 22px;
          background: var(--hs-white);
          border: 1px solid var(--hs-line);
          border-radius: 12px;
          box-shadow: 0 1px 2px rgba(33, 51, 67, .05);
          transition: transform .25s ease, box-shadow .25s ease;
        }
        .hs-price__card:hover {
          transform: translateY(-4px);
          box-shadow: 0 18px 44px -24px rgba(33, 51, 67, .3);
        }
        .hs-price__card--popular {
          background: linear-gradient(180deg, var(--hs-orange-soft) 0%, var(--hs-white) 42%);
          border: 1.5px solid var(--hs-orange);
        }
        .hs-price__eyebrow-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 8px;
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
        }
        .hs-price__tag--popular {
          background: var(--hs-orange-soft);
          border-color: var(--hs-orange-line);
          color: var(--hs-orange-active);
        }
        .hs-price__name { margin: 0; font-size: 22px; font-weight: 700; color: var(--hs-navy); }
        .hs-price__headline { margin: 3px 0 0; font-size: 13.5px; font-weight: 600; color: var(--hs-muted); }

        .hs-price__figures {
          padding: 13px 0;
          margin: 13px 0 14px;
          border-top: 1px solid var(--hs-line);
          border-bottom: 1px solid var(--hs-line);
        }
        .hs-price__amount-row { display: flex; align-items: baseline; gap: 5px; flex-wrap: wrap; }
        .hs-price__currency { font-size: 20px; font-weight: 500; color: var(--hs-muted); }
        .hs-price__amount {
          font-family: var(--hs-serif);
          font-size: clamp(30px, 3vw, 38px);
          font-weight: 600;
          line-height: 1;
          color: var(--hs-navy);
        }
        .hs-price__unit { font-size: 13px; font-weight: 600; color: var(--hs-muted); }
        .hs-price__gst { margin-top: 5px; font-size: 11.5px; font-weight: 600; color: var(--hs-muted); }
        .hs-price__team-box {
          margin-top: 10px;
          padding: 9px 11px;
          border-radius: 8px;
          background: var(--hs-canvas);
          border: 1px solid var(--hs-line);
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .hs-price__team-row {
          display: flex;
          justify-content: space-between;
          font-size: 12px;
          color: var(--hs-muted);
        }
        .hs-price__team-row--total {
          padding-top: 5px;
          margin-top: 3px;
          border-top: 1px dashed var(--hs-line-strong);
          color: var(--hs-navy);
          font-weight: 700;
          font-size: 12.5px;
        }

        .hs-price__inherits {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 12px;
          padding: 8px 10px;
          border-radius: 8px;
          background: var(--hs-orange-soft);
          border: 1px solid var(--hs-orange-line);
          font-size: 12px;
          font-weight: 600;
          color: var(--hs-navy-soft);
        }
        .hs-price__features { margin-bottom: 18px; }
        .hs-price__features-label {
          margin: 0 0 9px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: .1em;
          text-transform: uppercase;
          color: var(--hs-muted);
        }
        .hs-price__features ul { display: flex; flex-direction: column; gap: 7px; margin: 0; padding: 0; list-style: none; }
        .hs-price__features li { display: flex; align-items: flex-start; gap: 8px; font-size: 13.5px; line-height: 1.4; color: var(--hs-navy-soft); }
        .hs-price__tick {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 16px;
          height: 16px;
          flex: 0 0 auto;
          margin-top: 2px;
          border-radius: 50%;
          background: var(--hs-canvas);
          color: var(--hs-navy);
        }
        .hs-price__tick--popular { background: var(--hs-orange-soft); color: var(--hs-orange-active); }
        .hs-price__note-line {
          margin: 0 0 14px;
          font-size: 12px;
          line-height: 1.5;
          color: var(--hs-muted);
        }

        .hs-price__cta {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
          margin-top: auto;
          padding: 12px 18px;
          border-radius: 6px;
          border: 1.5px solid var(--hs-line-strong);
          background: var(--hs-white);
          color: var(--hs-navy);
          font-family: inherit;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          transition: all .18s ease;
        }
        .hs-price__cta:hover { background: var(--hs-forest); border-color: var(--hs-forest); color: #fff; }
        .hs-price__cta--primary { background: var(--hs-orange); border-color: var(--hs-orange); color: #fff; }
        .hs-price__cta--primary:hover { background: var(--hs-orange-hover); border-color: var(--hs-orange-hover); }

        .hs-price__trust {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 14px 22px;
          margin-top: 24px;
          padding: 13px 18px;
          border: 1px solid var(--hs-line);
          border-radius: 10px;
          background: var(--hs-canvas);
          font-size: 12.5px;
          font-weight: 600;
          color: var(--hs-navy-soft);
        }
        .hs-price__trust span { display: inline-flex; align-items: center; gap: 6px; }
        .hs-price__trust svg { color: var(--hs-orange-active); }
        .hs-price__dot { color: var(--hs-line-strong); }

        /* ── Shared Section Blocks ────────────────────────────── */
        .hs-block {
          margin-top: clamp(28px, 3.6vw, 44px);
          padding: clamp(20px, 2.6vw, 30px);
          border: 1px solid var(--hs-line);
          border-radius: 12px;
          background: var(--hs-white);
        }
        .hs-wa-block { background: var(--hs-canvas); }
        .hs-block__head {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 16px;
          flex-wrap: wrap;
          margin-bottom: 18px;
        }
        .hs-block__eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: .1em;
          text-transform: uppercase;
          color: var(--hs-orange-active);
          margin-bottom: 6px;
        }
        .hs-block__title {
          margin: 0;
          font-family: var(--hs-serif);
          font-weight: 400;
          font-size: clamp(20px, 2.2vw, 26px);
          color: var(--hs-navy);
        }
        .hs-block__sub {
          margin: 6px 0 0;
          max-width: 720px;
          font-size: 13.5px;
          line-height: 1.65;
          color: var(--hs-muted);
        }
        .hs-toggle-btn {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 9px 14px;
          border-radius: 7px;
          border: 1px solid var(--hs-line-strong);
          background: var(--hs-white);
          color: var(--hs-navy);
          font-size: 12.5px;
          font-weight: 700;
          cursor: pointer;
        }
        .hs-toggle-btn:hover { border-color: var(--hs-orange); color: var(--hs-orange-active); }

        /* ── Feature Comparison Table ─────────────────────────── */
        .hs-table-wrap { overflow-x: auto; margin-top: 12px; }
        .hs-table { width: 100%; border-collapse: collapse; font-size: 13px; min-width: 680px; }
        .hs-table th {
          text-align: left;
          padding: 11px 12px;
          background: var(--hs-canvas);
          border-bottom: 2px solid var(--hs-line);
          font-size: 11.5px;
          font-weight: 700;
          text-transform: uppercase;
          color: var(--hs-navy);
        }
        .hs-table td { padding: 10px 12px; border-bottom: 1px solid var(--hs-line); color: var(--hs-navy-soft); }
        .hs-table__mod { font-weight: 700; color: var(--hs-navy); white-space: nowrap; }
        .hs-pill {
          display: inline-block;
          padding: 3px 9px;
          border-radius: 99px;
          font-size: 11px;
          font-weight: 700;
          white-space: nowrap;
        }
        .hs-pill--inc { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
        .hs-pill--lim { background: #fffbeb; color: #b45309; border: 1px solid #fde68a; }
        .hs-pill--add { background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; }
        .hs-pill--no  { background: #f8fafc; color: #94a3b8; border: 1px solid #e2e8f0; }

        /* ── One-Time Setup ───────────────────────────────────── */
        .hs-setup {
          display: grid;
          grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr);
          gap: 28px;
          margin-top: clamp(28px, 3.6vw, 44px);
          padding: clamp(22px, 2.6vw, 32px);
          border: 1px solid var(--hs-line);
          border-radius: 12px;
          background: var(--hs-canvas);
        }
        .hs-setup__eyebrow {
          display: inline-block;
          margin-bottom: 8px;
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: .1em;
          text-transform: uppercase;
          color: var(--hs-orange-active);
        }
        .hs-setup__title {
          margin: 0 0 8px;
          font-family: var(--hs-serif);
          font-weight: 400;
          font-size: clamp(20px, 2vw, 26px);
          color: var(--hs-navy);
        }
        .hs-setup__lede { margin: 0 0 14px; font-size: 13.5px; line-height: 1.65; color: var(--hs-muted); }
        .hs-setup__list {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 8px 16px;
          margin: 0;
          padding: 0;
          list-style: none;
        }
        .hs-setup__list li { display: flex; align-items: flex-start; gap: 7px; font-size: 13px; color: var(--hs-navy-soft); }
        .hs-setup__list svg { flex: 0 0 auto; margin-top: 3px; color: var(--hs-forest); }
        .hs-setup__price {
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 4px;
          padding-left: 26px;
          border-left: 1px solid var(--hs-line);
        }
        .hs-setup__price-label { font-size: 11px; font-weight: 700; text-transform: uppercase; color: var(--hs-muted); }
        .hs-setup__amount-row { display: flex; align-items: baseline; gap: 4px; }
        .hs-setup__currency { font-size: 20px; color: var(--hs-muted); }
        .hs-setup__amount { font-family: var(--hs-serif); font-size: 38px; font-weight: 600; color: var(--hs-navy); line-height: 1; }
        .hs-setup__unit { font-size: 12.5px; font-weight: 700; color: var(--hs-forest); }
        .hs-setup__hosting { font-size: 12px; color: var(--hs-muted); margin-top: 4px; }
        .hs-setup__cta {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
          margin-top: 14px;
          padding: 12px 18px;
          border-radius: 6px;
          border: 1.5px solid var(--hs-forest);
          background: var(--hs-forest);
          color: #fff;
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
        }

        /* ── Meta WhatsApp Cards & Calculator ─────────────────── */
        .hs-meta-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
          margin-bottom: 20px;
        }
        .hs-meta-card {
          padding: 14px;
          border-radius: 10px;
          border: 1px solid var(--hs-line);
          background: var(--hs-white);
          cursor: pointer;
          transition: all .15s ease;
        }
        .hs-meta-card--active {
          border-color: var(--hs-orange);
          box-shadow: 0 6px 20px -12px rgba(255, 92, 53, .55);
        }
        .hs-meta-card__top {
          display: flex;
          flex-direction: column;
          gap: 3px;
          margin-bottom: 6px;
        }
        .hs-meta-card__top strong { font-size: 14px; color: var(--hs-navy); }
        .hs-meta-card__top span { font-size: 11.5px; font-weight: 700; color: var(--hs-orange-active); }
        .hs-meta-card p { margin: 0; font-size: 12px; line-height: 1.5; color: var(--hs-muted); }

        .hs-calc {
          display: grid;
          grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
          gap: 20px;
          padding: 18px;
          border-radius: 10px;
          border: 1px solid var(--hs-line);
          background: var(--hs-white);
        }
        .hs-calc__title {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 14px;
          font-weight: 700;
          color: var(--hs-navy);
          margin-bottom: 12px;
        }
        .hs-calc__label {
          font-size: 11.5px;
          font-weight: 700;
          text-transform: uppercase;
          color: var(--hs-muted);
          margin: 10px 0 6px;
        }
        .hs-calc__chips { display: flex; flex-wrap: wrap; gap: 7px; }
        .hs-chip {
          padding: 6px 12px;
          border-radius: 6px;
          border: 1px solid var(--hs-line-strong);
          background: var(--hs-canvas);
          color: var(--hs-navy);
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }
        .hs-chip--active { background: var(--hs-navy); border-color: var(--hs-navy); color: #fff; }
        .hs-calc__hint { margin: 12px 0 0; font-size: 12px; color: var(--hs-muted); }
        .hs-calc__right {
          padding: 14px 16px;
          border-radius: 8px;
          background: var(--hs-canvas);
          border: 1px solid var(--hs-line);
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 8px;
        }
        .hs-calc__row {
          display: flex;
          justify-content: space-between;
          font-size: 12.5px;
          color: var(--hs-navy-soft);
        }
        .hs-calc__row--total {
          padding-top: 9px;
          margin-top: 4px;
          border-top: 1.5px dashed var(--hs-line-strong);
          font-size: 14px;
          font-weight: 700;
          color: var(--hs-navy);
        }

        /* ── AI Calling Credit Packages ───────────────────────── */
        .hs-ai-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
        }
        .hs-ai-card {
          padding: 18px;
          border-radius: 10px;
          border: 1px solid var(--hs-line);
          background: var(--hs-canvas);
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .hs-ai-card--popular {
          border: 1.5px solid var(--hs-orange);
          background: linear-gradient(180deg, var(--hs-orange-soft) 0%, var(--hs-white) 50%);
        }
        .hs-ai-card__top { display: flex; justify-content: space-between; align-items: center; }
        .hs-ai-card__name { font-size: 16px; font-weight: 700; color: var(--hs-navy); }
        .hs-ai-card__tag {
          font-size: 10.5px;
          font-weight: 700;
          padding: 3px 8px;
          border-radius: 4px;
          background: var(--hs-white);
          border: 1px solid var(--hs-line);
          color: var(--hs-orange-active);
        }
        .hs-ai-card__credits { font-size: 15px; font-weight: 700; color: var(--hs-navy); margin-top: 4px; }
        .hs-ai-card__credits em { font-style: normal; color: var(--hs-forest); }
        .hs-ai-card__mins { font-size: 12.5px; color: var(--hs-muted); }
        .hs-ai-card__price-box {
          margin-top: 8px;
          padding-top: 10px;
          border-top: 1px solid var(--hs-line);
        }
        .hs-ai-card__total { font-family: var(--hs-serif); font-size: 28px; font-weight: 600; color: var(--hs-navy); line-height: 1.1; }
        .hs-ai-card__gst { font-size: 12px; font-weight: 600; color: var(--hs-muted); margin-top: 3px; }
        .hs-ai-card__eff { font-size: 11.5px; color: var(--hs-forest); font-weight: 600; margin-top: 4px; }

        .hs-phone-notice {
          margin-top: 16px;
          padding: 13px 16px;
          border-radius: 9px;
          background: #fff7ed;
          border: 1px solid #fed7aa;
          display: flex;
          align-items: flex-start;
          gap: 10px;
          font-size: 12.5px;
          line-height: 1.6;
          color: #7c2d12;
        }
        .hs-phone-notice svg { flex-shrink: 0; margin-top: 2px; color: #ea580c; }

        /* ── FAQs & Terms ─────────────────────────────────────── */
        .hs-faq-list { display: flex; flex-direction: column; gap: 8px; }
        .hs-faq-item { border: 1px solid var(--hs-line); border-radius: 8px; overflow: hidden; }
        .hs-faq-q {
          width: 100%;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          padding: 13px 16px;
          background: var(--hs-canvas);
          border: none;
          text-align: left;
          font-size: 13.5px;
          font-weight: 700;
          color: var(--hs-navy);
          cursor: pointer;
        }
        .hs-faq-a {
          padding: 12px 16px;
          background: var(--hs-white);
          font-size: 13px;
          line-height: 1.65;
          color: var(--hs-muted);
          border-top: 1px solid var(--hs-line);
        }
        .hs-terms-strip {
          margin-top: 18px;
          padding: 14px 16px;
          border-radius: 9px;
          background: var(--hs-canvas);
          border: 1px solid var(--hs-line);
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
          font-size: 12.5px;
          line-height: 1.6;
          color: var(--hs-navy-soft);
        }

        /* ── Meta Guide Modal ─────────────────────────────────── */
        .hs-modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.55);
          backdrop-filter: blur(3px);
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
        }
        .hs-modal {
          background: #fff;
          border-radius: 14px;
          max-width: 680px;
          width: 100%;
          max-height: 85vh;
          overflow-y: auto;
          padding: 24px;
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.25);
        }
        .hs-modal__head {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
          padding-bottom: 14px;
          border-bottom: 1px solid var(--hs-line);
          margin-bottom: 14px;
        }
        .hs-modal__head h3 { margin: 0; font-size: 18px; color: var(--hs-navy); }
        .hs-modal__close {
          background: var(--hs-canvas);
          border: 1px solid var(--hs-line);
          border-radius: 6px;
          padding: 6px;
          cursor: pointer;
          color: var(--hs-navy);
        }
        .hs-modal__body ul { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 10px; }
        .hs-modal__body li { font-size: 13px; line-height: 1.6; color: var(--hs-navy-soft); }

        @media (max-width: 1100px) {
          .pricing-grid, .hs-ai-grid { grid-template-columns: 1fr; max-width: 540px; margin: 0 auto; }
          .hs-meta-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .hs-calc { grid-template-columns: 1fr; }
        }
        @media (max-width: 900px) {
          .hs-setup { grid-template-columns: 1fr; }
          .hs-setup__price { padding-left: 0; padding-top: 18px; border-left: none; border-top: 1px solid var(--hs-line); }
          .hs-setup__list, .hs-terms-strip { grid-template-columns: 1fr; }
        }
        @media (max-width: 640px) {
          .hs-meta-grid { grid-template-columns: 1fr; }
        }
      `}</style>
    </section>
  );
};

export default PricingSection;
