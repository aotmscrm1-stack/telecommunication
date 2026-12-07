import React, { useState, useEffect, useRef, forwardRef } from 'react';
import {
  FileText,
  Search,
  Download,
  Trash2,
  Eye,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  RefreshCw,
  X,
  GraduationCap,
  Save,
  Printer,
  Pencil,
  Upload,
  Plus,
} from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { invoicesAPI } from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import { canDelete } from '../../../utils/permissions';

import atmLogoImg from '../../../assets/atm-logo.jpeg';
import logoImg from '../../../assets/aotms-global-logo.png';
import aotmsStampImg from '../../../assets/image-removebg-preview.png';
import deenazSignatureImg from '../../../assets/deenaz-signature.png';

const DOC_TYPE = 'internship_offer';
const REF_PREFIX = 'AOTMS-OFFER';
const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024;

const INTERNSHIP_TYPES = [
  'Technical Internship',
  'Project-Based Internship',
  'Industrial Internship',
  'Training cum Internship',
];

const INTERNSHIP_MODES = ['Offline', 'Online', 'Hybrid'];

const COMPENSATION_TYPES = ['Unpaid', 'Paid'];

const DEFAULT_CONFIDENTIALITY =
  'All information, data, documents, code and materials accessed during the internship are strictly confidential and must not be disclosed, copied or reused outside the scope of the internship, during or after its completion.';

const DEFAULT_CONDUCT =
  'You are expected to maintain professional conduct, adhere to company policies and keep all project and business information confidential during the internship.';

const DEFAULT_ACCEPTANCE =
  'I hereby accept the internship offer from AOTMS Global Pvt Ltd and agree to abide by the applicable internship terms and conditions.';

const todayLong = () =>
  new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });

const addDaysLong = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
};

const articleFor = (word = '') => (/^(?:[aeiou]|hr\b)/i.test(String(word).trim()) ? 'an' : 'a');

const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

// Accepts "19 June 2026", "2026-06-19" and "19/06/2026"
const parseDate = (value = '') => {
  const raw = String(value).trim();
  if (!raw) return null;

  const long = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(raw);
  if (long) {
    const month = MONTHS.findIndex((m) => m.startsWith(long[2].toLowerCase().slice(0, 3)));
    if (month >= 0) return new Date(Number(long[3]), month, Number(long[1]));
  }

  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(raw);
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));

  const dmy = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(raw);
  if (dmy) return new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));

  const fallback = new Date(raw);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
};

// "2 months and 29 days" between the internship start and end dates
const computeDuration = (start, end) => {
  const from = parseDate(start);
  const to = parseDate(end);
  if (!from || !to || to < from) return '';

  let months = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
  let days = to.getDate() - from.getDate();
  if (days < 0) {
    months -= 1;
    days += new Date(to.getFullYear(), to.getMonth(), 0).getDate();
  }
  if (months < 0) return '';

  const parts = [];
  if (months > 0) parts.push(`${months} ${months === 1 ? 'month' : 'months'}`);
  if (days > 0) parts.push(`${days} ${days === 1 ? 'day' : 'days'}`);
  return parts.length ? parts.join(' and ') : 'less than a day';
};

const DEFAULT_INTERNSHIP_OFFER = {
  doc_type: DOC_TYPE,
  letter_title: 'INTERNSHIP OFFER LETTER',
  invoice_number: '',
  letter_date: todayLong(),
  valid_until: addDaysLong(7),
  // Organisation
  company_name: 'AOTMS Global Pvt Ltd',
  phone: '+91 80199-42233',
  email: 'hr@aotms.com',
  office_address: '',
  // Student
  student_name: '',
  student_email: '',
  student_phone: '',
  college_name: '',
  roll_number: '',
  // Internship
  internship_role: '',
  department: '',
  internship_type: 'Technical Internship',
  start_date: '',
  end_date: '',
  duration: '',
  internship_mode: 'Offline',
  work_location: '',
  reporting_manager: '',
  // Work and project
  responsibilities: '',
  project_title: '',
  project_description: '',
  technologies_used: '',
  // Terms
  compensation_type: 'Unpaid',
  stipend_amount: '',
  working_days: '',
  working_hours: '',
  confidentiality_terms: DEFAULT_CONFIDENTIALITY,
  additional_terms: '',
  // Authorisation
  signatory_name: 'Deenaz Shaik',
  signatory_designation: 'HR Manager',
  signature_image: '',
  seal_image: '',
  // Acceptance
  acceptance_note: DEFAULT_ACCEPTANCE,
  acceptance_date: '',
  notes: '',
};

const SAMPLE_INTERNSHIP_OFFER = {
  ...DEFAULT_INTERNSHIP_OFFER,
  letter_date: '07 December 2026',
  valid_until: '14 December 2026',
  office_address: '2nd Floor, Tech Square, Kondapur, Hyderabad, Telangana 500084',
  student_name: 'Ananya Reddy',
  student_email: 'ananya.reddy@example.com',
  student_phone: '+91 90000-12345',
  college_name: 'Andhra Loyola Institute of Engineering and Technology',
  roll_number: '21A91A0501',
  internship_role: 'AI Associate',
  department: 'Product Engineering',
  internship_type: 'Project-Based Internship',
  start_date: '05 January 2027',
  end_date: '04 April 2027',
  internship_mode: 'Hybrid',
  work_location: 'Hyderabad office / Remote',
  reporting_manager: 'Deenaz Shaik, HR Manager',
  responsibilities:
    'Assist the engineering team with lead automation workflows and internal dashboards.\nParticipate in daily stand-ups, code reviews and documentation.\nSupport testing, reporting and continuous improvement of assigned modules.',
  project_title: 'Lead Automation Suite',
  project_description:
    'Contribute to the design and delivery of lead qualification workflows and WhatsApp automation used by the sales team, including message templating, follow-up scheduling and reporting dashboards.',
  technologies_used: 'React, Node.js, MongoDB, WhatsApp Cloud API',
  compensation_type: 'Paid',
  stipend_amount: '15,000 per month',
  working_days: 'Monday to Friday',
  working_hours: '10:00 AM to 6:00 PM',
  additional_terms:
    'The internship is subject to satisfactory performance and may be extended by mutual written agreement.\nEither party may discontinue the internship with one week of written notice.',
  notes: 'Sample internship offer letter.',
};

const Field = ({ label, value, onChange, placeholder, required, help, readOnly }) => (
  <div>
    <label className="text-xs font-semibold text-slate-600 mb-1 block">
      {label}
      {required && <span className="text-rose-500"> *</span>}
    </label>
    <input
      type="text"
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      readOnly={readOnly}
      className={`w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 ${
        readOnly ? 'bg-slate-50 text-slate-600' : ''
      }`}
    />
    {help && <p className="text-[11px] text-slate-400 mt-1">{help}</p>}
  </div>
);

const TextArea = ({ label, value, onChange, rows = 3, placeholder, help }) => (
  <div>
    <label className="text-xs font-semibold text-slate-600 mb-1 block">{label}</label>
    <textarea
      rows={rows}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 resize-y"
    />
    {help && <p className="text-[11px] text-slate-400 mt-1">{help}</p>}
  </div>
);

const Select = ({ label, value, onChange, options, help, required }) => (
  <div>
    <label className="text-xs font-semibold text-slate-600 mb-1 block">
      {label}
      {required && <span className="text-rose-500"> *</span>}
    </label>
    <select
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
    >
      {options.map((opt) => {
        const item = typeof opt === 'string' ? { value: opt, label: opt } : opt;
        return (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        );
      })}
    </select>
    {help && <p className="text-[11px] text-slate-400 mt-1">{help}</p>}
  </div>
);

const ImageUpload = ({ label, value, onChange, onClear, hint }) => (
  <div>
    <label className="text-xs font-semibold text-slate-600 mb-1 block">{label}</label>
    <div className="flex items-center gap-3 flex-wrap">
      <label className="px-3 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer flex items-center gap-1.5 border border-slate-200">
        <Upload size={13} /> Choose Image
        <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onChange} />
      </label>
      {value ? (
        <div className="flex items-center gap-2">
          <img
            src={value}
            alt={`${label} preview`}
            className="h-9 w-auto max-w-[120px] object-contain rounded border border-slate-200 bg-white p-0.5"
          />
          <button
            type="button"
            onClick={onClear}
            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
            title="Remove image"
          >
            <X size={14} />
          </button>
        </div>
      ) : (
        <span className="text-[11px] text-slate-400">{hint}</span>
      )}
    </div>
  </div>
);

// ── Internship Offer Letter Document (single A4 page) ───────────────────────
export const InternshipOfferLetterDocument = forwardRef(({ invoiceData = {}, isPreview = false }, ref) => {
  const d = invoiceData || {};
  const company = (d.company_name || 'AOTMS Global Pvt Ltd').trim();
  const studentName = (d.student_name || d.client_name || '').trim() || 'Student Name';
  const designation = (d.internship_role || d.designation || '').trim() || 'Intern';
  const internshipType = (d.internship_type || '').trim();
  const startDate = (d.start_date || '').trim();
  const endDate = (d.end_date || '').trim();
  const duration = computeDuration(d.start_date, d.end_date) || (d.duration || '').trim();

  const sealSrc = (d.seal_image || '').trim() || aotmsStampImg;
  const signatureSrc = (d.signature_image || '').trim() || deenazSignatureImg;

  const compensation =
    (d.compensation_type || '').trim() === 'Paid'
      ? `Paid${(d.stipend_amount || '').trim() ? ` — ${String(d.stipend_amount).trim()}` : ''}`
      : (d.compensation_type || '').trim() === 'Unpaid'
        ? 'Unpaid'
        : '';

  const detailRows = [
    ['Internship Designation', designation],
    ['Department', (d.department || '').trim()],
    ['Internship Type', internshipType],
    ['Duration', duration],
    ['Start Date', startDate],
    ['End Date', endDate],
    ['Internship Mode', (d.internship_mode || '').trim()],
    ['Work Location', (d.work_location || '').trim()],
    ['Reporting Manager', (d.reporting_manager || '').trim()],
    ['Working Days', (d.working_days || '').trim()],
    ['Working Hours', (d.working_hours || '').trim()],
    ['Compensation', compensation],
  ].filter(([, value]) => value);

  const responsibilityLines = String(d.responsibilities || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const projectRows = [
    ['Project Title', (d.project_title || '').trim()],
    ['Technologies Used', (d.technologies_used || '').trim()],
    ['Description', (d.project_description || '').trim()],
  ].filter(([, value]) => value);
  const hasProject = projectRows.length > 0;

  const additionalTermLines = String(d.additional_terms || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const confidentiality = (d.confidentiality_terms || '').trim();
  const hasTerms = Boolean(confidentiality || additionalTermLines.length);

  const pageStyle = {
    backgroundColor: '#ffffff',
    color: '#111827',
    fontFamily: "'Inter', Arial, sans-serif",
    fontSize: '14.5px',
    lineHeight: 1.55,
    width: '794px',
    minHeight: '1123px',
    boxSizing: 'border-box',
    padding: '22px 20px',
    marginBottom: isPreview ? '20px' : '0px',
    position: 'relative',
    boxShadow: isPreview ? '0 4px 14px rgba(0,0,0,0.08)' : 'none',
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
  };

  const headerStyle = { padding: '0 14px' };
  const bodyStyle = { padding: '0 62px', boxSizing: 'border-box' };

  const sectionTitle = {
    fontSize: '10.5px',
    fontWeight: 700,
    letterSpacing: '1.1px',
    textTransform: 'uppercase',
    color: '#475569',
    marginBottom: 6,
  };

  return (
    <div ref={ref} style={{ width: '100%', maxWidth: '810px', margin: '0 auto', boxSizing: 'border-box' }}>
      <div className="letter-page" style={pageStyle}>
        {/* Letterhead */}
        <div style={headerStyle}>
          <div style={{ display: 'flex', justifyContent: 'center', padding: '0 62px' }}>
            <img
              src={logoImg}
              alt={`${company} letterhead`}
              style={{ width: '100%', maxWidth: 440, height: 'auto', objectFit: 'contain', display: 'block' }}
              onError={(e) => {
                e.target.src = atmLogoImg;
              }}
            />
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              marginTop: 4,
              fontSize: 13,
              fontWeight: 600,
              letterSpacing: '0.2px',
              color: '#1f2937',
            }}
          >
            <span>Phone: {d.phone || '+91 80199-42233'}</span>
            <span>
              Email:{' '}
              <a
                href={`mailto:${d.email || 'hr@aotms.com'}`}
                style={{ color: '#1d4ed8', textDecoration: 'underline' }}
              >
                {d.email || 'hr@aotms.com'}
              </a>
            </span>
          </div>
          {(d.office_address || '').trim() && (
            <div
              style={{
                marginTop: 2,
                fontSize: 12,
                color: '#334155',
                textAlign: 'center',
                lineHeight: 1.4,
              }}
            >
              {String(d.office_address).trim()}
            </div>
          )}
          <div style={{ borderTop: '1px solid #94a3b8', marginTop: 8 }} />
        </div>

        {/* Body */}
        <div style={{ ...bodyStyle, display: 'flex', flexDirection: 'column', flex: '1 1 auto' }}>
          {/* Title */}
          <div style={{ textAlign: 'center', marginTop: 24 }}>
            <span
              style={{
                fontSize: '23px',
                fontWeight: 600,
                letterSpacing: '1.2px',
                textDecoration: 'underline',
                textUnderlineOffset: '6px',
                color: '#0f172a',
              }}
            >
              {d.letter_title || 'INTERNSHIP OFFER LETTER'}
            </span>
          </div>

          {/* Reference (left) and issue date (right) */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              gap: 16,
              marginTop: 18,
              paddingBottom: 6,
              borderBottom: '1px solid #cbd5e1',
              fontSize: 13,
              color: '#334155',
            }}
          >
            <span>
              <span style={{ fontWeight: 700, color: '#0f172a' }}>Ref. No.:</span>{' '}
              {d.invoice_number || '—'}
            </span>
            <span>
              <span style={{ fontWeight: 700, color: '#0f172a' }}>Date of Issue:</span>{' '}
              {d.letter_date || todayLong()}
            </span>
          </div>

          {/* Subject + salutation */}
          <div style={{ marginTop: 16 }}>
            <div style={{ fontWeight: 700, color: '#0f172a' }}>
              Subject: Offer of Internship – {designation}
            </div>
            <div style={{ marginTop: 10, fontWeight: 600 }}>{`Dear ${studentName},`}</div>
          </div>

          {/* Body copy */}
          <div style={{ textAlign: 'left', marginTop: 8, color: '#111827' }}>
            <p data-block="keep" style={{ margin: '0 0 8px 0' }}>
              {'We are pleased to offer you an internship opportunity at '}
              <span style={{ fontWeight: 700 }}>{company}</span>
              {' for the position of '}
              <span style={{ fontWeight: 700 }}>{designation}</span>
              {'.'}
            </p>

            <p data-block="keep" style={{ margin: '0 0 8px 0' }}>
              {startDate && endDate ? (
                <>
                  {'Your internship will commence on '}
                  <span style={{ fontWeight: 700 }}>{startDate}</span>
                  {' and conclude on '}
                  <span style={{ fontWeight: 700 }}>{endDate}</span>
                  {duration ? ', for a duration of ' : ''}
                  {duration ? <span style={{ fontWeight: 700 }}>{duration}</span> : null}
                  {'.'}
                </>
              ) : (
                'Your internship dates will be confirmed in writing by the Human Resources team.'
              )}
            </p>

            <p data-block="keep" style={{ margin: '0 0 8px 0' }}>
              {'During this internship, you will have the opportunity to gain practical industry experience, '}
              {'enhance your technical skills, participate in assigned projects and work under the guidance of our team.'}
            </p>
          </div>

          {/* Internship details */}
          <div
            data-block="keep"
            style={{
              border: '1px solid #d7dee7',
              borderRadius: '6px',
              backgroundColor: '#f8fafc',
              padding: '8px 12px',
              margin: '2px 0 10px 0',
            }}
          >
            <div style={sectionTitle}>Internship Details</div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                columnGap: 18,
                rowGap: 4,
              }}
            >
              {detailRows.map(([label, value]) => (
                <div key={label} style={{ display: 'flex', gap: 6, alignItems: 'baseline' }}>
                  <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#475569', whiteSpace: 'nowrap' }}>
                    {label}:
                  </span>
                  <span style={{ fontSize: '12.5px', color: '#111827', wordBreak: 'break-word' }}>{value}</span>
                </div>
              ))}
            </div>
            {(d.valid_until || '').trim() && (
              <div style={{ marginTop: 6, fontSize: '11.5px', color: '#475569' }}>
                This offer is valid until{' '}
                <span style={{ fontWeight: 600, color: '#111827' }}>{String(d.valid_until).trim()}</span>.
              </div>
            )}
          </div>

          {/* Responsibilities — only when provided */}
          {responsibilityLines.length > 0 && (
            <div data-block="keep" style={{ margin: '2px 0 10px 0' }}>
              <div style={sectionTitle}>Responsibilities</div>
              {responsibilityLines.map((line) => (
                <div
                  key={line}
                  style={{ display: 'flex', gap: 7, marginBottom: 3, fontSize: '14px', lineHeight: 1.5 }}
                >
                  <span style={{ color: '#047857', flex: '0 0 auto' }}>•</span>
                  <span style={{ wordBreak: 'break-word' }}>{line}</span>
                </div>
              ))}
            </div>
          )}

          {/* Project details — only when provided */}
          {hasProject && (
            <div
              data-block="keep"
              style={{
                border: '1px solid #d7dee7',
                borderRadius: '6px',
                backgroundColor: '#f8fafc',
                padding: '8px 12px',
                margin: '2px 0 10px 0',
              }}
            >
              <div style={sectionTitle}>Project Details</div>
              {projectRows.map(([label, value], idx) => (
                <div
                  key={label}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '124px 1fr',
                    columnGap: 10,
                    paddingTop: idx === 0 ? 0 : 3,
                    alignItems: 'baseline',
                  }}
                >
                  <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>{label}</span>
                  <span style={{ fontSize: '13px', color: '#111827', wordBreak: 'break-word' }}>{value}</span>
                </div>
              ))}
            </div>
          )}

          {/* Terms and conditions — only when provided */}
          {hasTerms && (
            <div data-block="keep" style={{ margin: '2px 0 10px 0' }}>
              <div style={sectionTitle}>Internship Terms &amp; Conditions</div>
              <p style={{ margin: '0 0 5px 0', fontSize: '13.5px', lineHeight: 1.5, whiteSpace: 'pre-line' }}>
                {DEFAULT_CONDUCT}
              </p>
              {confidentiality && (
                <p style={{ margin: '0 0 5px 0', fontSize: '13.5px', lineHeight: 1.5, whiteSpace: 'pre-line' }}>
                  {confidentiality}
                </p>
              )}
              {additionalTermLines.map((line) => (
                <div
                  key={line}
                  style={{ display: 'flex', gap: 7, marginBottom: 3, fontSize: '13.5px', lineHeight: 1.5 }}
                >
                  <span style={{ color: '#047857', flex: '0 0 auto' }}>•</span>
                  <span style={{ wordBreak: 'break-word' }}>{line}</span>
                </div>
              ))}
            </div>
          )}

          <p data-block="keep" style={{ margin: '0 0 4px 0' }}>
            {'We welcome you to '}
            <span style={{ fontWeight: 700 }}>{company}</span>
            {' and look forward to having you as part of our team. We wish you a productive and rewarding internship experience.'}
          </p>

          {/* Sign-off — stamp with the authorised signature overlaid */}
          <div data-block="keep" style={{ marginTop: 20 }}>
            <div style={{ fontSize: 14.5, fontWeight: 600, color: '#0f172a' }}>Sincerely,</div>

            <div
              style={{
                position: 'relative',
                width: 74,
                height: 76,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '2px 0 2px',
              }}
            >
              <img
                src={sealSrc}
                alt="Company seal"
                style={{ width: 74, height: 74, maxWidth: 'none', objectFit: 'contain', display: 'block' }}
              />
              <img
                src={signatureSrc}
                alt="Authorised signature"
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: 130,
                  height: 'auto',
                  maxWidth: 'none',
                  objectFit: 'contain',
                  mixBlendMode: 'multiply',
                  pointerEvents: 'none',
                }}
              />
            </div>

            <div style={{ marginTop: 2, fontSize: 14.5, fontWeight: 700, color: '#0f172a', lineHeight: 1.45 }}>
              {d.signatory_name || 'Deenaz Shaik'}
            </div>
            <div style={{ fontSize: 14, color: '#334155', lineHeight: 1.45 }}>
              {d.signatory_designation || 'HR Manager'}
            </div>
            <div style={{ fontSize: 14, color: '#334155', lineHeight: 1.45 }}>{company}</div>
          </div>

          {/* Candidate acceptance */}
          <div
            data-block="keep"
            style={{
              marginTop: 18,
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              padding: '8px 12px 10px',
              backgroundColor: '#fbfcfd',
            }}
          >
            <div style={sectionTitle}>Candidate Acceptance</div>
            <p style={{ margin: '0 0 10px 0', fontSize: '13px', lineHeight: 1.5, color: '#1f2937' }}>
              {fillFallback(d.acceptance_note)}
            </p>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 24, fontSize: '12.5px', color: '#334155' }}>
              <span>Student Signature: ____________________________</span>
              <span>
                Acceptance Date:{' '}
                {(d.acceptance_date || '').trim() ? (
                  <span style={{ fontWeight: 600, color: '#111827' }}>{String(d.acceptance_date).trim()}</span>
                ) : (
                  '____________________'
                )}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

// Keeps the acceptance statement readable when the field is cleared
function fillFallback(value) {
  const text = String(value || '').trim();
  return text || DEFAULT_ACCEPTANCE;
}

// ── A4 pagination shared by the PDF and print paths ─────────────────────────
const PAGE_W = 794;
const PAGE_H = 1123;
const PAGE_GUTTER = 22;

const waitForImages = (root) =>
  Promise.all(
    Array.from(root.querySelectorAll('img')).map(
      (img) =>
        new Promise((resolve) => {
          if (img.complete) return resolve();
          img.onload = resolve;
          img.onerror = resolve;
          return undefined;
        })
    )
  );

// Break between content blocks so no line, table or stamp is ever cut in half.
// Each page ends where the next block starts, and continuation pages get a top gutter.
const computePageSlices = (node) => {
  const nodeTop = node.getBoundingClientRect().top;
  const total = node.scrollHeight;
  const blockTops = Array.from(node.querySelectorAll('[data-block]'))
    .map((el) => el.getBoundingClientRect().top - nodeTop)
    .filter((top) => top > 1)
    .sort((a, b) => a - b);

  const slices = [];
  let start = 0;
  for (let index = 0; index < 20; index += 1) {
    const padTop = index === 0 ? 0 : PAGE_GUTTER;
    const limit = start + (PAGE_H - padTop);

    if (total <= limit) {
      slices.push({ start, height: padTop + (total - start), padTop });
      break;
    }

    const breakAt = blockTops.filter((top) => top > start + 80 && top <= limit).pop();
    const next = breakAt !== undefined ? breakAt : limit;
    if (next <= start) break;

    slices.push({ start, height: padTop + (next - start), padTop });
    start = next;
  }
  return slices;
};

const buildPageElements = (node) => {
  const sheetHtml = node.outerHTML;
  return computePageSlices(node).map(({ start, height, padTop }) => {
    const page = document.createElement('div');
    page.style.cssText = `position:relative;width:${PAGE_W}px;height:${height}px;overflow:hidden;background:#ffffff;`;
    const inner = document.createElement('div');
    inner.style.cssText = `position:absolute;top:${padTop - start}px;left:0;width:${PAGE_W}px;`;
    inner.innerHTML = sheetHtml;
    const sheet = inner.firstElementChild;
    if (sheet) {
      sheet.style.boxShadow = 'none';
      sheet.style.margin = '0';
    }
    page.appendChild(inner);
    page.dataset.pageHeight = String(height);
    return page;
  });
};

export default function InternshipOfferLetter() {
  const { user } = useAuth();
  const [form, setForm] = useState(DEFAULT_INTERNSHIP_OFFER);
  const [activeTab, setActiveTab] = useState('create');
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [saving, setSaving] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const printRef = useRef(null);
  const modalPrintRef = useRef(null);

  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  const computedDuration = computeDuration(form.start_date, form.end_date);

  const flash = (setter, message) => {
    setter(message);
    setTimeout(() => setter(''), 4500);
  };

  const loadHistory = async () => {
    setLoadingHistory(true);
    try {
      const res = await invoicesAPI.getAll({ doc_type: DOC_TYPE, search, limit: 100 });
      setHistory(res.data.invoices || []);
    } catch (err) {
      console.error('Failed to load internship offer letters:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'history') loadHistory();
  }, [activeTab, search]);

  // Offer references are reserved from saved offer records only, so completion
  // certificate numbering and offer numbering never collide.
  const ensureUniqueRef = async (candidate = '') => {
    const year = new Date().getFullYear();
    let records = [];
    try {
      const res = await invoicesAPI.getAll({ doc_type: DOC_TYPE, limit: 1000 });
      records = res.data.invoices || [];
    } catch {
      records = [];
    }

    const taken = new Set(
      records.filter((rec) => rec._id !== editingId).map((rec) => String(rec.invoice_number || '').trim())
    );

    const preferred = String(candidate || '').trim();
    if (preferred && !taken.has(preferred)) return preferred;

    const maxSeq = records.reduce((max, rec) => {
      const match = /-(\d+)$/.exec(rec.invoice_number || '');
      const seq = match ? Number(match[1]) : 0;
      return seq > max ? seq : max;
    }, 0);

    return `${REF_PREFIX}-${year}-${String(maxSeq + 1).padStart(3, '0')}`;
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const next = await ensureUniqueRef('');
      if (!cancelled) setForm((prev) => (prev.invoice_number ? prev : { ...prev, invoice_number: next }));
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const validate = () => {
    const missing = [];
    if (!String(form.student_name || '').trim()) missing.push('Student Full Name');
    if (!String(form.internship_role || '').trim()) missing.push('Internship Designation');
    if (!String(form.start_date || '').trim()) missing.push('Start Date');
    if (!String(form.end_date || '').trim()) missing.push('End Date');

    if (missing.length) {
      flash(setErrorMessage, `Please complete the required fields: ${missing.join(', ')}.`);
      return false;
    }

    const from = parseDate(form.start_date);
    const to = parseDate(form.end_date);
    if (from && to && to < from) {
      flash(setErrorMessage, 'End Date cannot be earlier than Start Date.');
      return false;
    }
    return true;
  };

  const resetForNext = (refNumber) =>
    setForm((prev) => ({
      ...DEFAULT_INTERNSHIP_OFFER,
      company_name: prev.company_name,
      phone: prev.phone,
      email: prev.email,
      office_address: prev.office_address,
      signatory_name: prev.signatory_name,
      signatory_designation: prev.signatory_designation,
      signature_image: prev.signature_image,
      seal_image: prev.seal_image,
      confidentiality_terms: prev.confidentiality_terms,
      letter_date: todayLong(),
      valid_until: addDaysLong(7),
      invoice_number: refNumber,
    }));

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    setSuccessMessage('');
    setErrorMessage('');
    try {
      const refNumber = await ensureUniqueRef(form.invoice_number);
      const payload = {
        ...form,
        doc_type: DOC_TYPE,
        invoice_number: refNumber,
        duration: computedDuration || (form.duration || '').trim(),
        designation: form.internship_role,
      };

      if (editingId) {
        await invoicesAPI.update(editingId, payload);
        flash(setSuccessMessage, `Offer letter ${refNumber} updated successfully.`);
      } else {
        await invoicesAPI.create(payload);
        flash(setSuccessMessage, `Offer letter saved to records as ${refNumber}.`);
      }

      setEditingId(null);
      resetForNext(await ensureUniqueRef(''));
      if (activeTab === 'history') await loadHistory();
    } catch (err) {
      flash(setErrorMessage, err.response?.data?.message || 'Failed to save internship offer letter');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (record) => {
    // Drop server-side metadata so it never leaks into the update payload
    const { _id, __v, createdAt, updatedAt, createdBy, ...recordData } = record;
    setForm({ ...DEFAULT_INTERNSHIP_OFFER, ...recordData });
    setEditingId(_id);
    setSelectedRecord(null);
    setActiveTab('create');
    setSuccessMessage('');
    setErrorMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNew = async () => {
    setEditingId(null);
    resetForNext(await ensureUniqueRef(''));
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this internship offer letter record?')) return;
    try {
      await invoicesAPI.delete(id);
      if (editingId === id) {
        setEditingId(null);
        resetForNext(await ensureUniqueRef(''));
      }
      await loadHistory();
    } catch {
      alert('Failed to delete internship offer letter record');
    }
  };

  const handleImageUpload = (key) => (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      flash(setErrorMessage, 'Please choose a PNG, JPG or WEBP image.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      flash(setErrorMessage, 'Image is too large. Please use an image under 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => set(key)(String(reader.result || ''));
    reader.onerror = () => flash(setErrorMessage, 'Could not read that image file.');
    reader.readAsDataURL(file);
  };

  const handleDownloadPDF = async (targetRef = printRef, label = form.student_name) => {
    if (targetRef === printRef && !validate()) return;
    if (!targetRef.current) return;
    setDownloadingPdf(true);
    try {
      const node = targetRef.current.querySelector('.letter-page');
      if (!node) return;

      const cleanName = (label || 'Student').replace(/[^a-zA-Z0-9]+/g, '_');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });

      // Each block is rendered as its own A4 sheet, so text keeps its printed size
      const host = document.createElement('div');
      host.style.cssText = 'position:fixed;top:0;left:0;z-index:-1;pointer-events:none;';
      const pageEls = buildPageElements(node);
      pageEls.forEach((el) => host.appendChild(el));
      document.body.appendChild(host);

      try {
        await waitForImages(host);
        for (let i = 0; i < pageEls.length; i++) {
          const canvas = await html2canvas(pageEls[i], {
            scale: 2,
            useCORS: true,
            logging: false,
            scrollY: 0,
            scrollX: 0,
            backgroundColor: '#ffffff',
          });
          if (i > 0) pdf.addPage('a4', 'portrait');
          // A partial last page keeps its content at the top of the sheet
          const drawH = 297 * (Number(pageEls[i].dataset.pageHeight || PAGE_H) / PAGE_H);
          pdf.addImage(canvas.toDataURL('image/jpeg', 0.98), 'JPEG', 0, 0, 210, Math.min(drawH, 297), undefined, 'FAST');
        }
        pdf.save(`AOTMS_Internship_Offer_${cleanName}.pdf`);
      } finally {
        host.remove();
      }
      flash(setSuccessMessage, 'Internship offer letter PDF downloaded successfully.');
    } catch (err) {
      console.error('PDF generation error:', err);
      flash(setErrorMessage, 'Failed to generate PDF document');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handlePrint = async (targetRef = printRef) => {
    if (targetRef === printRef && !validate()) return;
    const node = targetRef.current?.querySelector('.letter-page');
    if (!node) return;

    // Print the same page blocks the PDF uses, so both outputs match
    const pagesHtml = buildPageElements(node)
      .map(
        (el, idx) =>
          `<div style="position:relative;width:${PAGE_W}px;height:${el.dataset.pageHeight}px;overflow:hidden;${
            idx > 0 ? 'break-before:page;' : ''
          }">${el.innerHTML}</div>`
      )
      .join('');

    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    document.body.appendChild(frame);

    const frameDoc = frame.contentWindow.document;
    frameDoc.open();
    frameDoc.write(
      `<!doctype html><html><head><title>AOTMS Internship Offer Letter</title><style>
        @page { size: A4 portrait; margin: 0; }
        html, body { margin: 0; padding: 0; background: #ffffff; }
        .letter-page { box-shadow: none !important; margin: 0 !important; }
        img { display: block; }
      </style></head><body>${pagesHtml}</body></html>`
    );
    frameDoc.close();

    await waitForImages(frameDoc);

    setTimeout(() => {
      frame.contentWindow.focus();
      frame.contentWindow.print();
      setTimeout(() => frame.remove(), 1500);
    }, 120);
  };

  const applySample = async () =>
    setForm((prev) => ({
      ...SAMPLE_INTERNSHIP_OFFER,
      signature_image: prev.signature_image,
      seal_image: prev.seal_image,
      invoice_number: prev.invoice_number || 'AOTMS-OFFER-2026-001',
    }));

  const previewDuration = computedDuration || (form.duration || '').trim();

  return (
    <div
      className="max-w-6xl mx-auto w-full px-3 sm:px-6 py-4 sm:py-6 space-y-5 pb-16"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <span style={{ padding: 8, borderRadius: 10, background: '#eefdf5', color: '#047857', display: 'flex' }}>
              <GraduationCap size={24} />
            </span>
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Internship Offer Letter</h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Issue internship offer letters on the AOTMS Global letterhead and download A4 PDF documents.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex p-1 bg-slate-100 rounded-xl border border-slate-200">
            <button
              onClick={() => setActiveTab('create')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
                activeTab === 'create' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Form Builder
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
                activeTab === 'history' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Saved Records ({history.length})
            </button>
          </div>

          {activeTab === 'create' && (
            <button
              type="button"
              onClick={applySample}
              className="px-3 py-2 text-xs font-semibold bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 rounded-xl flex items-center gap-1.5 transition-all"
              title="Fill the sample internship offer details"
            >
              <Sparkles size={15} /> Sample
            </button>
          )}
        </div>
      </div>

      {/* Alerts */}
      {successMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl flex items-center gap-3 text-sm shadow-sm">
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl flex items-center gap-3 text-sm shadow-sm">
          <AlertCircle size={18} className="text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {activeTab === 'create' && (
        <div className="flex flex-col gap-8 max-w-5xl mx-auto w-full">
          {editingId && (
            <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl flex items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-2">
                <Pencil size={15} /> Editing saved offer letter{' '}
                <strong>{form.invoice_number || 'Draft'}</strong>
              </span>
              <button
                type="button"
                onClick={handleNew}
                className="px-3 py-1.5 text-xs font-semibold bg-white border border-amber-300 rounded-lg flex items-center gap-1.5"
              >
                <Plus size={13} /> New Offer Letter
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSave();
            }}
            className="space-y-5"
          >
            {/* A. Offer letter details */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider pb-3 border-b border-slate-100">
                Offer Letter Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <Field
                  label="Document Title"
                  value={form.letter_title}
                  onChange={set('letter_title')}
                  placeholder="INTERNSHIP OFFER LETTER"
                />
                <Field
                  label="Date of Issue"
                  value={form.letter_date}
                  onChange={set('letter_date')}
                  placeholder="e.g. 07 December 2026"
                  help="Pre-filled with today's date; edit if required."
                />
                <Field
                  label="Offer Reference Number"
                  value={form.invoice_number}
                  onChange={set('invoice_number')}
                  placeholder="AOTMS-OFFER-2026-001"
                  help="Generated automatically and kept unique across saved offers."
                />
                <Field
                  label="Offer Validity Date"
                  value={form.valid_until}
                  onChange={set('valid_until')}
                  placeholder="e.g. 14 December 2026"
                  help="Defaults to one week from today."
                />
              </div>
            </div>

            {/* B. Organisation */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider pb-3 border-b border-slate-100">
                Organisation Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Field label="Organisation Name" value={form.company_name} onChange={set('company_name')} />
                <Field label="Phone" value={form.phone} onChange={set('phone')} />
                <Field label="Email" value={form.email} onChange={set('email')} />
              </div>
              <Field
                label="Office Address"
                value={form.office_address}
                onChange={set('office_address')}
                placeholder="e.g. 2nd Floor, Tech Square, Kondapur, Hyderabad, Telangana 500084"
                help="Printed under the phone and email line. Leave blank to hide."
              />
            </div>

            {/* C. Student */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider pb-3 border-b border-slate-100">
                Student Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <Field
                  label="Student Full Name"
                  value={form.student_name}
                  onChange={set('student_name')}
                  placeholder="e.g. Ananya Reddy"
                  required
                />
                <Field
                  label="Email Address"
                  value={form.student_email}
                  onChange={set('student_email')}
                  placeholder="e.g. ananya.reddy@example.com"
                />
                <Field
                  label="Contact Number"
                  value={form.student_phone}
                  onChange={set('student_phone')}
                  placeholder="e.g. +91 90000-12345"
                />
                <Field
                  label="College / University"
                  value={form.college_name}
                  onChange={set('college_name')}
                  placeholder="e.g. Andhra Loyola Institute of Engineering and Technology"
                />
                <Field
                  label="Roll / Registration No."
                  value={form.roll_number}
                  onChange={set('roll_number')}
                  placeholder="e.g. 21A91A0501"
                />
              </div>
            </div>

            {/* D. Internship */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider pb-3 border-b border-slate-100">
                Internship Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <Field
                  label="Internship Designation"
                  value={form.internship_role}
                  onChange={set('internship_role')}
                  placeholder="e.g. AI Associate"
                  required
                />
                <Field label="Department" value={form.department} onChange={set('department')} placeholder="e.g. Product Engineering" />
                <Select
                  label="Internship Type"
                  value={form.internship_type}
                  onChange={set('internship_type')}
                  options={INTERNSHIP_TYPES}
                />
                <Select
                  label="Internship Mode"
                  value={form.internship_mode}
                  onChange={set('internship_mode')}
                  options={INTERNSHIP_MODES}
                />
                <Field
                  label="Start Date"
                  value={form.start_date}
                  onChange={set('start_date')}
                  placeholder="e.g. 05 January 2027"
                  required
                />
                <Field
                  label="End Date"
                  value={form.end_date}
                  onChange={set('end_date')}
                  placeholder="e.g. 04 April 2027"
                  required
                />
                <Field
                  label="Duration"
                  value={previewDuration || '—'}
                  onChange={() => {}}
                  readOnly
                  help="Calculated from the start and end dates."
                />
                <Field label="Work Location" value={form.work_location} onChange={set('work_location')} placeholder="e.g. Hyderabad office / Remote" />
                <Field
                  label="Reporting Manager"
                  value={form.reporting_manager}
                  onChange={set('reporting_manager')}
                  placeholder="e.g. Deenaz Shaik, HR Manager"
                />
              </div>
            </div>

            {/* E. Work and project */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider pb-3 border-b border-slate-100">
                Work and Project Details <span className="text-slate-400 normal-case tracking-normal">(optional)</span>
              </h2>
              <TextArea
                label="Responsibilities"
                value={form.responsibilities}
                onChange={set('responsibilities')}
                rows={3}
                placeholder="One responsibility per line."
                help="Each line is printed as a bullet point. Leave blank to hide the section."
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field
                  label="Project Title"
                  value={form.project_title}
                  onChange={set('project_title')}
                  placeholder="e.g. Lead Automation Suite"
                />
                <Field
                  label="Technologies Used"
                  value={form.technologies_used}
                  onChange={set('technologies_used')}
                  placeholder="e.g. React, Node.js, MongoDB"
                />
              </div>
              <TextArea
                label="Project Description"
                value={form.project_description}
                onChange={set('project_description')}
                rows={3}
                placeholder="Describe the project the student will work on."
                help="The project section is printed only when at least one of these fields is filled."
              />
            </div>

            {/* F. Terms */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider pb-3 border-b border-slate-100">
                Internship Terms
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <Select
                  label="Internship Compensation"
                  value={form.compensation_type}
                  onChange={set('compensation_type')}
                  options={COMPENSATION_TYPES}
                />
                <Field
                  label="Stipend Amount (optional)"
                  value={form.stipend_amount}
                  onChange={set('stipend_amount')}
                  placeholder="e.g. 15,000 per month"
                  help="Printed only when compensation is Paid."
                />
                <Field label="Working Days" value={form.working_days} onChange={set('working_days')} placeholder="e.g. Monday to Friday" />
                <Field label="Working Hours" value={form.working_hours} onChange={set('working_hours')} placeholder="e.g. 10:00 AM to 6:00 PM" />
              </div>
              <TextArea
                label="Confidentiality Terms"
                value={form.confidentiality_terms}
                onChange={set('confidentiality_terms')}
                rows={3}
                placeholder={DEFAULT_CONFIDENTIALITY}
                help="Clear the field to hide this paragraph."
              />
              <TextArea
                label="Additional Terms and Conditions"
                value={form.additional_terms}
                onChange={set('additional_terms')}
                rows={3}
                placeholder="One condition per line."
                help="Printed as bullet points. Leave blank to hide the terms section."
              />
            </div>

            {/* G. Authorisation */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider pb-3 border-b border-slate-100">
                Authorisation
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Signatory Name" value={form.signatory_name} onChange={set('signatory_name')} />
                <Field label="Designation" value={form.signatory_designation} onChange={set('signatory_designation')} />
                <ImageUpload
                  label="Signature Upload (optional)"
                  value={form.signature_image}
                  onChange={handleImageUpload('signature_image')}
                  onClear={() => set('signature_image')('')}
                  hint="PNG with transparent background works best. Defaults to the authorised signature."
                />
                <ImageUpload
                  label="Company Seal Upload (optional)"
                  value={form.seal_image}
                  onChange={handleImageUpload('seal_image')}
                  onClear={() => set('seal_image')('')}
                  hint="Defaults to the official AOTMS seal."
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <TextArea
                  label="Candidate Acceptance Statement"
                  value={form.acceptance_note}
                  onChange={set('acceptance_note')}
                  rows={2}
                  placeholder={DEFAULT_ACCEPTANCE}
                  help="Clear the field to fall back to the default statement."
                />
                <Field
                  label="Acceptance Date (optional)"
                  value={form.acceptance_date}
                  onChange={set('acceptance_date')}
                  placeholder="e.g. 10 December 2026"
                  help="Left as a blank line on the letter when empty."
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {saving ? <RefreshCw className="animate-spin" size={16} /> : <Save size={16} />}
                {editingId ? 'Update Offer Letter Record' : 'Save Offer Letter Record'}
              </button>
              <button
                type="button"
                onClick={() => handleDownloadPDF(printRef)}
                disabled={downloadingPdf}
                className="px-5 py-2.5 bg-gradient-to-r from-slate-900 to-slate-950 hover:from-slate-800 hover:to-slate-900 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {downloadingPdf ? <RefreshCw className="animate-spin" size={16} /> : <Download size={16} />}
                Download PDF
              </button>
              <button
                type="button"
                onClick={() => handlePrint(printRef)}
                className="px-5 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-bold text-sm rounded-xl shadow-sm transition-all flex items-center gap-2"
              >
                <Printer size={16} /> Print Offer Letter
              </button>
            </div>
          </form>

          {/* Live preview */}
          <div className="w-full flex flex-col items-center pt-4 border-t border-slate-200">
            <div className="w-full max-w-[850px] space-y-3">
              <div className="flex items-center justify-between bg-white px-4 py-2.5 rounded-xl border border-slate-200/80 shadow-sm">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Live Preview</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handlePrint(printRef)}
                    className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 text-slate-700 rounded-lg flex items-center gap-1.5"
                  >
                    <Printer size={13} /> Print
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadPDF(printRef)}
                    disabled={downloadingPdf}
                    className="px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Download size={13} /> Download PDF
                  </button>
                </div>
              </div>
              <div className="p-4 sm:p-6 bg-slate-100/70 border border-slate-200 rounded-2xl shadow-inner flex justify-center overflow-x-auto">
                <InternshipOfferLetterDocument ref={printRef} invoiceData={form} isPreview={true} />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Saved Offer Letters</h2>
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by student, designation..."
                className="pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 w-full sm:w-64"
              />
            </div>
          </div>

          {loadingHistory && <div className="text-center py-10 text-slate-400 text-sm">Loading records…</div>}

          {!loadingHistory && history.length === 0 && (
            <div className="text-center py-16 text-slate-400">
              <FileText size={48} className="mx-auto text-slate-300 mb-3" />
              <div className="text-base font-semibold text-slate-700">No Saved Offer Letters Found</div>
              <div className="text-xs text-slate-400 mt-1">Generate and save an offer letter from the Form Builder tab.</div>
            </div>
          )}

          {!loadingHistory && history.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold">Reference</th>
                    <th className="text-left px-4 py-3 font-semibold">Student</th>
                    <th className="text-left px-4 py-3 font-semibold">Designation</th>
                    <th className="text-left px-4 py-3 font-semibold">Date of Issue</th>
                    <th className="text-right px-4 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((rec) => (
                    <tr key={rec._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold text-slate-800">{rec.invoice_number || '—'}</td>
                      <td className="px-4 py-3 text-slate-700">{rec.student_name || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{rec.internship_role || rec.designation || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{rec.letter_date || '—'}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedRecord(rec)}
                            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                            title="Preview"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEdit(rec)}
                            className="p-2 rounded-lg text-emerald-600 hover:bg-emerald-50"
                            title="Edit"
                          >
                            <Pencil size={15} />
                          </button>
                          {canDelete(user) && (
                            <button
                              type="button"
                              onClick={() => handleDelete(rec._id)}
                              className="p-2 rounded-lg text-rose-500 hover:bg-rose-50"
                              title="Delete"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Record preview modal */}
      {selectedRecord && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <div className="font-bold text-slate-800 text-sm">
                Internship Offer Letter:{' '}
                <span className="text-emerald-700">{selectedRecord.invoice_number || 'Draft'}</span> —{' '}
                {selectedRecord.student_name}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleEdit(selectedRecord)}
                  className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 text-slate-700 rounded-lg flex items-center gap-1.5"
                >
                  <Pencil size={13} /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handlePrint(modalPrintRef)}
                  className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 text-slate-700 rounded-lg flex items-center gap-1.5"
                >
                  <Printer size={13} /> Print
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadPDF(modalPrintRef, selectedRecord.student_name)}
                  disabled={downloadingPdf}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Download size={13} /> PDF
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedRecord(null)}
                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-200"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <div className="p-4 sm:p-6 bg-slate-100 overflow-y-auto max-h-[calc(92vh-72px)] flex justify-center custom-scrollbar">
              <InternshipOfferLetterDocument ref={modalPrintRef} invoiceData={selectedRecord} isPreview={true} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
