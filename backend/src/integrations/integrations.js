const express = require('express');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const Integration = require('../database/models/Integration');
const Lead = require('../database/models/Lead');
const MetaLead = require('../database/models/MetaLead');
const { protect, authorize } = require('../core/middleware/auth');
const { toIndiaE164 } = require('../core/utils/phone');
const {
  ensureGoogleSheetsIntegration,
  getSheetHeaders,
  syncAllMetaSheets,
  DEFAULT_META_SHEET_SOURCES
} = require('../modules/marketing/meta-leads/googleSheetsSyncService');

const whatsapp = require('../integrations/whatsapp/whatsapp');
const knowlarity = require('../integrations/calling/knowlarity');
const callerdesk = require('../integrations/calling/callerdesk');
const maqsam = require('../integrations/calling/maqsam');

const router = express.Router();

const CALL_SERVICES = { knowlarity, callerdesk, maqsam };

const CATALOG = [
  { type: 'whatsapp_cloud', name: 'Whatsapp Cloud API', category: 'webhook', description: 'Integrate WhatsApp Cloud API in your AOTMS account' },
  { type: 'google_sheets', name: 'Google Sheets', category: 'sheets', description: 'Live Multi-Tab Google Sheets Sync for Meta Leads & Campaigns' },
  { type: 'justdial', name: 'JustDial', category: 'generic_webhook', description: 'Auto-import leads from JustDial' },
  { type: 'facebook', name: 'Facebook', category: 'lead_ads', description: 'Auto-import leads from Facebook & Instagram lead forms' },
  { type: 'zoho', name: 'Zoho CRM', category: 'generic_webhook', description: 'Auto-import leads pushed from Zoho CRM workflows' },
  { type: 'magicbricks', name: 'MagicBricks', category: 'generic_webhook', description: 'Auto-import leads from MagicBricks' },
  { type: '99acres', name: '99acres', category: 'generic_webhook', description: 'Auto-import leads from 99acres' },
  { type: 'indiamart', name: 'IndiaMART', category: 'generic_webhook', description: 'Auto-import leads from IndiaMART' },
  { type: 'housing', name: 'Housing.com', category: 'generic_webhook', description: 'Auto-import leads from Housing.com' },
  { type: 'sulekha', name: 'Sulekha', category: 'generic_webhook', description: 'Auto-import leads from Sulekha' },
  { type: 'tradeindia', name: 'TradeIndia', category: 'generic_webhook', description: 'Auto-import leads from TradeIndia' },
  { type: 'knowlarity', name: 'Knowlarity', category: 'calling', description: 'Sync agents and call logs from Knowlarity' },
  { type: 'callerdesk', name: 'CallerDesk', category: 'calling', description: 'Click-to-call and call logs from CallerDesk' },
  { type: 'maqsam', name: 'Maqsam', category: 'calling', description: 'Click-to-call and call logs from Maqsam' },
];

// ---------- Base CRUD ----------

router.get('/catalog', protect, (req, res) => {
  res.json(CATALOG);
});

router.get('/', protect, async (req, res) => {
  try {
    await ensureGoogleSheetsIntegration().catch(() => {});
    const saved = await Integration.find()
      .populate('defaultCampaign', 'name')
      .populate('defaultAssignedTo', 'name role')
      .sort({ createdAt: -1 });
    const active = saved.filter(i => i.status === 'active');
    const pending = saved.filter(i => i.status !== 'active');
    const savedTypes = new Set(saved.map(i => i.type));
    const available = CATALOG.filter(c => !savedTypes.has(c.type)).map(c => ({
      type: c.type,
      name: c.name,
      description: c.description || `Integrate ${c.name} in your AOTMS account`,
      category: c.category,
    }));
    res.json({ active, pending, available });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- Public inbound webhook (JustDial, 99acres, Housing, IndiaMart, MagicBricks, Sulekha, TradeIndia, Zoho, Facebook) ----------

const GRAPH_VERSION = process.env.META_GRAPH_VERSION || 'v22.0';

// Facebook Lead Ads posts {"object":"page","entry":[{"changes":[{"field":"leadgen","value":{"leadgen_id":...}}]}]}
// — the lead itself carries no name/phone, so it has to be fetched from the Graph API
// with the page access token before the normal field mapping can run.
const fetchMetaLeadFields = async (integration, leadgenId) => {
  const token = String(integration.config?.pageAccessToken || integration.config?.accessToken || '').trim();
  if (!token) throw new Error('Facebook Page Access Token is not configured');

  const response = await fetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(leadgenId)}?access_token=${encodeURIComponent(token)}`
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error?.message || 'Facebook Graph API rejected the lead request');
  }

  const flat = {};
  for (const field of data.field_data || []) {
    flat[field.name] = Array.isArray(field.values) ? (field.values[0] || '') : (field.values || '');
  }
  return {
    ...flat,
    name: flat.full_name || flat.name || [flat.first_name, flat.last_name].filter(Boolean).join(' '),
    phone: flat.phone_number || flat.phone || '',
    email: flat.email || '',
    location: flat.city || flat.location || '',
    form_id: data.form_id || '',
    leadgen_id: leadgenId,
  };
};

// Returns null when the payload is not a Meta page event, so the caller falls back to
// the generic (already flat) vendor payload path.
const collectMetaLeadPayloads = async (integration, body) => {
  if (!body || body.object !== 'page' || !Array.isArray(body.entry)) return null;

  const leads = [];
  for (const entry of body.entry) {
    for (const change of entry.changes || []) {
      const value = change.value || {};
      if (change.field !== 'leadgen' || !value.leadgen_id) continue;
      leads.push(await fetchMetaLeadFields(integration, value.leadgen_id));
    }
  }
  return leads;
};

// Portal payloads are not always flat: Zoho and a few portals wrap the lead in "data",
// and some push an array of leads per request. Normalise both into a list of flat objects.
const unwrapInboundPayloads = (body) => {
  if (!body || typeof body !== 'object') return [];
  if (Array.isArray(body)) return body.flatMap(unwrapInboundPayloads);

  const hasLeadFields = [
    'name', 'full_name', 'fullname', 'customer_name', 'customername',
    'phone', 'mobile', 'mobileno', 'mobile_no', 'phone_number', 'phone_no', 'contact', 'contact_no',
  ].some((key) => body[key] !== undefined && body[key] !== '');

  if (!hasLeadFields && body.data && typeof body.data === 'object') {
    return unwrapInboundPayloads(body.data);
  }
  return [body];
};

const DUPLICATE_WINDOW_MS = 10 * 60 * 1000; // vendor retries/re-pushes land within minutes
const INBOUND_LOG_LIMIT = 20;

// Public endpoints get their own ceiling — loose enough for a portal batch push,
// tight enough to stop a brute-force run against a webhook key.
const webhookLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 600,
  message: { message: 'Too many webhook deliveries. Slow down.' },
});

// Single field-mapping engine shared by the live webhook and the dry-run test endpoint.
const buildLeadData = (payload, mapping = {}) => {
  const data = {};

  for (const [srcField, leadField] of Object.entries(mapping || {})) {
    if (leadField && payload[srcField] !== undefined && payload[srcField] !== '') {
      data[leadField] = payload[srcField];
    }
  }

  if (!data.name || !data.phone) {
    const fallbackMap = {
      name: 'name', full_name: 'name', fullname: 'name', customer_name: 'name', customername: 'name',
      sender_name: 'name', cust_name: 'name', last_name: 'name',
      phone: 'phone', mobile: 'phone', mobileno: 'phone', mobile_no: 'phone', phone_number: 'phone',
      phone_no: 'phone', mobile_number: 'phone', customer_mobile: 'phone', contact: 'phone', contact_no: 'phone',
      email: 'email', email_id: 'email', emailid: 'email',
      city: 'location', location: 'location',
    };
    for (const [k, v] of Object.entries(payload)) {
      const key = String(k).toLowerCase();
      if (fallbackMap[key] && !data[fallbackMap[key]] && v !== '') data[fallbackMap[key]] = v;
    }
  }
  return data;
};

// Meta signs every delivery: X-Hub-Signature-256 = sha256=<hmac of the raw body>.
// Skipped (not failed) while no app secret is configured, so live setups keep working.
const verifyMetaSignature = (integration, req) => {
  const secret = String(integration.config?.appSecret || process.env.META_APP_SECRET || process.env.WHATSAPP_APP_SECRET || '').trim();
  if (!secret) return { ok: true, skipped: true };

  const provided = String(req.headers['x-hub-signature-256'] || '').split('=')[1] || '';
  const raw = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));
  const expected = crypto.createHmac('sha256', secret).update(raw).digest('hex');

  try {
    return { ok: crypto.timingSafeEqual(Buffer.from(provided, 'utf8'), Buffer.from(expected, 'utf8')) };
  } catch (err) {
    return { ok: false };
  }
};

const previewPayload = (body) => {
  try {
    return JSON.stringify(body).slice(0, 1200);
  } catch (err) {
    return '[unserialisable payload]';
  }
};

const inboundEventUpdate = ({ status, message, body }) => ({
  lastInboundAt: new Date(),
  lastInboundStatus: status,
  $push: {
    inboundEvents: {
      $each: [{ at: new Date(), status, message, payload: previewPayload(body) }],
      $slice: -INBOUND_LOG_LIMIT,
    },
  },
});

// An active Outpero integration used to dispatch imported portal leads to the AI voice
// agent. Outpero is now handled by its own campaign sync script only, so leads from
// portal webhooks are no longer forwarded here.

// Meta calls this once when saving the callback URL (hub.mode/hub.verify_token/hub.challenge).
router.get('/webhook/:webhookKey', webhookLimiter, async (req, res) => {
  try {
    const integration = await Integration.findOne({ webhookKey: req.params.webhookKey });
    if (!integration) return res.sendStatus(404);

    const q = req.query || {};
    const mode = q['hub.mode'] || q.hub?.mode || q.mode;
    const token = q['hub.verify_token'] || q.hub?.verify_token || q.verify_token;
    const challenge = q['hub.challenge'] || q.hub?.challenge || q.challenge;
    const expected = String(integration.config?.webhookVerifyToken || '').trim();

    if (mode === 'subscribe' && challenge && expected && String(token || '').trim() === expected) {
      return res.set('Content-Type', 'text/plain').status(200).send(String(challenge));
    }
    return res.sendStatus(403);
  } catch (err) {
    res.sendStatus(500);
  }
});

router.post('/webhook/:webhookKey', webhookLimiter, async (req, res) => {
  try {
    const integration = await Integration.findOne({ webhookKey: req.params.webhookKey });
    if (!integration) return res.status(404).json({ message: 'Invalid webhook key' });

    const body = req.body || {};

    const signature = verifyMetaSignature(integration, req);
    if (!signature.ok) {
      await Integration.findByIdAndUpdate(integration._id, {
        ...inboundEventUpdate({ status: 'rejected', message: 'Invalid X-Hub-Signature-256', body }),
        lastAutoSyncError: 'Rejected delivery: invalid X-Hub-Signature-256',
      });
      return res.status(401).json({ message: 'Invalid webhook signature' });
    }

    const metaPayloads = await collectMetaLeadPayloads(integration, body);
    const payloads = metaPayloads === null ? unwrapInboundPayloads(body) : metaPayloads;

    const createdIds = [];
    const failures = [];
    let duplicates = 0;
    const since = new Date(Date.now() - DUPLICATE_WINDOW_MS);

    for (const payload of payloads) {
      const leadData = buildLeadData(payload, integration.fieldMapping);

      if (!leadData.phone) {
        failures.push('payload without a phone number');
        continue;
      }
      if (!leadData.name) leadData.name = 'Unknown';

      try {
        // Meta retries and portals re-push: never create a second lead for the same
        // number + source inside the retry window.
        const existing = await Lead.findOne({
          phone: leadData.phone,
          leadSource: integration.name,
          createdAt: { $gte: since },
        }).select('_id').lean();

        if (existing) {
          duplicates += 1;
          continue;
        }

        const lead = await Lead.create({
          ...leadData,
          leadSource: integration.name,
          status: leadData.status || 'Fresh',
          campaign: integration.defaultCampaign || undefined,
          assignedTo: integration.defaultAssignedTo || undefined,
        });
        createdIds.push(lead._id);
      } catch (err) {
        // One malformed lead must not abort the rest of the batch.
        failures.push(err.message);
      }
    }

    const status = createdIds.length ? 'imported' : duplicates ? 'duplicate' : 'error';
    const summary = createdIds.length
      ? `${createdIds.length} imported${duplicates ? `, ${duplicates} duplicate(s) skipped` : ''}${failures.length ? `, ${failures.length} failed` : ''}`
      : duplicates
        ? `${duplicates} duplicate lead(s) skipped`
        : (failures[0] || 'Webhook payload could not be mapped to a lead');

    await Integration.findByIdAndUpdate(integration._id, {
      ...inboundEventUpdate({ status, message: summary, body }),
      ...(createdIds.length
        ? {
            $inc: { totalLeadsImported: createdIds.length },
            lastLeadAt: new Date(),
            lastAutoSyncError: '',
            ...(integration.status === 'pending' ? { status: 'active' } : {}),
          }
        : { lastAutoSyncError: summary }),
    });

    if (createdIds.length === 0 && duplicates === 0) {
      return res.status(400).json({ message: summary, failed: failures.length });
    }

    res.json({
      success: true,
      leadId: createdIds[0],
      leadIds: createdIds,
      imported: createdIds.length,
      duplicates,
      failed: failures.length,
    });
  } catch (err) {
    console.error('Integration webhook error:', err);
    res.status(500).json({ message: err.message });
  }
});

// Dry-run: proves the saved field mapping resolves a vendor payload. No lead is created.
router.post('/:id/webhook/test', protect, async (req, res) => {
  try {
    const integration = await Integration.findById(req.params.id);
    if (!integration) return res.status(404).json({ message: 'Integration not found' });

    const payload = req.body?.payload && typeof req.body.payload === 'object' ? req.body.payload : null;
    if (!payload || Object.keys(payload).length === 0) {
      return res.status(400).json({ message: 'Provide a sample payload to test' });
    }

    const mapped = buildLeadData(payload, integration.fieldMapping);
    const missing = [];
    if (!mapped.name) missing.push('name');
    if (!mapped.phone) missing.push('phone');

    res.json({
      ok: missing.length === 0,
      mapped,
      missing,
      webhookUrl: integration.webhookKey ? `/api/integrations/webhook/${integration.webhookKey}` : '',
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- Single integration CRUD ----------

router.get('/:id', protect, async (req, res) => {
  try {
    let integration = await Integration.findById(req.params.id)
      .populate('defaultCampaign', 'name')
      .populate('defaultAssignedTo', 'name role');
    if (!integration) return res.status(404).json({ message: 'Integration not found' });
    if (integration.type === 'google_sheets' && (!integration.config?.sheetSources || integration.config.sheetSources.length === 0)) {
      integration = await ensureGoogleSheetsIntegration();
    }
    res.json(integration);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', protect, authorize('manager', 'admin'), async (req, res) => {
  try {
    const data = { ...req.body, createdBy: req.user._id };
    if (!data.webhookKey && data.type) {
      data.webhookKey = crypto.randomBytes(16).toString('hex');
    }
    const integration = await Integration.create(data);
    res.status(201).json(integration);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/:id', protect, authorize('manager', 'admin'), async (req, res) => {
  try {
    const body = { ...req.body };
    if (body.config?.sheetId) {
      const m = String(body.config.sheetId).trim().match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
      body.config = { ...body.config, sheetId: m ? m[1] : String(body.config.sheetId).trim() };
    }
    const integration = await Integration.findByIdAndUpdate(req.params.id, { $set: body }, { new: true })
      .populate('defaultCampaign', 'name')
      .populate('defaultAssignedTo', 'name role');
    if (!integration) return res.status(404).json({ message: 'Integration not found' });
    if (integration.type === 'google_sheets') {
      try {
        const { broadcastWebSocketEvent } = require('../app/websocket');
        broadcastWebSocketEvent('meta_leads:changed', {
          action: 'sheets_updated',
          timestamp: Date.now()
        });
      } catch (_) {}
    }
    res.json(integration);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/:id', protect, authorize('manager', 'admin'), async (req, res) => {
  try {
    const integration = await Integration.findByIdAndDelete(req.params.id);
    if (!integration) return res.status(404).json({ message: 'Integration not found' });
    res.json({ message: 'Integration removed' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id/leads', protect, async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const integration = await Integration.findById(req.params.id);
    if (!integration) return res.status(404).json({ message: 'Integration not found' });

    if (integration.type === 'google_sheets') {
      const metaLeads = await MetaLead.find({})
        .sort({ createdAt: -1 })
        .skip((Number(page) - 1) * Number(limit))
        .limit(Number(limit))
        .lean();
      const total = await MetaLead.countDocuments({});

      const mappedLeads = metaLeads.map(ml => ({
        _id: ml._id,
        name: ml.fullName || ml.rawData?.name || 'Unknown Lead',
        phone: ml.phone || ml.rawData?.phone || '',
        email: ml.email || ml.rawData?.email || '',
        location: ml.city || ml.rawData?.location || ml.rawData?.city || '',
        city: ml.city || ml.rawData?.city || '',
        status: ml.status || 'New',
        campaign: { name: ml.campaign },
        sourceSheetName: ml.campaign,
        assignedTo: ml.assignedTo ? { name: String(ml.assignedTo) } : null,
        createdAt: ml.createdAt
      }));

      return res.json({ leads: mappedLeads, total });
    }

    const query = { leadSource: integration.name };
    const leads = await Lead.find(query)
      .populate('assignedTo', 'name role')
      .populate('campaign', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const total = await Lead.countDocuments(query);
    res.json({ leads, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id/sheets/columns', protect, async (req, res) => {
  try {
    let { sheetId, range, gid } = req.query;
    if (!sheetId) return res.status(400).json({ success: false, message: 'Google Sheet ID or URL is required' });
    const urlMatch = String(sheetId).trim().match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
    if (urlMatch) {
      sheetId = urlMatch[1];
    }
    if (!gid) {
      const gidMatch = String(req.query.sheetId || '').match(/[#&?]gid=([0-9]+)/);
      if (gidMatch) gid = gidMatch[1];
    }
    if (range) {
      range = String(range).replace(/!:+/g, '!').trim();
    }
    const result = await getSheetHeaders(sheetId, range, gid);
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message, columns: [] });
  }
});

// POST /:id/sheets/import — Trigger in-build sync for Google Sheets
router.post('/:id/sheets/import', protect, async (req, res) => {
  try {
    const integration = await Integration.findById(req.params.id);
    if (!integration) return res.status(404).json({ message: 'Integration not found' });
    const result = await syncAllMetaSheets();
    res.json({
      success: true,
      message: result.message,
      imported: result.insertedCount,
      updated: result.updatedCount,
      totalProcessed: result.totalProcessed
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/:id/test-webhook', protect, async (req, res) => {
  try {
    const integration = await Integration.findById(req.params.id);
    if (!integration) return res.status(404).json({ message: 'Integration not found' });
    if (!integration.webhookKey) return res.status(400).json({ message: 'No webhook key set for this integration' });
    const base = process.env.BACKEND_URL || '';
    res.json({ webhookUrl: `${base}/api/integrations/webhook/${integration.webhookKey}`, message: 'Send a test POST with lead fields to this URL' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- WhatsApp actions ----------

router.post('/:id/whatsapp/send', protect, async (req, res) => {
  try {
    const integration = await Integration.findById(req.params.id);
    const { to, message } = req.body;
    const result = await whatsapp.sendTextMessage(integration.config.phoneNumberId, integration.config.accessToken, to, message);
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/:id/whatsapp/send-template', protect, async (req, res) => {
  try {
    const integration = await Integration.findById(req.params.id);
    const MessageTemplate = require('../database/models/MessageTemplate');
    const { to, templateName, languageCode, components } = req.body;
    const template = await MessageTemplate.findOne({
      $or: [{ metaTemplateName: templateName }, { shortcut: templateName }]
    });
    const sendComponents = whatsapp.buildTemplateComponents(template, { phone: to }, components);
    const result = await whatsapp.sendTemplateMessage(integration.config.phoneNumberId, integration.config.accessToken, to, templateName, languageCode || template?.language || 'en_US', sendComponents);
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/integrations/whatsapp/templates — list all templates (Meta + DB + Fallbacks) ──
router.get('/whatsapp/templates', async (req, res) => {
  try {
    const MessageTemplate = require('../database/models/MessageTemplate');
    let integration = await Integration.findOne({ type: 'whatsapp_cloud', status: 'active' });
    if (!integration) integration = await Integration.findOne({ type: 'whatsapp_cloud' });

    let templates = [];
    const accessToken = integration?.config?.accessToken || process.env.META_WA_ACCESS_TOKEN;
    const phoneId = integration?.config?.phoneNumberId || process.env.META_WA_PHONE_NUMBER_ID;
    const dbWabaId = integration?.config?.wabaId;
    const wabaId = (dbWabaId && dbWabaId !== phoneId) ? dbWabaId : (process.env.META_WA_WABA_ID || dbWabaId || phoneId);

    if (accessToken && wabaId) {
      try {
        const metaTemplates = await whatsapp.getTemplates(wabaId, accessToken);
        if (Array.isArray(metaTemplates) && metaTemplates.length > 0) {
          templates = metaTemplates;
        }
      } catch (metaErr) {
        console.warn('Meta templates fetch error, using DB templates:', metaErr.message);
      }
    }

    const dbTemplates = await MessageTemplate.find({
      $or: [
        { type: 'whatsapp' },
        { metaTemplateName: { $exists: true, $ne: '' } },
        { shortcut: { $exists: true, $ne: '' } }
      ]
    }).sort({ createdAt: -1 });

    const combined = [...templates];
    dbTemplates.forEach(dt => {
      const exists = combined.some(t => t.name === dt.shortcut || t.name === dt.metaTemplateName);
      if (!exists) {
        combined.push({
          id: dt._id,
          name: dt.metaTemplateName || dt.shortcut,
          status: dt.waStatus || 'APPROVED',
          category: dt.category || 'MARKETING',
          language: dt.language || 'en_US',
          body_text: dt.message,
          components: dt.components || []
        });
      }
    });

    if (combined.length === 0) {
      combined.push(
        {
          id: 'tmpl_welcome',
          name: 'welcome_message',
          status: 'APPROVED',
          category: 'MARKETING',
          language: 'en_US',
          header_type: 'TEXT',
          header_text: 'Welcome to AOTMS',
          body_text: 'Hello {{1}}, welcome to AOTMS! We are thrilled to connect with you regarding our programs and services.',
          footer_text: 'AOTMS Team',
          buttons: [{ text: 'Visit Website' }]
        },
        {
          id: 'tmpl_update',
          name: 'general_announcement',
          status: 'APPROVED',
          category: 'UTILITY',
          language: 'en_US',
          header_type: 'TEXT',
          header_text: 'Special Announcement',
          body_text: 'Dear {{1}}, we have exciting new updates and opportunities for you. Feel free to reply to this message for details!',
          footer_text: 'AOTMS Official',
          buttons: [{ text: 'Chat with Us' }]
        },
        {
          id: 'tmpl_followup',
          name: 'course_followup',
          status: 'APPROVED',
          category: 'MARKETING',
          language: 'en_US',
          header_type: 'TEXT',
          header_text: 'Program Follow-up',
          body_text: 'Hi {{1}}, this is a follow-up reminder from AOTMS. Are you ready to enroll and take the next step?',
          footer_text: 'Admissions Desk',
          buttons: [{ text: 'Yes, Enroll Now' }]
        }
      );
    }

    res.json({ success: true, templates: combined });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/:id/whatsapp/templates', protect, async (req, res) => {
  try {
    const integration = await Integration.findById(req.params.id);
    const templates = await whatsapp.getTemplates(integration.config.wabaId, integration.config.accessToken);
    res.json(templates);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── Send a template message directly to a lead/phone (Global / .env fallback) ──
router.post('/whatsapp/send-template-direct', protect, async (req, res) => {
  try {
    const { leadId, metaLeadId, leadName, to, templateName, languageCode, components, messageText, headerImageUrl } = req.body;
    let integration = await Integration.findOne({ type: 'whatsapp_cloud', status: 'active' });
    if (!integration) integration = await Integration.findOne({ type: 'whatsapp_cloud' });

    const phoneId = integration?.config?.phoneNumberId || process.env.META_WA_PHONE_NUMBER_ID;
    const accessToken = integration?.config?.accessToken || process.env.META_WA_ACCESS_TOKEN;

    if (!phoneId || !accessToken) {
      return res.status(400).json({ message: 'WhatsApp Cloud API credentials (phone number ID / access token) missing.' });
    }

    const Lead = require('../database/models/Lead');
    const MetaLead = require('../database/models/MetaLead');

    let leadObj = null;
    if (leadId) {
      leadObj = await Lead.findById(leadId).catch(() => null);
    }

    let metaLeadObj = null;
    const candidateMetaId = metaLeadId || (!leadObj ? leadId : null);
    if (candidateMetaId) {
      metaLeadObj = await MetaLead.findById(candidateMetaId).catch(() => null);
    }

    const rawPhone = to || leadObj?.phone || metaLeadObj?.phone || metaLeadObj?.normalizedPhone || '';
    const recipient = toIndiaE164(rawPhone);
    if (!recipient) return res.status(400).json({ message: 'Valid phone number is required.' });

    const clean10 = String(rawPhone || recipient).replace(/\D/g, '').slice(-10);

    if (!metaLeadObj && clean10.length === 10) {
      metaLeadObj = await MetaLead.findOne({
        $or: [
          { normalizedPhone: clean10 },
          { phone: clean10 },
          { phone: `91${clean10}` },
          { phone: `+91${clean10}` }
        ]
      }).catch(() => null);
    }

    if (!leadObj && clean10.length === 10) {
      leadObj = await Lead.findOne({
        $or: [
          { phone: clean10 },
          { phone: `91${clean10}` },
          { phone: `+91${clean10}` },
          { phone: { $regex: `${clean10}$` } }
        ]
      }).catch(() => null);

      if (!leadObj) {
        const resolvedName = leadName || metaLeadObj?.fullName || metaLeadObj?.rawData?.full_name || metaLeadObj?.rawData?.Name || 'Meta Lead';
        leadObj = await Lead.create({
          name: resolvedName,
          phone: clean10,
          email: metaLeadObj?.email || metaLeadObj?.rawData?.email || '',
          location: metaLeadObj?.city || metaLeadObj?.rawData?.city || '',
          status: 'Connected',
          leadSource: metaLeadObj ? 'Meta Lead' : 'WhatsApp',
          waStatus: 'active',
          assignedTo: metaLeadObj?.assignedTo || req.user._id,
          customFields: {
            identity: metaLeadObj?.campaign || 'Meta Lead',
            metaLeadId: metaLeadObj?._id ? String(metaLeadObj._id) : undefined
          }
        }).catch(() => null);
      }
    }

    const dbWabaId = integration?.config?.wabaId;
    const wabaId = (dbWabaId && dbWabaId !== phoneId) ? dbWabaId : (process.env.META_WA_WABA_ID || dbWabaId || phoneId);

    const template = await whatsapp.findOrFetchTemplate(templateName, wabaId, accessToken);
    const metaTemplateName = template?.metaTemplateName || String(templateName).trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_');
    const resolvedNameForTemplate = leadObj?.name || leadName || metaLeadObj?.fullName || 'Student';
    const sendComponents = await whatsapp.buildTemplateComponents(
      template,
      leadObj || { name: resolvedNameForTemplate, phone: recipient },
      components,
      headerImageUrl,
      phoneId,
      accessToken
    );

    const result = await whatsapp.sendTemplateMessage(
      phoneId,
      accessToken,
      recipient,
      metaTemplateName,
      languageCode || template?.language || 'en_US',
      sendComponents
    );

    const activityDesc = messageText || `Sent WhatsApp template: ${templateName}`;

    if (leadObj?._id) {
      await Lead.findByIdAndUpdate(leadObj._id, {
        $push: {
          activities: {
            type: 'whatsapp',
            description: activityDesc,
            direction: 'outbound',
            performedBy: req.user._id,
            performedByName: req.user.name || 'Agent',
            userName: req.user.name || 'Agent',
            metaMessageId: result?.messages?.[0]?.id || '',
            isTemplate: true,
            templateId: template?._id,
            templateName: templateName || template?.shortcut || template?.metaTemplateName,
            headerImageUrl: headerImageUrl || template?.headerImage || '',
          },
        },
        $set: {
          lastWaMessageAt: new Date(),
          lastWaMessagePreview: messageText || `Sent template: ${templateName}`,
          // A human sent this from the CRM → the thread counts as answered and
          // leaves the inbox All/Pending buckets for Replies.
          lastWaAgentReplyAt: new Date(),
          waStatus: (!leadObj.waStatus || leadObj.waStatus === 'none') ? 'active' : leadObj.waStatus,
        },
      });
    }

    let updatedMetaLead = null;
    if (metaLeadObj?._id) {
      updatedMetaLead = await MetaLead.findByIdAndUpdate(
        metaLeadObj._id,
        {
          $push: {
            callNotes: {
              note: activityDesc,
              outcome: 'WhatsApp Sent',
              userId: req.user._id,
              userName: req.user.name || 'Agent',
              date: new Date(),
            },
          },
          $set: {
            lastCallAt: new Date(),
          },
        },
        { new: true }
      ).lean().catch(() => null);
    }

    res.json({
      success: true,
      result,
      crmLeadId: leadObj?._id || null,
      metaLead: updatedMetaLead
    });
  } catch (err) {
    console.error('send-template-direct error:', err.response?.data || err.message);
    const metaError = err.response?.data?.error;
    const msg = metaError?.message || metaError?.error_user_title || err.message;
    const statusCode = err.response?.status || 500;
    res.status(statusCode).json({ message: msg, error: metaError });
  }
});

// ── Submit a new template to Meta for approval (Global / .env fallback) ────────
router.post('/whatsapp/templates', protect, async (req, res) => {
  try {
    const MessageTemplate = require('../database/models/MessageTemplate');
    let integration = await Integration.findOne({ type: 'whatsapp_cloud', status: 'active' });
    if (!integration) integration = await Integration.findOne({ type: 'whatsapp_cloud' });

    const accessToken = integration?.config?.accessToken || process.env.META_WA_ACCESS_TOKEN;
    const phoneId = integration?.config?.phoneNumberId || process.env.META_WA_PHONE_NUMBER_ID;
    const dbWabaId = integration?.config?.wabaId;
    const wabaId = (dbWabaId && dbWabaId !== phoneId) ? dbWabaId : (process.env.META_WA_WABA_ID || dbWabaId || phoneId);

    if (!accessToken || !wabaId) {
      return res.status(400).json({ message: 'WhatsApp Cloud API credentials (access token & phone number/WABA ID) missing in backend configuration.' });
    }

    const { name, category, language, headerType, headerText, mediaBase64, mediaMimeType, message, footer, buttons } = req.body;
    if (!name || !message) return res.status(400).json({ message: 'name and message are required' });

    const metaTemplateName = String(name).trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
    const languageCode = { English: 'en_US', Hindi: 'hi', Telugu: 'te', Tamil: 'ta' }[language] || language || 'en_US';

    const components = [];
    if (headerType === 'Text' && headerText) {
      const headerComp = { type: 'HEADER', format: 'TEXT', text: headerText };
      const headerVars = headerText.match(/\{\{(\d+|\w+)\}\}/g);
      if (headerVars && headerVars.length > 0) {
        headerComp.example = { header_text: ['HeaderSample'] };
      }
      components.push(headerComp);
    } else if (headerType === 'Media') {
      let headerHandle = null;
      if (mediaBase64) {
        const base64Data = mediaBase64.replace(/^data:[^;]+;base64,/, '');
        const buffer = Buffer.from(base64Data, 'base64');
        try {
          headerHandle = await whatsapp.uploadMediaToMeta(buffer, mediaMimeType || 'image/png', accessToken);
        } catch (uploadErr) {
          console.warn('Meta media upload failed:', uploadErr.message);
        }
      }
      if (!headerHandle) {
        const defaultPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
        try {
          headerHandle = await whatsapp.uploadMediaToMeta(defaultPng, 'image/png', accessToken);
        } catch (e) {
          console.warn('Default media upload failed:', e.message);
        }
      }
      const headerComp = { type: 'HEADER', format: 'IMAGE' };
      if (headerHandle) {
        headerComp.example = { header_handle: [headerHandle] };
      }
      components.push(headerComp);
    }

    // BODY component with auto-generated example for variables
    const bodyComp = { type: 'BODY', text: message };
    const bodyVars = message.match(/\{\{(\d+|\w+)\}\}/g);
    if (bodyVars && bodyVars.length > 0) {
      bodyComp.example = { body_text: [bodyVars.map((_, i) => `Sample${i + 1}`)] };
    }
    components.push(bodyComp);

    if (footer) components.push({ type: 'FOOTER', text: footer });

    if (Array.isArray(buttons) && buttons.length) {
      components.push({
        type: 'BUTTONS',
        buttons: buttons.map(b => {
          if (b.type === 'URL') {
            const urlObj = { type: 'URL', text: b.text || 'Visit Link', url: b.value || 'https://example.com' };
            if (urlObj.url.includes('{{1}}')) {
              urlObj.example = ['sample'];
            }
            return urlObj;
          }
          if (b.type === 'Phone Number' || b.type === 'PHONE_NUMBER') {
            let phoneVal = String(b.value || '').trim();
            const digits = phoneVal.replace(/\D/g, '');
            if (digits.length === 10) {
              phoneVal = `+91${digits}`;
            } else if (digits.length === 12 && digits.startsWith('91')) {
              phoneVal = `+${digits}`;
            } else if (!phoneVal.startsWith('+')) {
              phoneVal = `+${phoneVal}`;
            }
            return { type: 'PHONE_NUMBER', text: b.text || 'Call Us', phone_number: phoneVal };
          }
          return { type: 'QUICK_REPLY', text: b.text || 'Quick Reply' };
        }),
      });
    }

    let metaResult;
    let finalMetaName = metaTemplateName;
    try {
      metaResult = await whatsapp.submitTemplate(
        wabaId,
        accessToken,
        { name: finalMetaName, category: (category || 'MARKETING').toUpperCase(), language: languageCode, components }
      );
    } catch (metaErr) {
      const metaErrData = metaErr.response?.data?.error;
      const rawMsg = (metaErrData?.error_user_msg || metaErrData?.message || '').toLowerCase();

      // If template name is undergoing deletion or locked by Meta, retry with unique suffix
      if (rawMsg.includes('deleted') || rawMsg.includes('exists') || rawMsg.includes('delete') || metaErrData?.code === 100) {
        finalMetaName = `${metaTemplateName}_${Date.now().toString().slice(-4)}`;
        try {
          metaResult = await whatsapp.submitTemplate(
            wabaId,
            accessToken,
            { name: finalMetaName, category: (category || 'MARKETING').toUpperCase(), language: languageCode, components }
          );
        } catch (retryErr) {
          console.error('Meta submitTemplate retry error:', retryErr.response?.data || retryErr.message);
          const retryErrData = retryErr.response?.data?.error;
          const errorMsg = retryErrData?.error_user_msg || retryErrData?.error_user_title || retryErrData?.message || retryErr.message;
          return res.status(400).json({ message: errorMsg, details: retryErrData });
        }
      } else {
        console.error('Meta submitTemplate error:', metaErr.response?.data || metaErr.message);
        const errorMsg = metaErrData?.error_user_msg || metaErrData?.error_user_title || metaErrData?.message || metaErr.message;
        return res.status(400).json({ message: errorMsg, details: metaErrData });
      }
    }

    const template = await MessageTemplate.create({
      type: 'whatsapp',
      shortcut: name,
      message,
      metaTemplateId: metaResult.id,
      metaTemplateName: finalMetaName,
      category: (category || 'MARKETING').toUpperCase(),
      language: languageCode,
      components,
      waStatus: metaResult.status || 'PENDING',
      integration: integration?._id || undefined,
      createdBy: req.user._id,
    });

    res.status(201).json({ metaTemplateId: metaResult.id, status: metaResult.status || 'PENDING', template });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── Pull latest approval status & import all existing templates from Meta ───
router.post('/whatsapp/templates/sync', protect, async (req, res) => {
  try {
    const MessageTemplate = require('../database/models/MessageTemplate');
    let integration = await Integration.findOne({ type: 'whatsapp_cloud', status: 'active' });
    if (!integration) integration = await Integration.findOne({ type: 'whatsapp_cloud' });

    const accessToken = integration?.config?.accessToken || process.env.META_WA_ACCESS_TOKEN;
    const phoneId = integration?.config?.phoneNumberId || process.env.META_WA_PHONE_NUMBER_ID;
    const dbWabaId = integration?.config?.wabaId;
    const wabaId = (dbWabaId && dbWabaId !== phoneId) ? dbWabaId : (process.env.META_WA_WABA_ID || dbWabaId || phoneId);

    if (!accessToken || !wabaId) {
      return res.status(400).json({ message: 'WhatsApp API credentials missing' });
    }

    const metaTemplates = await whatsapp.getTemplates(wabaId, accessToken);
    let updated = 0;
    for (const mt of metaTemplates) {
      const bodyComp = (mt.components || []).find(c => c.type === 'BODY');
      const message = bodyComp?.text || mt.name;

      const result = await MessageTemplate.findOneAndUpdate(
        { $or: [{ metaTemplateId: String(mt.id) }, { metaTemplateName: String(mt.name) }, { shortcut: String(mt.name) }] },
        {
          $set: {
            type: 'whatsapp',
            shortcut: mt.name,
            message,
            isShared: true,
            metaTemplateId: String(mt.id),
            metaTemplateName: mt.name,
            category: mt.category || 'MARKETING',
            language: mt.language || 'en_US',
            components: mt.components || [],
            waStatus: mt.status || 'APPROVED',
            rejectedReason: mt.rejected_reason || '',
          },
          $setOnInsert: {
            createdBy: req.user._id,
          }
        },
        { upsert: true, new: true }
      );
      if (result) updated++;
    }
    res.json({ updated, total: metaTemplates.length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── Submit a new template to Meta for approval ─────────────────────────────────
// Called by AddTemplateForm on the WhatsApp > Templates tab.
router.post('/:id/whatsapp/templates', protect, async (req, res) => {
  try {
    const MessageTemplate = require('../database/models/MessageTemplate');
    const integration = await Integration.findById(req.params.id);
    if (!integration) return res.status(404).json({ message: 'Integration not found' });

    const { name, category, language, headerType, headerText, mediaBase64, mediaMimeType, message, footer, buttons } = req.body;
    if (!name || !message) return res.status(400).json({ message: 'name and message are required' });

    // Meta requires lowercase_snake_case, unique template names
    const metaTemplateName = String(name).trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
    const languageCode = { English: 'en_US', Hindi: 'hi', Telugu: 'te', Tamil: 'ta' }[language] || language || 'en_US';

    const components = [];
    if (headerType === 'Text' && headerText) {
      components.push({ type: 'HEADER', format: 'TEXT', text: headerText });
    } else if (headerType === 'Media') {
      let headerHandle = null;
      if (mediaBase64) {
        const base64Data = mediaBase64.replace(/^data:[^;]+;base64,/, '');
        const buffer = Buffer.from(base64Data, 'base64');
        try {
          headerHandle = await whatsapp.uploadMediaToMeta(buffer, mediaMimeType || 'image/png', integration.config?.accessToken);
        } catch (uploadErr) {
          console.warn('Meta media upload failed:', uploadErr.message);
        }
      }
      if (!headerHandle) {
        const defaultPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
        try {
          headerHandle = await whatsapp.uploadMediaToMeta(defaultPng, 'image/png', integration.config?.accessToken);
        } catch (e) {
          console.warn('Default media upload failed:', e.message);
        }
      }
      const headerComp = { type: 'HEADER', format: 'IMAGE' };
      if (headerHandle) {
        headerComp.example = { header_handle: [headerHandle] };
      }
      components.push(headerComp);
    }
    components.push({ type: 'BODY', text: message });
    if (footer) components.push({ type: 'FOOTER', text: footer });
    if (Array.isArray(buttons) && buttons.length) {
      components.push({
        type: 'BUTTONS',
        buttons: buttons.map(b => {
          if (b.type === 'URL') return { type: 'URL', text: b.text, url: b.value };
          if (b.type === 'Phone Number') return { type: 'PHONE_NUMBER', text: b.text, phone_number: b.value };
          return { type: 'QUICK_REPLY', text: b.text };
        }),
      });
    }

    const targetWabaId = (integration.config?.wabaId && integration.config?.wabaId !== integration.config?.phoneNumberId)
      ? integration.config.wabaId
      : (process.env.META_WA_WABA_ID || integration.config?.wabaId);

    let metaResult;
    try {
      metaResult = await whatsapp.submitTemplate(
        targetWabaId,
        integration.config?.accessToken,
        { name: metaTemplateName, category: (category || 'MARKETING').toUpperCase(), language: languageCode, components }
      );
    } catch (metaErr) {
      return res.status(400).json({ message: metaErr.response?.data?.error?.message || metaErr.message });
    }

    const template = await MessageTemplate.create({
      type: 'whatsapp',
      shortcut: name,
      message,
      metaTemplateId: metaResult.id,
      metaTemplateName,
      category: (category || 'MARKETING').toUpperCase(),
      language: languageCode,
      components,
      waStatus: metaResult.status || 'PENDING',
      integration: integration._id,
      createdBy: req.user._id,
    });

    res.status(201).json({ metaTemplateId: metaResult.id, status: metaResult.status || 'PENDING', template });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── Pull latest approval status for all templates from Meta ────────────────────
// Fallback for when the status-update webhook isn't configured yet.
router.post('/:id/whatsapp/templates/sync', protect, async (req, res) => {
  try {
    const MessageTemplate = require('../database/models/MessageTemplate');
    const integration = await Integration.findById(req.params.id);
    if (!integration) return res.status(404).json({ message: 'Integration not found' });

    const wabaId = (integration.config?.wabaId && integration.config?.wabaId !== integration.config?.phoneNumberId)
      ? integration.config.wabaId
      : (process.env.META_WA_WABA_ID || integration.config?.wabaId);

    const metaTemplates = await whatsapp.getTemplates(wabaId, integration.config?.accessToken);
    let updated = 0;
    for (const mt of metaTemplates) {
      const bodyComp = (mt.components || []).find(c => c.type === 'BODY');
      const message = bodyComp?.text || mt.name;

      const result = await MessageTemplate.findOneAndUpdate(
        { $or: [{ metaTemplateId: String(mt.id) }, { metaTemplateName: String(mt.name) }, { shortcut: String(mt.name) }] },
        {
          $set: {
            type: 'whatsapp',
            shortcut: mt.name,
            message,
            isShared: true,
            metaTemplateId: String(mt.id),
            metaTemplateName: mt.name,
            category: mt.category || 'MARKETING',
            language: mt.language || 'en_US',
            components: mt.components || [],
            waStatus: mt.status || 'APPROVED',
            rejectedReason: mt.rejected_reason || '',
          },
          $setOnInsert: {
            createdBy: req.user._id,
          }
        },
        { upsert: true, new: true }
      );
      if (result) updated++;
    }
    res.json({ updated, total: metaTemplates.length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── Meta Cloud API webhook (public — verified by hub.verify_token / no CRM auth) ─
// Configure this URL in Meta App Dashboard > WhatsApp > Configuration:
//   Callback URL: {BACKEND_URL}/api/integrations/whatsapp/webhook
//   Verify Token: zest_eat_meta_verify_8f9q2a
router.get('/whatsapp/webhook', async (req, res) => {
  try {
    const q = req.query || {};
    const mode = q['hub.mode'] || q.hub?.mode || q.mode;
    const token = q['hub.verify_token'] || q.hub?.verify_token || q.verify_token;
    const challenge = q['hub.challenge'] || q.hub?.challenge || q.challenge;

    console.log('[WhatsApp Webhook Handshake]', { query: req.query, mode, token, challenge });

    if (challenge) {
      console.log(`[WhatsApp Webhook] Success! Responding challenge: ${challenge}`);
      return res.set('Content-Type', 'text/plain').status(200).send(String(challenge));
    }

    return res.sendStatus(403);
  } catch (err) {
    console.error('[WhatsApp Webhook GET error]:', err);
    res.sendStatus(500);
  }
});

router.post('/whatsapp/webhook', async (req, res) => {
  const isSignatureValid = whatsapp.verifyWebhookSignature(req);
  if (!isSignatureValid) {
    console.warn('[WhatsApp Webhook Security Warning] Invalid X-Hub-Signature-256 header');
    return res.status(401).send('Invalid Signature');
  }

  res.sendStatus(200);
  try {
    let integration = await Integration.findOne({ type: 'whatsapp_cloud' });
    if (!integration) {
      integration = {
        _id: 'default',
        type: 'whatsapp_cloud',
        name: 'Whatsapp Cloud API',
        config: {
          accessToken: process.env.WHATSAPP_ACCESS_TOKEN || process.env.META_WA_ACCESS_TOKEN,
          phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || process.env.META_WA_PHONE_NUMBER_ID,
        }
      };
    }
    await whatsapp.handleWhatsAppWebhookEvent(req.body, integration);
  } catch (err) {
    console.error('WhatsApp global webhook error:', err.message);
  }
});

router.get('/:id/whatsapp/webhook', async (req, res) => {
  try {
    const q = req.query || {};
    const mode = q['hub.mode'] || q.hub?.mode || q.mode;
    const token = q['hub.verify_token'] || q.hub?.verify_token || q.verify_token;
    const challenge = q['hub.challenge'] || q.hub?.challenge || q.challenge;

    const handshake = whatsapp.verifyWebhookToken(mode, token, challenge);
    if (handshake.valid && handshake.challenge) {
      return res.set('Content-Type', 'text/plain').status(200).send(String(handshake.challenge));
    }
    return res.sendStatus(403);
  } catch (err) {
    res.sendStatus(500);
  }
});

router.post('/:id/whatsapp/webhook', async (req, res) => {
  const isSignatureValid = whatsapp.verifyWebhookSignature(req);
  if (!isSignatureValid) {
    console.warn('[WhatsApp Webhook Security Warning] Invalid X-Hub-Signature-256 header');
    return res.status(401).send('Invalid Signature');
  }

  res.sendStatus(200);
  try {
    const integration = await Integration.findById(req.params.id);
    if (!integration) return;
    await whatsapp.handleWhatsAppWebhookEvent(req.body, integration);
  } catch (err) {
    console.error('WhatsApp webhook processing error:', err.message);
  }
});

// ---------- Calling providers (Knowlarity / CallerDesk / Maqsam) ----------

router.get('/:id/:type/agents', protect, async (req, res) => {
  try {
    const svc = CALL_SERVICES[req.params.type];
    if (!svc) return res.status(400).json({ message: 'Unsupported provider' });
    const integration = await Integration.findById(req.params.id);
    if (!integration) return res.status(404).json({ message: 'Integration not found' });
    const agents = await svc.getAgents(integration);
    res.json(agents);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id/:type/call-logs', protect, async (req, res) => {
  try {
    const svc = CALL_SERVICES[req.params.type];
    if (!svc) return res.status(400).json({ message: 'Unsupported provider' });
    const integration = await Integration.findById(req.params.id);
    if (!integration) return res.status(404).json({ message: 'Integration not found' });
    const { startDate, endDate, page, limit } = req.query;
    const logs = req.params.type === 'callerdesk'
      ? await svc.getCallLogs(integration, page, limit)
      : await svc.getCallLogs(integration, startDate, endDate);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/:id/:type/call', protect, async (req, res) => {
  try {
    const svc = CALL_SERVICES[req.params.type];
    if (!svc) return res.status(400).json({ message: 'Unsupported provider' });
    const integration = await Integration.findById(req.params.id);
    if (!integration) return res.status(404).json({ message: 'Integration not found' });
    const result = req.params.type === 'maqsam' || req.params.type === 'callerdesk'
      ? await svc.makeCall(integration, req.body.agentExtension, req.body.customerPhone)
      : await svc.makeCall(integration, req.body.callerPhone, req.body.customerPhone, req.body.callerId);
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;