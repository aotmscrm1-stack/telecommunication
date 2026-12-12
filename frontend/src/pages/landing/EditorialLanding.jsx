import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight, Check, Filter, MessageCircle, Mic, Clock, FileText, Smartphone,
  Phone, Lock, Sparkles, Plus,
} from 'lucide-react';
import BookingCard from './BookingCard';
import './EditorialLanding.css';

/*
 * Editorial landing page for crm.aotms.com.
 * Fonts: Minerva (display) and Muller Narrow Medium (text). Both are licensed
 * fonts: drop the files into /public/fonts (names in EditorialLanding.css) and
 * they load automatically; until then the close free fallbacks are used.
 *
 * Pricing (per user per month, + 18% GST, minimum 5 users):
 *   Basic     ₹499 quarterly · ₹799 monthly
 *   Standard  ₹799 quarterly · ₹1,099 monthly · 7,000 conversations/month, then ₹1.20 each
 *   Premium   ₹1,199 quarterly · ₹1,499 monthly · AI calling from ₹6.50 down to ₹3.50/min
 * Setup: ₹2,999 / ₹7,999 / ₹11,999 + GST on monthly; Free / ₹3,999 / ₹5,999 + GST on quarterly.
 */

const GST = 0.18;
const SEAT_OPTIONS = [5, 10, 20, 50, 100];
const inr = (n) => Math.round(n).toLocaleString('en-IN');

const PLANS = [
  {
    id: 'basic', no: '01', tier: 'Basic', name: 'Essential CRM', sub: 'Manual CRM for growing teams',
    price: { quarterly: 499, monthly: 799 }, setup: { quarterly: 0, monthly: 2999 },
    features: ['Manual CRM & lead entry', 'Business dashboard & CRM statistics', 'To-dos & digital calendar', 'Departments, attendance & daily schedule', 'Quotations, invoices & fee receipts', 'Mobile app call-recording sync'],
  },
  {
    id: 'standard', no: '02', tier: 'Standard', name: 'CRM + WhatsApp Automation', sub: 'Everything in Basic, plus', popular: true,
    price: { quarterly: 799, monthly: 1099 }, setup: { quarterly: 3999, monthly: 7999 },
    features: ['WhatsApp inbox, contacts & templates', '7,000 WhatsApp conversations / month included', 'WhatsApp automation workflows & bulk broadcasts', 'Meta Lead forms & Google Sheets live sync', 'Campaigns & multilingual call transcription', 'Payslips & HR letters'],
    note: 'Then ₹1.20 per conversation after 7,000 a month. Meta message charges are billed separately at cost.',
  },
  {
    id: 'premium', no: '03', tier: 'Premium', name: 'Complete CRM + AI Calling', sub: 'Everything in Standard, plus',
    price: { quarterly: 1199, monthly: 1499 }, setup: { quarterly: 5999, monthly: 11999 },
    features: ['AI Calling agent in Telugu, Hindi & English', 'AI Calling wallet — from ₹6.50 down to ₹3.50/min', 'Advanced multi-step WhatsApp automation', 'Performance & compliance analytics', 'Zoho CRM, 99acres, API access & webhooks', 'Priority onboarding & dedicated support'],
    note: 'Includes the same 7,000 conversations / month as Standard.',
  },
];

const CALL_TIERS = [
  { no: '01', name: 'Pay as you go', rate: '6.50', pack: 'Recharge from 1,000 minutes', amount: '₹6,500 + GST' },
  { no: '02', name: 'Growth', rate: '5.50', pack: '5,000-minute pack', amount: '₹27,500 + GST', featured: true },
  { no: '03', name: 'Scale', rate: '3.50', pack: '25,000-minute pack', amount: '₹87,500 + GST' },
];

const WA_RATES = [
  { name: 'Marketing', rate: '₹0.8631', note: 'offers, launches, festive blasts' },
  { name: 'Utility', rate: '₹0.1150', note: 'fee reminders, demo alerts' },
  { name: 'Authentication', rate: '₹0.1150', note: 'OTPs and login codes' },
  { name: 'Service', rate: '1,000 free', note: 'replies each month, then ₹0.1150' },
];

const CHANNELS = ['WhatsApp Cloud API', 'Meta Lead Ads', 'Google Sheets', 'JustDial', 'IndiaMart', '99acres', 'MagicBricks', 'Airtel · Jio · Vi SIP', 'Razorpay', 'ZKTeco', 'n8n & Zapier'];

const SETUP_ROWS = [
  { plan: 'Basic', covers: 'Workspace, branding, pipelines, roles, lead import (up to 10,000 records), team training', monthly: 2999, quarterly: 0 },
  { plan: 'Standard', covers: 'Basic setup + WhatsApp Cloud API & number verification, first templates, Meta Lead forms & Sheets sync', monthly: 7999, quarterly: 3999 },
  { plan: 'Premium', covers: 'Standard setup + AI Calling agent script in your language, call-transfer rules and number connection', monthly: 11999, quarterly: 5999 },
];

const FAQS = [
  { q: 'Why is setup cheaper on quarterly plans?', a: 'A 3-month plan lets us spread the onboarding work over the subscription, so Basic setup is free and Standard and Premium setup is half price. Monthly plans pay the full one-time setup fee.' },
  { q: 'How does billing work?', a: 'Quarterly plans are billed once every 3 months; monthly plans are billed every month. All prices are per user per month, plus 18% GST shown separately on every invoice. Minimum 5 users.' },
  { q: 'What counts as a WhatsApp conversation?', a: 'One 24-hour chat window with a contact. Standard and Premium include 7,000 a month; after that each conversation is ₹1.20. Meta’s own message charges are passed through at cost with no markup.' },
  { q: 'How is AI Calling charged?', a: 'From a prepaid wallet, per connected minute: ₹6.50 pay-as-you-go, ₹5.50 on the 5,000-minute pack and ₹3.50 on the 25,000-minute pack, plus GST. The calling phone number, rental and KYC are separate.' },
  { q: 'Can we switch plans or add users?', a: 'Upgrade or add seats any time with prorated billing. Downgrades and a switch from quarterly to monthly apply from your next renewal.' },
];

const BARS = [42, 64, 50, 78, 58, 92, 70, 84, 46, 66, 88, 54, 72, 40, 62, 80, 52, 74, 60, 86, 48, 68, 56, 76];

function Tick() {
  return <Check size={16} strokeWidth={2.4} aria-hidden="true" className="ed-tick" />;
}

function HeroVisual() {
  return (
    <div className="ed-visual" aria-hidden="true">
      <svg className="ed-orbit" viewBox="0 0 200 200">
        <defs><path id="ed-circle" d="M100,100 m-80,0 a80,80 0 1,1 160,0 a80,80 0 1,1 -160,0" /></defs>
        <text><textPath href="#ed-circle">ONE LOGIN · SALES · WHATSAPP · AI CALLING · ATTENDANCE · </textPath></text>
      </svg>
      <div className="ed-arch">
        <div className="ed-arch-grid" />
        <div className="ed-arch-sun" />
      </div>
      <div className="ed-card">
        <div className="ed-card-top">
          <span className="ed-eyebrow">Today’s pipeline · sample</span>
          <span className="ed-live"><i />Live</span>
        </div>
        <div className="ed-card-stats">
          <div><b className="ed-display">48</b><span>New leads</span></div>
          <div><b className="ed-display">132</b><span>Calls done</span></div>
          <div><b className="ed-display">17</b><span>Demos booked</span></div>
        </div>
        <div className="ed-card-lead">
          <span className="ed-avatar">RK</span>
          <div><strong>Ravindra Kumar</strong><span>Full Stack Java · <em>Hot lead</em></span></div>
          <span className="ed-chip-dark"><Phone size={13} /> Follow up</span>
        </div>
        <div className="ed-card-wa">
          <span className="ed-eyebrow"><MessageCircle size={13} /> WhatsApp · auto-reply</span>
          <p>Next Java batch starts Monday — fee details and syllabus sent.</p>
        </div>
        <div className="ed-card-ai">
          <span className="ed-eyebrow"><Sparkles size={13} /> AI call · transcript ready</span>
          <div className="ed-wave">{BARS.map((h, i) => <i key={i} style={{ height: `${h}%`, animationDelay: `${i * 60}ms` }} />)}</div>
        </div>
      </div>
    </div>
  );
}

export default function EditorialLanding() {
  const [cycle, setCycle] = useState('quarterly');
  const [seats, setSeats] = useState(5);
  const [openFaq, setOpenFaq] = useState(0);
  const months = cycle === 'quarterly' ? 3 : 1;

  return (
    <div className="ed-root">
      <header className="ed-nav">
        <a href="#top" className="ed-brand">
          <span className="ed-logo" aria-hidden="true">&lt;/&gt;</span>
          <span className="ed-display ed-brand-name">AOTMS<i>.</i></span>
          <span className="ed-tag">CRM</span>
        </a>
        <nav className="ed-links" aria-label="Main">
          <a href="#features">Platform</a>
          <a href="#pricing">Pricing</a>
          <a href="#ai-calling">AI Calling</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="ed-nav-cta">
          <Link to="/login" className="ed-login"><Lock size={14} aria-hidden="true" /> Log in</Link>
          <a href="#book-demo" className="ed-btn ed-btn--dark">Book a demo <span className="ed-btn-dot"><ArrowUpRight size={15} /></span></a>
        </div>
      </header>

      <main>
        <section id="top" className="ed-hero ed-wrap">
          <div className="ed-hero-copy">
            <span className="ed-kicker">Sales + operations platform · Made in Vijayawada</span>
            <h1 className="ed-display ed-h1">
              Every lead, call &amp; <em className="ed-accent">WhatsApp</em> reply in one <em>clear</em> login.
            </h1>
            <p className="ed-lede">
              Meta, JustDial and spreadsheet leads, recorded calls, WhatsApp automation, AI calling, attendance and
              quotations — one CRM your counsellors, HR and accounts actually share.
            </p>
            <div className="ed-cta-row">
              <a href="#book-demo" className="ed-btn ed-btn--accent">Book a free demo <ArrowUpRight size={17} /></a>
              <a href="#pricing" className="ed-btn ed-btn--line">Plans from ₹499 / user</a>
            </div>
            <p className="ed-fine">No credit card · Free setup on quarterly Basic · We import your leads for you</p>
          </div>
          <HeroVisual />
        </section>

        <section className="ed-marquee" aria-label="Integrations">
          <div className="ed-wrap ed-marquee-head">
            <span className="ed-eyebrow">Connected to</span>
            <span className="ed-eyebrow">11 channels · one pipeline</span>
          </div>
          <div className="ed-marquee-track">
            {[0, 1].map((k) => (
              <div className="ed-marquee-row" key={k} aria-hidden={k === 1}>
                {CHANNELS.map((c, i) => (
                  <React.Fragment key={c}>
                    <span className={`ed-display ${i % 2 ? 'ed-italic' : ''}`}>{c}</span>
                    <Sparkles className="ed-spark" size={22} aria-hidden="true" />
                  </React.Fragment>
                ))}
              </div>
            ))}
          </div>
        </section>

        <section className="ed-statement ed-wrap">
          <span className="ed-eyebrow">One login · sales, marketing &amp; back office</span>
          <p className="ed-display ed-statement-text">
            Stop re-typing the same data <span>into a spreadsheet, a dialer, a <em>WhatsApp</em> phone and a billing tool.</span>
          </p>
        </section>

        <section id="features" className="ed-wrap ed-section">
          <div className="ed-head">
            <span className="ed-kicker">Everything after the lead</span>
            <h2 className="ed-display ed-h2">One system, <em>six fewer</em> tabs.</h2>
          </div>
          <div className="ed-bento">
            <article className="ed-tile ed-tile--wide">
              <span className="ed-num">01</span>
              <Filter className="ed-ico" size={22} aria-hidden="true" />
              <h3 className="ed-display ed-h3">Leads from every channel</h3>
              <p>Meta and Instagram forms, Google Sheets tabs, JustDial and portal webhooks, Excel imports — one pipeline with campaign-wise owners.</p>
              <div className="ed-sources">
                {[['Meta / Instagram', 100], ['Google Sheets', 45], ['JustDial', 27], ['Portal webhooks', 12]].map(([n, w]) => (
                  <div key={n} className="ed-source"><span>{n}</span><i><b style={{ width: `${w}%` }} /></i></div>
                ))}
              </div>
            </article>
            <article className="ed-tile">
              <span className="ed-num">02</span>
              <MessageCircle className="ed-ico" size={22} aria-hidden="true" />
              <h3 className="ed-display ed-h3">WhatsApp that follows up for you</h3>
              <p>Two-way team inbox, template blasts, keyword auto-replies and a shared opt-out list on the official Meta Cloud API.</p>
              <div className="ed-bubbles"><span>Fees for Java batch?</span><span>Auto-reply: fee details &amp; syllabus sent ✓</span></div>
            </article>
            <article className="ed-tile ed-tile--ink">
              <span className="ed-num">03</span>
              <Mic className="ed-ico" size={22} aria-hidden="true" />
              <h3 className="ed-display ed-h3">Calls, recordings &amp; AI transcripts</h3>
              <p>Click-to-call, recording playback and transcripts that turn Telugu-English calls into readable text.</p>
            </article>
            <article className="ed-tile">
              <span className="ed-num">04</span>
              <Clock className="ed-ico" size={22} aria-hidden="true" />
              <h3 className="ed-display ed-h3">Attendance &amp; activity</h3>
              <p>Punch in and out, breaks, ZKTeco biometric sync, live tracking and daily schedules per department.</p>
            </article>
            <article className="ed-tile">
              <span className="ed-num">05</span>
              <FileText className="ed-ico" size={22} aria-hidden="true" />
              <h3 className="ed-display ed-h3">Finance &amp; HR documents</h3>
              <p>Quotations, invoices, fee receipts, payslips, offer, experience and relieving letters from the same records.</p>
            </article>
            <article className="ed-tile ed-tile--wide ed-tile--accent">
              <span className="ed-num">06</span>
              <Smartphone className="ed-ico" size={22} aria-hidden="true" />
              <h3 className="ed-display ed-h3">Android app &amp; open API</h3>
              <p>Dial, chat, record and punch in from the field — recordings upload in the background. Access tokens, REST endpoints and webhooks for your own stack.</p>
            </article>
          </div>
        </section>

        <section className="ed-wrap ed-section">
          <div className="ed-roles">
            <span className="ed-eyebrow ed-eyebrow--light">Shared by the whole office</span>
            <h2 className="ed-display ed-h2 ed-h2--light">One CRM your counsellors, HR and accounts <em className="ed-accent-soft">actually</em> share.</h2>
            <div className="ed-roles-grid">
              <div><span className="ed-num">01</span><h3 className="ed-display">Counsellors</h3><p>Call, follow up and convert from one lead card.</p></div>
              <div><span className="ed-num">02</span><h3 className="ed-display">HR</h3><p>Attendance, schedules, payslips and letters.</p></div>
              <div><span className="ed-num">03</span><h3 className="ed-display">Accounts</h3><p>Quotations, invoices and fee receipts with GST.</p></div>
            </div>
          </div>
        </section>

        <section id="pricing" className="ed-wrap ed-section">
          <div className="ed-head ed-head--center">
            <span className="ed-kicker">Transparent pricing · INR</span>
            <h2 className="ed-display ed-h2">Simple plans. <em>Commit for 3 months,</em> pay less.</h2>
            <p className="ed-sub">Per user per month, plus 18% GST shown separately. Minimum 5 users. WhatsApp usage and AI Calling minutes are billed separately from the subscription.</p>
          </div>

          <div className="ed-controls">
            <div className="ed-toggle" role="group" aria-label="Billing cycle">
              <button type="button" aria-pressed={cycle === 'quarterly'} className={cycle === 'quarterly' ? 'is-on' : ''} onClick={() => setCycle('quarterly')}>
                Quarterly <span className="ed-save">save up to 38%</span>
              </button>
              <button type="button" aria-pressed={cycle === 'monthly'} className={cycle === 'monthly' ? 'is-on' : ''} onClick={() => setCycle('monthly')}>
                Monthly
              </button>
            </div>
            <div className="ed-seats" role="group" aria-label="Team size">
              <span>Team size</span>
              {SEAT_OPTIONS.map((n) => (
                <button key={n} type="button" aria-pressed={n === seats} className={n === seats ? 'is-on' : ''} onClick={() => setSeats(n)}>{n}</button>
              ))}
            </div>
          </div>

          <div className="ed-plans">
            {PLANS.map((p) => {
              const price = p.price[cycle];
              const sub = price * seats * months;
              const gst = sub * GST;
              const setup = p.setup[cycle];
              const save = Math.round((1 - p.price.quarterly / p.price.monthly) * 100);
              return (
                <article key={p.id} className={`ed-plan ${p.popular ? 'ed-plan--pop' : ''}`}>
                  {p.popular && <span className="ed-pop">Most popular</span>}
                  <div className="ed-plan-head">
                    <span className="ed-eyebrow">{p.no} · {p.tier}</span>
                    <h3 className="ed-display ed-plan-name">{p.name}</h3>
                    <span className="ed-plan-sub">{p.sub}</span>
                  </div>
                  <div className="ed-price">
                    <span className="ed-display ed-price-num">₹{inr(price)}</span>
                    <span className="ed-price-unit">/ user / month<br />+ GST</span>
                  </div>
                  <div className="ed-price-meta">
                    {cycle === 'quarterly'
                      ? <><s>₹{inr(p.price.monthly)} monthly</s><span className="ed-save-chip">Save {save}%</span></>
                      : <span>₹{inr(p.price.quarterly)} on quarterly billing</span>}
                  </div>
                  <dl className="ed-break">
                    <div><dt>{seats} users × {months} {months === 3 ? 'months' : 'month'}</dt><dd>₹{inr(sub)}</dd></div>
                    <div><dt>18% GST</dt><dd>₹{inr(gst)}</dd></div>
                    <div className="ed-break-total"><dt>Billed {cycle === 'quarterly' ? 'every 3 months' : 'monthly'}</dt><dd>₹{inr(sub + gst)}</dd></div>
                    <div className="ed-break-setup"><dt>One-time setup</dt><dd>{setup === 0 ? <b>Free</b> : `₹${inr(setup)} + GST`}</dd></div>
                  </dl>
                  <ul className="ed-list">
                    {p.features.map((f) => <li key={f}><Tick />{f}</li>)}
                  </ul>
                  {p.note && <p className="ed-note">{p.note}</p>}
                  <a href="#book-demo" className={`ed-btn ${p.popular ? 'ed-btn--accent' : 'ed-btn--line'} ed-plan-cta`}>Start with {p.tier} <ArrowUpRight size={16} /></a>
                </article>
              );
            })}
          </div>

          <div className="ed-setup">
            <div className="ed-setup-head">
              <span className="ed-kicker">One-time setup &amp; onboarding</span>
              <h3 className="ed-display ed-h3 ed-h3--lg">Live from day one — <em>half price</em> on quarterly.</h3>
              <p className="ed-sub">We configure everything for your team. Migrations over 10,000 records, custom ERP work and telecom fees are quoted separately.</p>
            </div>
            <div className="ed-table" role="table" aria-label="Setup fees">
              <div className="ed-tr ed-th" role="row"><span role="columnheader">Plan</span><span role="columnheader">What we set up</span><span role="columnheader">Monthly plan</span><span role="columnheader">Quarterly plan</span></div>
              {SETUP_ROWS.map((r) => (
                <div className="ed-tr" role="row" key={r.plan}>
                  <span role="cell" className="ed-display ed-tplan">{r.plan}</span>
                  <span role="cell" className="ed-tcover">{r.covers}</span>
                  <span role="cell" className="ed-tprice"><small>Monthly</small>₹{inr(r.monthly)} + GST</span>
                  <span role="cell" className="ed-tprice ed-tprice--q"><small>Quarterly</small>{r.quarterly === 0 ? 'Free' : `₹${inr(r.quarterly)} + GST`}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="ai-calling" className="ed-wrap ed-section">
          <div className="ed-head">
            <span className="ed-kicker">Premium · AI Calling wallet</span>
            <h2 className="ed-display ed-h2">The more you call, <em>the less a minute costs.</em></h2>
            <p className="ed-sub">Prepaid, per connected minute, plus 18% GST. Covers the AI voice, speech-to-text, text-to-speech and calling infrastructure. The calling number, its rental and KYC are separate.</p>
          </div>
          <div className="ed-calls">
            {CALL_TIERS.map((t) => (
              <article key={t.name} className={`ed-call ${t.featured ? 'ed-call--feat' : ''}`}>
                <span className="ed-eyebrow">{t.no} · {t.name}</span>
                <div className="ed-call-rate"><span className="ed-display">₹{t.rate}</span><small>/ min</small></div>
                <span className="ed-call-pack">{t.pack}</span>
                <span className="ed-call-amt">{t.amount}</span>
              </article>
            ))}
          </div>

          <div className="ed-wa">
            <div className="ed-wa-head">
              <h3 className="ed-display ed-h3">WhatsApp messages, at Meta’s cost</h3>
              <span className="ed-eyebrow">Official India rates · + 18% GST · ₹0 markup</span>
            </div>
            <div className="ed-wa-grid">
              {WA_RATES.map((r) => (
                <div key={r.name}><span className="ed-eyebrow">{r.name}</span><b className="ed-display">{r.rate}</b><small>{r.note}</small></div>
              ))}
            </div>
            <p className="ed-note">Separate from the ₹1.20 AOTMS conversation fee, which applies only after 7,000 conversations a month on Standard and Premium.</p>
          </div>
        </section>

        <section id="faq" className="ed-wrap ed-section ed-faq">
          <div className="ed-head">
            <span className="ed-kicker">FAQ</span>
            <h2 className="ed-display ed-h2">Billing, <em>answered plainly.</em></h2>
          </div>
          <div className="ed-faq-list">
            {FAQS.map((f, i) => (
              <div key={f.q} className={`ed-faq-item ${openFaq === i ? 'is-open' : ''}`}>
                <button type="button" aria-expanded={openFaq === i} onClick={() => setOpenFaq(openFaq === i ? -1 : i)}>
                  <span className="ed-num">{String(i + 1).padStart(2, '0')}</span>
                  <span className="ed-faq-q">{f.q}</span>
                  <Plus size={20} className="ed-plus" aria-hidden="true" />
                </button>
                {openFaq === i && <p>{f.a}</p>}
              </div>
            ))}
          </div>
        </section>

        <section id="book-demo" className="ed-wrap ed-section">
          <div className="ed-demo">
            <div className="ed-demo-head">
              <span className="ed-eyebrow ed-eyebrow--light">On your own data</span>
              <h2 className="ed-display ed-h2 ed-h2--light">See it running on <em className="ed-accent-soft">your</em> leads.</h2>
              <div className="ed-contact">
                <a href="tel:+918019952233">+91 8019952233</a>
                <a href="mailto:ameen@aotms.com">ameen@aotms.com</a>
                <span>2nd Floor, Sri Pothuri Towers, MG Road, near DV Manor, Vijayawada – 520010</span>
              </div>
            </div>
            <BookingCard />
          </div>
        </section>
      </main>

      <footer className="ed-wrap ed-footer">
        <div>
          <span className="ed-display ed-brand-name">AOTMS<i>.</i> CRM</span>
          <p>Sales + operations platform, made in Vijayawada.</p>
        </div>
        <nav aria-label="Footer">
          <a href="#pricing">Pricing</a>
          <a href="#faq">FAQ</a>
          <Link to="/login">Sign in</Link>
          <a href="https://www.aotms.in" target="_blank" rel="noreferrer">aotms.in</a>
        </nav>
        <span className="ed-copy">© 2026 AOTMS Global Pvt. Ltd.</span>
      </footer>
    </div>
  );
}
