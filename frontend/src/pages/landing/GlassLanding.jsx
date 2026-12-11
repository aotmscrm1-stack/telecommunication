import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Check, Filter, MessageCircle, Mic, Clock, FileText, Smartphone,
  Phone, RefreshCw,
} from 'lucide-react';
import BookingCard from './BookingCard';
import './GlassLanding.css';

/*
 * Glass / 3D landing page for crm.aotms.com.
 * Pricing mirrors the approved rate card: ₹599 / ₹799 / ₹999 per user per month
 * (incl. 18% GST, min 5 users), ₹17,700 one-time setup, AI calling credit packs
 * and Meta WhatsApp pass-through rates.
 */

const SEAT_OPTIONS = [5, 10, 20, 50, 100];

const inr = (n) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const INTEGRATIONS = [
  'WhatsApp Cloud API', 'Meta Lead Ads', 'Google Sheets', 'JustDial', 'IndiaMart', '99acres',
  'MagicBricks', 'Airtel · Jio · Vi SIP', 'Razorpay', 'ZKTeco', 'n8n & Zapier',
];

const FEATURES = [
  { Icon: Filter, tone: 'teal', title: 'Leads from every channel', text: 'Meta and Instagram forms, Google Sheets tabs, JustDial and portal webhooks, Excel imports — one pipeline with campaign-wise owners.' },
  { Icon: MessageCircle, tone: 'violet', title: 'WhatsApp that follows up for you', text: 'Two-way team inbox, template blasts, keyword auto-replies and a shared opt-out blocklist on the official Meta Cloud API.' },
  { Icon: Mic, tone: 'teal', title: 'Calls, recordings & AI transcripts', text: 'Click-to-call, recording playback and transcripts that turn Telugu-English calls into readable text.' },
  { Icon: Clock, tone: 'violet', title: 'Attendance & activity', text: 'Punch in and out, breaks, ZKTeco biometric sync, live tracking and daily schedules per department.' },
  { Icon: FileText, tone: 'teal', title: 'Finance & HR documents', text: 'Quotations, invoices, fee receipts, payslips, offer, experience and relieving letters from the same records.' },
  { Icon: Smartphone, tone: 'violet', title: 'Android app & open API', text: 'Dial, chat, record and punch in from the field. Access tokens, REST endpoints and webhooks for your own stack.' },
];

const PLANS = [
  {
    id: 'basic', label: 'Plan 01 · Basic', name: 'Essential CRM', sub: 'Manual CRM for growing teams', price: 599,
    features: ['Manual CRM & lead entry', 'Business dashboard & CRM statistics', 'To-dos & digital calendar', 'Departments, attendance & daily schedule', 'Quotations, invoices & fee receipts', 'Mobile app call-recording sync'],
  },
  {
    id: 'standard', label: 'Plan 02 · Standard', name: 'CRM + WhatsApp Automation', sub: 'Everything in Basic, plus', price: 799, popular: true,
    features: ['WhatsApp inbox, contacts & templates', 'Bulk broadcasting (Meta charges extra)', 'WhatsApp automation workflows', 'Meta Lead forms & Google Sheets live sync', 'Campaign management & multilingual call transcription', 'Payslips & HR letters'],
    note: 'After included free conversations, each extra conversation is ₹1.20.',
  },
  {
    id: 'premium', label: 'Plan 03 · Premium', name: 'Complete CRM + AI Calling', sub: 'Everything in Basic & Standard, plus', price: 999,
    features: ['AI Calling integration & usage management', 'AI Calling credit wallet (₹6/min prepaid)', 'Advanced multi-step WhatsApp automation', 'Advanced performance & compliance analytics', 'Zoho CRM & 99acres integrations · API & webhooks', 'Priority onboarding & dedicated support'],
  },
];

const SETUP_ITEMS = [
  'Company profile, branding & workspace', 'Pipelines, departments & user roles',
  'Meta WhatsApp Cloud API & webhooks', 'WhatsApp automation & first templates',
  'Meta Lead forms & Sheets live sync', 'AI Calling setup (Premium) & training',
];

const CREDIT_PACKS = [
  { tag: 'Package A · Starter', price: '₹4,248', credits: '600', bonus: '50', mins: '650', base: '₹3,600 + GST ₹648' },
  { tag: 'Package B · Growth', price: '₹8,496', credits: '1,200', bonus: '100', mins: '1,300', base: '₹7,200 + GST ₹1,296', featured: true },
  { tag: 'Package C · Scale', price: '₹12,744', credits: '1,800', bonus: '150', mins: '1,950', base: '₹10,800 + GST ₹1,944' },
];

const WA_RATES = [
  { name: 'Marketing', rate: '₹0.8631', note: 'per msg · offers, launches' },
  { name: 'Utility', rate: '₹0.1150', note: 'per msg · reminders, alerts' },
  { name: 'Authentication', rate: '₹0.1150', note: 'per msg · OTPs, login' },
  { name: 'Service', rate: '1,000 free', note: 'per month, then ₹0.1150' },
];

const FAQS = [
  { q: 'Why a minimum of 5 users?', a: 'The CRM is built for sales, counselling and operations teams. The minimum keeps onboarding, support and role-based workflows sustainable without hidden charges.' },
  { q: 'Are WhatsApp charges included in the subscription?', a: 'No. Meta bills messages per delivery at its official rates; we add ₹0 markup and show them separately.' },
  { q: 'Is the AI Calling phone number included?', a: 'No. You purchase or arrange your own telecom/virtual number; its rental and KYC are itemised separately.' },
  { q: 'Can we upgrade, add users or downgrade?', a: 'Upgrade or add seats anytime with prorated billing. Downgrades apply from your next renewal.' },
  { q: 'How is 18% GST shown?', a: 'Plan prices include GST. Every invoice itemises the base amount and GST separately, so it is never charged twice.' },
];

const BARS = [38, 55, 47, 72, 64, 88, 80];

function Tick({ color = '#7DE7DA' }) {
  return <Check size={18} strokeWidth={2.6} color={color} aria-hidden="true" style={{ flex: 'none', marginTop: 1 }} />;
}

function HeroScene() {
  const ref = useRef(null);
  const onMove = (e) => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--ry', `${-16 + x * 18}deg`);
    el.style.setProperty('--rx', `${10 - y * 14}deg`);
  };
  const onLeave = () => {
    ref.current?.style.removeProperty('--ry');
    ref.current?.style.removeProperty('--rx');
  };

  return (
    <div className="gl-scene" onMouseMove={onMove} onMouseLeave={onLeave}>
      <div className="gl-tilt" ref={ref}>
        <div className="gl-ring" aria-hidden="true" />
        <div className="gl-glass gl-dash">
          <div className="gl-row-between">
            <span className="gl-h gl-dash-title">Today's pipeline</span>
            <span className="gl-live">Live</span>
          </div>
          <div className="gl-stats">
            {[['New leads', '48'], ['Calls done', '132'], ['Demos booked', '17']].map(([k, v]) => (
              <div key={k} className="gl-stat"><div className="gl-stat-k">{k}</div><div className="gl-h gl-stat-v">{v}</div></div>
            ))}
          </div>
          <div className="gl-bars" aria-hidden="true">
            {BARS.map((h, i) => (
              <div key={i} className={`gl-bar ${i === 3 || i === 5 ? 'gl-bar--v' : ''}`} style={{ height: `${h}%`, animationDelay: `${i * 90}ms` }} />
            ))}
          </div>
          <div className="gl-lead">
            <span className="gl-avatar">RK</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>Ravindra Kumar</div>
              <div style={{ fontSize: 12, color: '#9AA6C4' }}>Full Stack Java · Hot lead</div>
            </div>
            <span className="gl-pill">Follow up</span>
          </div>
        </div>
        <div className="gl-glass gl-float gl-float--wa">
          <div className="gl-float-k" style={{ color: '#7DE7DA' }}><RefreshCw size={15} aria-hidden="true" />WhatsApp · auto-reply</div>
          <div className="gl-float-v">Next Java batch starts Monday — fee details and syllabus sent.</div>
        </div>
        <div className="gl-glass gl-float gl-float--ai">
          <div className="gl-float-k" style={{ color: '#A99BFF' }}><Phone size={15} aria-hidden="true" />AI call · transcript ready</div>
          <div className="gl-float-v">Telugu → English · interested in demo, transferred to counsellor</div>
        </div>
      </div>
    </div>
  );
}

export default function GlassLanding() {
  const [seats, setSeats] = useState(5);
  const [openFaq, setOpenFaq] = useState(0);

  const calc = (price) => {
    const total = price * seats;
    const base = total / 1.18;
    return { total: inr(total), base: inr(base), gst: inr(total - base) };
  };

  return (
    <div className="gl-root">
      <div className="gl-orb gl-orb--1" aria-hidden="true" />
      <div className="gl-orb gl-orb--2" aria-hidden="true" />
      <div className="gl-orb gl-orb--3" aria-hidden="true" />
      <div className="gl-orb gl-orb--4" aria-hidden="true" />

      <div className="gl-wrap">
        <header className="gl-glass gl-nav">
          <a href="#top" className="gl-brand">
            <span className="gl-mark">A</span>
            <span className="gl-h gl-brand-name">AOTMS <span>CRM</span></span>
          </a>
          <nav className="gl-links" aria-label="Main">
            <a href="#features">Platform</a>
            <a href="#pricing">Pricing</a>
            <a href="#ai-calling">AI Calling</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="gl-nav-cta">
            <Link className="gl-btn gl-btn--ghost gl-btn--sm" to="/login">Log in</Link>
            <a className="gl-btn gl-btn--primary gl-btn--sm" href="#book-demo">Book a free demo</a>
          </div>
        </header>

        <section id="top" className="gl-hero">
          <div className="gl-hero-copy">
            <div className="gl-glass gl-badge"><span className="gl-dot" />Sales + operations platform · Made in Vijayawada</div>
            <h1 className="gl-h gl-title">
              Every lead, call and WhatsApp reply in <span className="gl-grad">one glass-clear login</span>
            </h1>
            <p className="gl-lede">
              Meta, JustDial and spreadsheet leads, recorded calls, WhatsApp automation, AI calling, attendance and
              quotations — one CRM your counsellors, HR and accounts actually share.
            </p>
            <div className="gl-cta-row">
              <a className="gl-btn gl-btn--primary" href="#book-demo">Book a free demo <ArrowRight size={18} aria-hidden="true" /></a>
              <a className="gl-btn gl-btn--ghost" href="#pricing">See pricing · from ₹599/user</a>
            </div>
            <p className="gl-fine">No credit card · We import your leads and set up your pipeline for you</p>
          </div>
          <HeroScene />
        </section>

        <section aria-label="Integrations" className="gl-glass gl-strip">
          <span className="gl-strip-k">Connected to:</span>
          {INTEGRATIONS.map((n) => <span key={n}>{n}</span>)}
        </section>

        <section id="features" className="gl-section">
          <div className="gl-head">
            <span className="gl-eyebrow">One login · Sales, marketing &amp; back office</span>
            <h2 className="gl-h gl-h2">Everything after the lead, in one system</h2>
            <p className="gl-sub">Stop re-typing the same data into a spreadsheet, a dialer, a WhatsApp phone and a billing tool.</p>
          </div>
          <div className="gl-grid gl-grid--280">
            {FEATURES.map(({ Icon, tone, title, text }) => (
              <article key={title} className="gl-glass gl-card gl-lift">
                <span className={`gl-icon gl-icon--${tone}`}><Icon size={22} aria-hidden="true" /></span>
                <h3 className="gl-h gl-h3">{title}</h3>
                <p className="gl-p">{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="pricing" className="gl-section">
          <div className="gl-head gl-head--center">
            <span className="gl-eyebrow">Transparent B2B SaaS pricing · INR</span>
            <h2 className="gl-h gl-h2">Simple plans. GST shown, never hidden.</h2>
            <p className="gl-sub">
              Start with Manual CRM, add WhatsApp automation, or scale with AI Calling. Minimum 5 users. CRM
              subscription, Meta WhatsApp usage and AI Calling credits are billed separately.
            </p>
          </div>

          <div className="gl-glass gl-seats" role="group" aria-label="Team size">
            <span className="gl-seats-k">Team size</span>
            {SEAT_OPTIONS.map((n) => (
              <button key={n} type="button" aria-pressed={n === seats} className={`gl-seat ${n === seats ? 'is-on' : ''}`} onClick={() => setSeats(n)}>
                {n} users
              </button>
            ))}
          </div>

          <div className="gl-grid gl-grid--320 gl-plans">
            {PLANS.map((p) => {
              const c = calc(p.price);
              return (
                <article key={p.id} className={`gl-glass gl-plan ${p.popular ? 'gl-plan--pop' : ''}`}>
                  {p.popular && <span className="gl-popular">Most popular</span>}
                  <div className="gl-stack-6">
                    <span className={`gl-eyebrow ${p.id === 'premium' ? 'gl-eyebrow--v' : p.id === 'basic' ? 'gl-eyebrow--m' : ''}`}>{p.label}</span>
                    <h3 className="gl-h gl-plan-name">{p.name}</h3>
                    <span className="gl-plan-sub">{p.sub}</span>
                  </div>
                  <div className="gl-price"><span className="gl-h">₹{p.price}</span><span>/ user / month · incl. GST</span></div>
                  <div className="gl-break">
                    <div><span>{seats} users base</span><span>₹{c.base}</span></div>
                    <div><span>18% GST</span><span>₹{c.gst}</span></div>
                    <div className="gl-break-total"><span>Total / month</span><span>₹{c.total}</span></div>
                  </div>
                  <ul className="gl-list">
                    {p.features.map((f) => <li key={f} className="gl-chk"><Tick color={p.id === 'premium' ? '#A99BFF' : '#7DE7DA'} />{f}</li>)}
                  </ul>
                  {p.note && <p className="gl-note">{p.note}</p>}
                  <a className={`gl-btn ${p.popular ? 'gl-btn--primary' : 'gl-btn--ghost'}`} href="#book-demo" style={{ marginTop: 'auto' }}>
                    Get started · {seats} users
                  </a>
                </article>
              );
            })}
          </div>

          <div className="gl-trust">
            <span>18% GST itemised, never double-charged</span><span>·</span>
            <span>Minimum 5 users · instant upgrades</span><span>·</span>
            <span>₹0 markup on Meta WhatsApp Cloud API</span><span>·</span>
            <span>No lock-in</span>
          </div>

          <div className="gl-glass gl-setup">
            <div className="gl-setup-copy">
              <span className="gl-eyebrow">One-time setup &amp; onboarding</span>
              <h3 className="gl-h gl-h3 gl-h3--lg">Your whole team live from day one</h3>
              <ul className="gl-grid gl-grid--230 gl-list">
                {SETUP_ITEMS.map((s) => <li key={s} className="gl-chk"><Tick />{s}</li>)}
              </ul>
              <p className="gl-note">Custom ERP work, migrations over 10,000 records and telecom/domain fees are quoted separately.</p>
            </div>
            <div className="gl-setup-price">
              <span className="gl-muted">One-time setup fee</span>
              <span className="gl-h gl-big">₹17,700</span>
              <span className="gl-plan-sub">₹15,000 + 18% GST (₹2,700) · billed once</span>
              <a className="gl-btn gl-btn--primary" href="#book-demo" style={{ marginTop: 10 }}>Book setup &amp; onboarding</a>
            </div>
          </div>
        </section>

        <section id="ai-calling" className="gl-section">
          <div className="gl-head">
            <span className="gl-eyebrow gl-eyebrow--v">Premium add-on · 1 credit = 1 minute</span>
            <h2 className="gl-h gl-h2">AI Calling credits, with free bonus minutes</h2>
            <p className="gl-sub">₹6 per credit + 18% GST, covering the AI voice, speech-to-text, text-to-speech and calling infrastructure. Bonus credits are never charged.</p>
          </div>
          <div className="gl-grid gl-grid--280">
            {CREDIT_PACKS.map((k) => (
              <article key={k.tag} className={`gl-glass gl-card gl-lift ${k.featured ? 'gl-card--v' : ''}`}>
                <span className="gl-muted" style={k.featured ? { color: '#A99BFF' } : undefined}>{k.tag}</span>
                <span className="gl-h gl-pack-price">{k.price}</span>
                <span className="gl-pack-mins">{k.credits} credits + <b>{k.bonus} free</b> = {k.mins} minutes</span>
                <span className="gl-muted">{k.base} · ₹5.54/min effective</span>
              </article>
            ))}
          </div>
          <p className="gl-note">AI Calling needs its own telecom/virtual number. Number purchase, rental, KYC and telecom charges are separate and itemised on invoices.</p>

          <div className="gl-glass gl-card">
            <div className="gl-row-between gl-wrap-row">
              <h3 className="gl-h gl-h3">WhatsApp messaging · pay as you go</h3>
              <span className="gl-muted">Meta's official India rates (Oct 2026) + 18% GST · billed per delivered message</span>
            </div>
            <div className="gl-grid gl-grid--220">
              {WA_RATES.map((r) => (
                <div key={r.name} className="gl-tile">
                  <div style={{ fontWeight: 600 }}>{r.name}</div>
                  <div className="gl-h gl-tile-v">{r.rate}</div>
                  <div className="gl-muted">{r.note}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" className="gl-section gl-faq">
          <div className="gl-faq-head">
            <span className="gl-eyebrow">FAQ</span>
            <h2 className="gl-h gl-h2">Billing, answered plainly</h2>
          </div>
          <div className="gl-faq-list">
            {FAQS.map((f, i) => (
              <div key={f.q} className="gl-glass gl-faq-item">
                <button type="button" aria-expanded={openFaq === i} onClick={() => setOpenFaq(openFaq === i ? -1 : i)}>
                  <span>{f.q}</span><span className={`gl-plus ${openFaq === i ? 'is-open' : ''}`} aria-hidden="true">+</span>
                </button>
                {openFaq === i && <p>{f.a}</p>}
              </div>
            ))}
          </div>
        </section>

        <section id="book-demo" className="gl-section">
          <div className="gl-glass gl-demo">
            <BookingCard />
            <div className="gl-contact">
              <a href="tel:+918019952233">+91 8019952233</a>
              <a href="mailto:ameen@aotms.com">ameen@aotms.com</a>
              <span>2nd Floor, Sri Pothuri Towers, MG Road, near DV Manor, Vijayawada – 520010</span>
            </div>
          </div>
        </section>

        <footer className="gl-footer">
          <span>© 2026 AOTMS Global Pvt. Ltd. All rights reserved.</span>
          <div>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
            <Link to="/login">Sign in</Link>
            <a href="https://www.aotms.in" target="_blank" rel="noreferrer">aotms.in</a>
          </div>
        </footer>
      </div>
    </div>
  );
}
