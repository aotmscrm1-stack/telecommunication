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

const DOC_TYPE = 'internship';
const REF_PREFIX = 'AOTMS-INT';
const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024;

const DEFAULT_CONDUCT =
  'During the internship, the student actively participated in assigned tasks and demonstrated dedication, technical skills, problem-solving abilities, willingness to learn, and professional conduct.';

const DEFAULT_APPRECIATION =
  "We appreciate the student's efforts and contributions during the internship and wish them continued success in their future academic and professional endeavours.";

const INTERNSHIP_TYPES = [
  'Technical Internship',
  'Project-Based Internship',
  'Industrial Internship',
  'Training cum Internship',
];

const PRONOUN_OPTIONS = [
  { value: '', label: 'Prefer not to specify' },
  { value: 'he', label: 'He / Him' },
  { value: 'she', label: 'She / Her' },
  { value: 'they', label: 'They / Them' },
];

// Gender-neutral fallback keeps the certificate grammatical when no pronouns are chosen
const PRONOUN_SETS = {
  he: { subj: 'he', Subj: 'He', obj: 'him', poss: 'his' },
  she: { subj: 'she', Subj: 'She', obj: 'her', poss: 'her' },
  they: { subj: 'they', Subj: 'They', obj: 'them', poss: 'their' },
  neutral: { subj: 'the student', Subj: 'The student', obj: 'the student', poss: "the student's" },
};

const todayLong = () =>
  new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });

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

const fillPronouns = (text, p) =>
  String(text || '')
    .replace(/\{he_she\}/gi, p.subj)
    .replace(/\{his_her\}/gi, p.poss)
    .replace(/\{him_her\}/gi, p.obj);

const DEFAULT_INTERNSHIP_LETTER = {
  doc_type: DOC_TYPE,
  letter_title: 'INTERNSHIP COMPLETION CERTIFICATE',
  invoice_number: '',
  letter_date: todayLong(),
  addressee: 'TO WHOM IT MAY CONCERN',
  // Organisation
  company_name: 'AOTMS Global Pvt Ltd',
  phone: '+91 80199-42233',
  email: 'hr@aotms.com',
  // Student
  student_name: '',
  pronouns: '',
  roll_number: '',
  college_name: '',
  // Internship
  internship_role: '',
  internship_type: 'Technical Internship',
  start_date: '',
  end_date: '',
  duration: '',
  // Project (optional)
  project_title: '',
  technologies_used: '',
  project_description: '',
  // Certificate content
  conduct_note: DEFAULT_CONDUCT,
  appreciation_note: DEFAULT_APPRECIATION,
  // Authorisation
  signatory_name: 'Deenaz Shaik',
  signatory_designation: 'HR Manager',
  signature_image: '',
  seal_image: '',
  notes: '',
};

const SAMPLE_INTERNSHIP_LETTER = {
  ...DEFAULT_INTERNSHIP_LETTER,
  letter_date: '07 December 2026',
  student_name: 'Ananya Reddy',
  pronouns: 'she',
  roll_number: '21A91A0501',
  college_name: 'Andhra Loyola Institute of Engineering and Technology',
  internship_role: 'AI Associate',
  internship_type: 'Project-Based Internship',
  start_date: '01 September 2026',
  end_date: '30 November 2026',
  project_title: 'Lead Automation Suite',
  technologies_used: 'React, Node.js, MongoDB, WhatsApp Cloud API',
  project_description:
    'Designed and delivered lead qualification workflows and WhatsApp automation used by the sales team, including message templating, follow-up scheduling and reporting dashboards.',
  notes: 'Sample internship completion certificate generated for the student.',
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

// ── Internship Certificate Document (single A4 page) ─────────────────────────
export const InternshipLetterDocument = forwardRef(({ invoiceData = {}, isPreview = false }, ref) => {
  const d = invoiceData || {};
  const company = (d.company_name || 'AOTMS Global Pvt Ltd').trim();
  const studentName = (d.student_name || d.client_name || '').trim() || 'Student Name';
  const college = (d.college_name || '').trim();
  const rollNumber = (d.roll_number || '').trim();
  const designation = (d.internship_role || d.designation || '').trim() || 'Intern';
  const internshipType = (d.internship_type || '').trim();
  const startDate = (d.start_date || '').trim() || '—';
  const endDate = (d.end_date || '').trim() || '—';
  // Always prefer the duration derived from the dates so the preview, PDF and print agree
  const duration = computeDuration(d.start_date, d.end_date) || (d.duration || '').trim();

  const p = PRONOUN_SETS[d.pronouns] || PRONOUN_SETS.neutral;
  const conductNote = fillPronouns((d.conduct_note || '').trim() || DEFAULT_CONDUCT, p);
  const appreciationNote = fillPronouns(
    (d.appreciation_note || d.closing_note || '').trim() || DEFAULT_APPRECIATION,
    p
  );

  const projectTitle = (d.project_title || '').trim();
  const technologiesUsed = (d.technologies_used || '').trim();
  const projectDescription = (d.project_description || '').trim();
  const hasProject = Boolean(projectTitle || technologiesUsed || projectDescription);

  const sealSrc = (d.seal_image || '').trim() || aotmsStampImg;
  const signatureSrc = (d.signature_image || '').trim() || deenazSignatureImg;

  const pageStyle = {
    backgroundColor: '#ffffff',
    color: '#111827',
    fontFamily: "'Inter', Arial, sans-serif",
    fontSize: '15px',
    lineHeight: 1.6,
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

  const projectRows = [
    { label: 'Project Title', value: projectTitle },
    { label: 'Technologies Used', value: technologiesUsed },
    { label: 'Work Contribution', value: projectDescription },
  ].filter((row) => row.value);

  return (
    <div ref={ref} style={{ width: '100%', maxWidth: '810px', margin: '0 auto', boxSizing: 'border-box' }}>
      <div className="letter-page" style={pageStyle}>
        {/* Letterhead */}
        <div style={headerStyle}>
          <div style={{ display: 'flex', justifyContent: 'center', padding: '0 62px' }}>
            <img
              src={logoImg}
              alt={`${company} letterhead`}
              style={{ width: '100%', maxWidth: 470, height: 'auto', objectFit: 'contain', display: 'block' }}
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
              fontSize: 13.5,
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
          <div style={{ borderTop: '1px solid #94a3b8', marginTop: 10 }} />
        </div>

        {/* Body */}
        <div style={{ ...bodyStyle, display: 'flex', flexDirection: 'column', flex: '1 1 auto' }}>
          {/* Title */}
          <div style={{ textAlign: 'center', marginTop: 30 }}>
            <span
              style={{
                fontSize: '24px',
                fontWeight: 600,
                letterSpacing: '1.2px',
                textDecoration: 'underline',
                textUnderlineOffset: '6px',
                color: '#0f172a',
              }}
            >
              {d.letter_title || 'INTERNSHIP COMPLETION CERTIFICATE'}
            </span>
          </div>

          {/* Reference (left) and issue date (right) */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              gap: 16,
              marginTop: 20,
              paddingBottom: 6,
              borderBottom: '1px solid #cbd5e1',
              fontSize: 13.5,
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

          {/* Addressee */}
          <div
            style={{
              fontSize: 14,
              fontWeight: 700,
              letterSpacing: '0.8px',
              marginTop: 20,
              color: '#0f172a',
            }}
          >
            {d.addressee || 'TO WHOM IT MAY CONCERN'}
          </div>

          {/* Body copy */}
          <div style={{ textAlign: 'left', marginTop: 12, color: '#111827' }}>
            <p style={{ margin: '0 0 10px 0' }}>
              This is to certify that <span style={{ fontWeight: 700 }}>{studentName}</span>
              {college ? ', a student of ' : ''}
              {college ? <span style={{ fontWeight: 700 }}>{college}</span> : null}
              {rollNumber ? ', bearing Roll / Registration No. ' : ''}
              {rollNumber ? <span style={{ fontWeight: 700 }}>{rollNumber}</span> : null}
              {', has successfully completed '}
              {internshipType ? `${articleFor(internshipType)} ${internshipType}` : 'an internship'}
              {' at '}
              <span style={{ fontWeight: 700 }}>{company}</span>
              {' as '}
              {articleFor(designation)}{' '}
              <span style={{ fontWeight: 700 }}>{designation}</span>
              {' from '}
              <span style={{ fontWeight: 700 }}>{`${startDate} to ${endDate}`}</span>
              {duration ? ', for a duration of ' : ''}
              {duration ? <span style={{ fontWeight: 700 }}>{duration}</span> : null}.
            </p>

            <p style={{ margin: '0 0 10px 0', whiteSpace: 'pre-line' }}>{conductNote}</p>

            {/* Project details — rendered only when at least one field is filled */}
            {hasProject && (
              <div
                style={{
                  border: '1px solid #d7dee7',
                  borderRadius: '6px',
                  backgroundColor: '#f8fafc',
                  padding: '8px 12px',
                  margin: '2px 0 12px 0',
                }}
              >
                <div
                  style={{
                    fontSize: '10.5px',
                    fontWeight: 700,
                    letterSpacing: '1.1px',
                    textTransform: 'uppercase',
                    color: '#475569',
                    marginBottom: 6,
                  }}
                >
                  Project Details
                </div>
                {projectRows.map((row, idx) => (
                  <div
                    key={row.label}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '124px 1fr',
                      columnGap: 10,
                      paddingTop: idx === 0 ? 0 : 3,
                      alignItems: 'baseline',
                    }}
                  >
                    <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#475569' }}>{row.label}</span>
                    <span style={{ fontSize: '13.5px', color: '#111827', wordBreak: 'break-word' }}>
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <p style={{ margin: 0, whiteSpace: 'pre-line' }}>{appreciationNote}</p>
          </div>

          {/* Sign-off — same stamp + signature overlay used on the offer letter */}
          <div style={{ marginTop: 26 }}>
            <div style={{ fontSize: 14.5, fontWeight: 700, color: '#0f172a' }}>{`For ${company}`}</div>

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
        </div>
      </div>
    </div>
  );
});

// ── Internship Certificate Generator ────────────────────────────────────────
export default function InternshipLetter() {
  const { user } = useAuth();
  const [form, setForm] = useState(DEFAULT_INTERNSHIP_LETTER);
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
      console.error('Failed to load internship certificates:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'history') loadHistory();
  }, [activeTab, search]);

  // Reserve a unique reference. Existing references are never reused, so deleted
  // records cannot cause a duplicate number.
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
      ...DEFAULT_INTERNSHIP_LETTER,
      company_name: prev.company_name,
      phone: prev.phone,
      email: prev.email,
      signatory_name: prev.signatory_name,
      signatory_designation: prev.signatory_designation,
      signature_image: prev.signature_image,
      seal_image: prev.seal_image,
      letter_date: todayLong(),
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
        student_name: form.student_name,
        designation: form.internship_role,
      };

      if (editingId) {
        await invoicesAPI.update(editingId, payload);
        flash(setSuccessMessage, `Certificate ${refNumber} updated successfully.`);
      } else {
        await invoicesAPI.create(payload);
        flash(setSuccessMessage, `Certificate saved to records as ${refNumber}.`);
      }

      setEditingId(null);
      resetForNext(await ensureUniqueRef(''));
      if (activeTab === 'history') await loadHistory();
    } catch (err) {
      flash(setErrorMessage, err.response?.data?.message || 'Failed to save internship certificate');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (record) => {
    // Drop server-side metadata so it never leaks into the update payload
    const { _id, __v, createdAt, updatedAt, createdBy, ...recordData } = record;
    setForm({ ...DEFAULT_INTERNSHIP_LETTER, ...recordData });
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
    if (!window.confirm('Are you sure you want to delete this internship certificate record?')) return;
    try {
      await invoicesAPI.delete(id);
      if (editingId === id) {
        setEditingId(null);
        resetForNext(await ensureUniqueRef(''));
      }
      await loadHistory();
    } catch {
      alert('Failed to delete internship certificate record');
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
      const pages = targetRef.current.querySelectorAll('.letter-page');
      if (!pages || pages.length === 0) return;

      const cleanName = (label || 'Student').replace(/[^a-zA-Z0-9]+/g, '_');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });

      const originalShadows = [];
      const originalMargins = [];
      pages.forEach((page, idx) => {
        originalShadows[idx] = page.style.boxShadow;
        originalMargins[idx] = page.style.marginBottom;
        page.style.boxShadow = 'none';
        page.style.marginBottom = '0px';
      });

      try {
        for (let i = 0; i < pages.length; i++) {
          const canvas = await html2canvas(pages[i], {
            scale: 2,
            useCORS: true,
            logging: false,
            scrollY: 0,
            scrollX: 0,
            backgroundColor: '#ffffff',
          });
          const imgData = canvas.toDataURL('image/jpeg', 0.98);
          if (i > 0) pdf.addPage('a4', 'portrait');

          // Fit inside A4 without distorting the certificate
          const A4_W = 210;
          const A4_H = 297;
          const ratio = canvas.width / canvas.height;
          let drawW = A4_W;
          let drawH = A4_W / ratio;
          if (drawH > A4_H) {
            drawH = A4_H;
            drawW = A4_H * ratio;
          }
          pdf.addImage(imgData, 'JPEG', (A4_W - drawW) / 2, (A4_H - drawH) / 2, drawW, drawH, undefined, 'FAST');
        }
        pdf.save(`AOTMS_Internship_Certificate_${cleanName}.pdf`);
      } finally {
        pages.forEach((page, idx) => {
          page.style.boxShadow = originalShadows[idx];
          page.style.marginBottom = originalMargins[idx];
        });
      }
      flash(setSuccessMessage, 'Internship certificate PDF downloaded successfully.');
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

    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    document.body.appendChild(frame);

    // Scale down only if the content grew past one A4 page, so printing never spills onto a second sheet
    const A4_WIDTH = 794;
    const A4_HEIGHT = 1123;
    const pageWidth = node.offsetWidth || A4_WIDTH;
    const pageHeight = node.offsetHeight || A4_HEIGHT;
    const scale = Math.min(1, A4_WIDTH / pageWidth, A4_HEIGHT / pageHeight);
    const offsetX = Math.max(0, (A4_WIDTH - pageWidth * scale) / 2);

    const frameDoc = frame.contentWindow.document;
    frameDoc.open();
    frameDoc.write(
      `<!doctype html><html><head><title>AOTMS Internship Certificate</title><style>
        @page { size: A4 portrait; margin: 0; }
        html, body { margin: 0; padding: 0; background: #ffffff; }
        .letter-page { box-shadow: none !important; margin: 0 !important; }
        img { display: block; }
      </style></head><body><div style="width:${pageWidth}px;transform:scale(${scale});transform-origin:top left;margin-left:${offsetX}px">${node.outerHTML}</div></body></html>`
    );
    frameDoc.close();

    const images = Array.from(frameDoc.images || []);
    await Promise.all(
      images.map(
        (img) =>
          new Promise((resolve) => {
            if (img.complete) return resolve();
            img.onload = resolve;
            img.onerror = resolve;
            return undefined;
          })
      )
    );

    setTimeout(() => {
      frame.contentWindow.focus();
      frame.contentWindow.print();
      setTimeout(() => frame.remove(), 1500);
    }, 120);
  };

  const applySample = async () =>
    setForm((prev) => ({
      ...SAMPLE_INTERNSHIP_LETTER,
      signature_image: prev.signature_image,
      seal_image: prev.seal_image,
      invoice_number: prev.invoice_number || 'AOTMS-INT-2026-001',
    }));

  const previewDuration = computedDuration || (form.duration || '').trim();

  return (
    <div
      className="max-w-6xl mx-auto w-full px-3 sm:px-6 py-4 sm:py-6 space-y-5 pb-16"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      {/* Header */}
      <div className="crm-hero flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <span style={{ padding: 8, borderRadius: 10, background: '#eefdf5', color: '#047857', display: 'flex' }}>
              <GraduationCap size={24} />
            </span>
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Internship Completion Letter</h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Issue internship completion letters on the AOTMS Global letterhead and download A4 PDF documents.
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
              title="Fill the sample internship certificate details"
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
                <Pencil size={15} /> Editing saved certificate{' '}
                <strong>{form.invoice_number || 'Draft'}</strong>
              </span>
              <button
                type="button"
                onClick={handleNew}
                className="px-3 py-1.5 text-xs font-semibold bg-white border border-amber-300 rounded-lg flex items-center gap-1.5"
              >
                <Plus size={13} /> New Certificate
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
            {/* Certificate details */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider pb-3 border-b border-slate-100">
                Certificate Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field
                  label="Document Title"
                  value={form.letter_title}
                  onChange={set('letter_title')}
                  placeholder="INTERNSHIP COMPLETION CERTIFICATE"
                />
                <Field
                  label="Date of Issue"
                  value={form.letter_date}
                  onChange={set('letter_date')}
                  placeholder="e.g. 07 December 2026"
                  help="Pre-filled with today's date; edit if required."
                />
                <Field
                  label="Certificate Ref. No."
                  value={form.invoice_number}
                  onChange={set('invoice_number')}
                  placeholder="AOTMS-INT-2026-001"
                  help="Generated automatically and kept unique across saved certificates."
                />
                <Field
                  label="Addressee"
                  value={form.addressee}
                  onChange={set('addressee')}
                  placeholder="TO WHOM IT MAY CONCERN"
                />
              </div>
            </div>

            {/* Organisation */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider pb-3 border-b border-slate-100">
                Organisation Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Field label="Organisation Name" value={form.company_name} onChange={set('company_name')} />
                <Field label="Contact Phone" value={form.phone} onChange={set('phone')} />
                <Field label="Contact Email" value={form.email} onChange={set('email')} />
              </div>
            </div>

            {/* Student */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider pb-3 border-b border-slate-100">
                Student Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <Field
                  label="Student Full Name"
                  value={form.student_name}
                  onChange={set('student_name')}
                  placeholder="e.g. Ananya Reddy"
                  required
                />
                <Select
                  label="Pronouns (optional)"
                  value={form.pronouns}
                  onChange={set('pronouns')}
                  options={PRONOUN_OPTIONS}
                  help="Used only where a paragraph contains a pronoun token."
                />
                <Field
                  label="Roll / Registration No. (optional)"
                  value={form.roll_number}
                  onChange={set('roll_number')}
                  placeholder="e.g. 21A91A0501"
                />
                <Field
                  label="College / University (optional)"
                  value={form.college_name}
                  onChange={set('college_name')}
                  placeholder="e.g. Andhra Loyola Institute of Engineering and Technology"
                />
              </div>
            </div>

            {/* Internship */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider pb-3 border-b border-slate-100">
                Internship Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <Field
                  label="Internship Designation"
                  value={form.internship_role}
                  onChange={set('internship_role')}
                  placeholder="e.g. AI Associate"
                  required
                />
                <Select
                  label="Internship Type"
                  value={form.internship_type}
                  onChange={set('internship_type')}
                  options={INTERNSHIP_TYPES}
                />
                <Field
                  label="Start Date"
                  value={form.start_date}
                  onChange={set('start_date')}
                  placeholder="e.g. 01 September 2026"
                  required
                />
                <Field
                  label="End Date"
                  value={form.end_date}
                  onChange={set('end_date')}
                  placeholder="e.g. 30 November 2026"
                  required
                />
                <Field
                  label="Duration"
                  value={previewDuration || '—'}
                  onChange={() => {}}
                  readOnly
                  help="Calculated from the start and end dates."
                />
              </div>
            </div>

            {/* Project */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider pb-3 border-b border-slate-100">
                Project Details <span className="text-slate-400 normal-case tracking-normal">(optional)</span>
              </h2>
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
                label="Project Description / Work Contribution"
                value={form.project_description}
                onChange={set('project_description')}
                rows={3}
                placeholder="Describe what the student built or contributed to."
              />
              <p className="text-[11px] text-slate-400">
                The project section is printed only when at least one of these fields is filled.
              </p>
            </div>

            {/* Certificate content */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider pb-3 border-b border-slate-100">
                Certificate Content
              </h2>
              <TextArea
                label="Conduct Paragraph"
                value={form.conduct_note}
                onChange={set('conduct_note')}
                rows={3}
                placeholder={DEFAULT_CONDUCT}
                help="Clear the field to fall back to the default professional wording."
              />
              <TextArea
                label="Appreciation Paragraph"
                value={form.appreciation_note}
                onChange={set('appreciation_note')}
                rows={2}
                placeholder={DEFAULT_APPRECIATION}
                help="Clear the field to fall back to the default professional wording."
              />
              <p className="text-[11px] text-slate-400">
                Use <code className="bg-slate-100 px-1 rounded">{'{he_she}'}</code>,{' '}
                <code className="bg-slate-100 px-1 rounded">{'{his_her}'}</code> or{' '}
                <code className="bg-slate-100 px-1 rounded">{'{him_her}'}</code> to insert the selected pronouns.
                When no pronouns are selected, neutral wording such as “the student” is used.
              </p>
            </div>

            {/* Authorisation */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider pb-3 border-b border-slate-100">
                Authorisation Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Signatory Name" value={form.signatory_name} onChange={set('signatory_name')} />
                <Field
                  label="Signatory Designation"
                  value={form.signatory_designation}
                  onChange={set('signatory_designation')}
                />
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
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {saving ? <RefreshCw className="animate-spin" size={16} /> : <Save size={16} />}
                {editingId ? 'Update Certificate Record' : 'Save Certificate Record'}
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
                <Printer size={16} /> Print Certificate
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
                <InternshipLetterDocument ref={printRef} invoiceData={form} isPreview={true} />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Saved Certificates</h2>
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
              <div className="text-base font-semibold text-slate-700">No Saved Certificates Found</div>
              <div className="text-xs text-slate-400 mt-1">Generate and save a certificate from the Form Builder tab.</div>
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
                      <td className="px-4 py-3 text-slate-700">{rec.student_name || rec.client_name || '—'}</td>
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
                Internship Certificate:{' '}
                <span className="text-emerald-700">{selectedRecord.invoice_number || 'Draft'}</span> —{' '}
                {selectedRecord.student_name || selectedRecord.client_name}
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
                  onClick={() =>
                    handleDownloadPDF(modalPrintRef, selectedRecord.student_name || selectedRecord.client_name)
                  }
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
              <InternshipLetterDocument ref={modalPrintRef} invoiceData={selectedRecord} isPreview={true} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
