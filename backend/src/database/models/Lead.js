const mongoose = require('mongoose');
const { normalizePhone10 } = require('../../core/utils/phone');

const activitySchema = new mongoose.Schema({
  type: { type: String, enum: ['call', 'note', 'status_change', 'whatsapp', 'followup'], required: true },
  description: { type: String, default: '' },
  callDuration: { type: Number, default: 0 },
  callStatus: { type: String, enum: ['connected', 'no_answer', 'busy', 'failed', ''], default: '' },
  // --- NEW: only meaningful when type === 'whatsapp' ---
  // 'outbound_broadcast' -> sent as part of a Broadcast
  // 'outbound_agent'     -> sent by an agent replying from the WhatsApp inbox
  // 'inbound'            -> received from the lead via the Meta webhook
  direction: { type: String, enum: ['outbound', 'outbound_broadcast', 'outbound_agent', 'outbound_bot', 'inbound', ''], default: '' },
  metaMessageId: { type: String, default: '' },
  deliveryStatus: { type: String, default: 'sent' },
  errorReason: { type: String, default: '' },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  performedByName: { type: String, default: '' },
  userName: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

// --- NEW: AI lock sub-schema (lead-locking mechanism) ---
// Prevents AI and human telecallers from double-dialing the same lead at the
// same time. Acquired/released atomically by services/aiCaller/leadLock.js
// using findOneAndUpdate — never read-then-write — to avoid race conditions
// under concurrent campaign execution.
const aiLockSchema = new mongoose.Schema({
  lockedBy: { type: String, default: '' },      // 'ai-engine' or a worker/instance id
  lockedAt: { type: Date },
  expiresAt: { type: Date },                    // TTL self-heals stranded locks (e.g. crashed call)
}, { _id: false });

const leadSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  // Always stored as the last 10 digits only (no +91, spaces, or dashes) —
  // see utils/phone.js. The setter runs on assignment (new Lead(), .create(),
  // doc.phone = ..., and findByIdAndUpdate/findOneAndUpdate), so every write
  // path ends up normalized automatically. The validator then enforces the
  // final stored value is exactly 10 digits — not more, not less.
  phone: {
    type: String,
    required: true,
    set: normalizePhone10,
    validate: {
      validator: v => /^\d{10}$/.test(v),
      message: props => `Phone must be exactly 10 digits (got "${props.value}")`,
    },
  },
  alternatePhone: {
    type: String,
    default: '',
    set: normalizePhone10,
    validate: {
      validator: v => v === '' || /^\d{10}$/.test(v),
      message: props => `Alternate phone must be exactly 10 digits (got "${props.value}")`,
    },
  },
  email: { type: String, default: '' },
  status: {
    type: String,
    default: 'Fresh'
  },
  lostReason: { type: String, default: '' },
  rating: { type: Number, min: 0, max: 5, default: 0 },
  leadSource: { type: String, default: 'Manual' },
  leadSourceNote: { type: String, default: '' }, // custom message when leadSource is "Other"
  // Which Google Sheet (by its Sheet Label / name) this lead was imported from,
  // when leadSource === 'Google Sheets' and the integration has multiple sheets.
  sourceSheetName: { type: String, default: '' },
  preferredCourses: [{ type: String }],
  courseInterest: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
  mode: { type: String, enum: ['Online', 'Offline', 'Hybrid', ''], default: '' },
  budget: { type: Number, default: 0 },
  location: { type: String, default: '' },
  lastQualification: { type: String, default: '' },
  nextFollowupDate: { type: Date },
  demoScheduledDate: { type: Date },
  demoDoneDate: { type: Date },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  campaign: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign' },
  activities: [activitySchema],
  isStarred: { type: Boolean, default: false },
  totalCalls: { type: Number, default: 0 },
  totalCallDuration: { type: Number, default: 0 },
  lastCalledAt: { type: Date },
  // --- NEW: store extra/custom columns from Excel import ---
  customFields: { type: mongoose.Schema.Types.Mixed, default: {} },
  importId: { type: mongoose.Schema.Types.ObjectId, ref: 'ImportHistory' },
  collegeName: { type: String, default: '' },

  // ====================== NEW FIELDS (AI Telecaller upgrade) ======================
  // Lead-locking — see backend/src/services/aiCaller/leadLock.js
  aiLock: { type: aiLockSchema, default: undefined },

  // Tracks where this lead is in the autonomous AI dialing lifecycle.
  // 'none'        -> not currently part of any AI dial attempt
  // 'queued'      -> campaignEngine / callbackEngine has marked this for the next dial pass
  // 'in_progress' -> Twilio call placed, RunPod session active
  // 'completed'   -> last AI call finished (outcome already applied)
  aiCallState: { type: String, enum: ['none', 'queued', 'in_progress', 'completed'], default: 'none' },

  // CallSid of the currently in-flight Exotel call for this lead. This is the
  // ONLY reliable way to map an incoming orchestrator WS connection back to a
  // lead — Exotel's App Bazaar Voicebot Applet does NOT forward the custom
  // ?leadId= query string we put on Url= through to its dynamic Url fetch
  // (/api/ai-caller/stream-url) or on to the final WS connect. CallSid *is*
  // always forwarded by Exotel at every hop, so routes/aiCaller.js resolves
  // leadId by looking up whichever lead currently holds this CallSid.
  // NOTE: this field was being set in dialer.js before but was never actually
  // declared here, so under Mongoose's default strict mode it was silently
  // dropped on every .save() — never persisted.
  activeCallSid: { type: String, default: null },

  // Full structured GPT-4.1-mini output from the most recent AI call. Used by
  // conversationMemory.js to build "last time we spoke..." context for the next call.
  lastAiOutcome: { type: mongoose.Schema.Types.Mixed, default: null },

  // Detected/preferred spoken language for this lead (Telugu / English / Hinglish).
  // Defaults to 'Telugu' since the current customer base is Telugu-only;
  // override per-lead if you ever onboard non-Telugu-speaking students.
  language: { type: String, enum: ['Telugu', 'English', 'Hinglish', ''], default: 'Telugu' },
  // =================================================================================

  // ====================== NEW FIELDS (WhatsApp inbox tabs) ========================
  // Drives the All / Pending / Intervened tabs on the WhatsApp inbox page.
  // 'none'        -> no inbound WhatsApp reply yet (may still show under "All" if broadcasted)
  // 'pending'     -> lead has sent an inbound WhatsApp message and no agent has replied since
  // 'intervened'  -> an agent has replied to the lead's WhatsApp message
  waStatus: { type: String, default: 'none' },
  lastWaMessageAt: { type: Date },
  lastWaMessagePreview: { type: String, default: '' },
  // Moment an agent last opened this chat. Only drives the blue ticks / the
  // "new" badge in the inbox — it never moves a thread out of Pending.
  waLastReadAt: { type: Date, default: null },
  // Timestamp + text of the newest customer message. Kept on the lead so the inbox
  // list never has to load the (large) activities array, and so the customer's own
  // words stay visible even after the team answers (Replies tab).
  lastWaInboundAt: { type: Date, default: null },
  lastWaInboundPreview: { type: String, default: '' },
  // Newest broadcast / agent reply, also denormalised so the inbox can bucket a
  // thread as All (blasted, never wrote back), Replies (answered) or Pending
  // (customer message still waiting for a human answer) without reading activities.
  lastWaBroadcastAt: { type: Date, default: null },
  lastWaAgentReplyAt: { type: Date, default: null },
  // =================================================================================

  // ── Recycle bin (soft delete) ──────────────────────────────────────────────
  // Deleted leads keep all their data and can be restored from the Lead Bin.
  deletedAt: { type: Date, default: null },
  deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  deleteReason: { type: String, default: '' },
}, { timestamps: true });

leadSchema.index({ deletedAt: 1 });
leadSchema.index({ phone: 1 });
leadSchema.index({ assignedTo: 1 });
leadSchema.index({ status: 1 });
leadSchema.index({ campaign: 1 });
leadSchema.index({ importId: 1 });
leadSchema.index({ 'aiLock.expiresAt': 1 }); // NEW — fast lookup of unlocked/expired leads
leadSchema.index({ campaign: 1, aiCallState: 1 }); // NEW — campaignEngine eligibility query
leadSchema.index({ waStatus: 1, lastWaMessageAt: -1 }); // NEW — WhatsApp inbox tab queries
leadSchema.index({ lastWaMessageAt: -1 }); // NEW — inbox list ordering
leadSchema.index({ lastWaInboundAt: -1 }); // NEW — derived Pending lookups
leadSchema.index({ lastWaBroadcastAt: -1 }); // NEW — inbox All tab bucket
leadSchema.index({ lastWaAgentReplyAt: -1 }); // NEW — inbox Replies tab bucket

// ── Recycle bin: hide binned leads everywhere by default ──────────────────────
// Every query and aggregation on leads skips binned ones unless it opts in with
// .setOptions({ includeDeleted: true }) (queries) or
// Lead.aggregate(pipeline).option({ includeDeleted: true }) (aggregations).
const BIN_QUERY_HOOKS = [
  'find', 'findOne', 'findOneAndUpdate', 'findOneAndReplace', 'findOneAndDelete',
  'countDocuments', 'count', 'distinct', 'updateOne', 'updateMany', 'deleteOne', 'deleteMany',
];

leadSchema.pre(BIN_QUERY_HOOKS, function hideBinned() {
  if (this.getOptions().includeDeleted) return;
  const filter = this.getFilter() || {};
  if (Object.prototype.hasOwnProperty.call(filter, 'deletedAt')) return;
  this.where({ deletedAt: null });
});

leadSchema.pre('aggregate', function hideBinnedInAggregate() {
  if (this.options && this.options.includeDeleted) return;
  const pipeline = this.pipeline();
  const first = pipeline[0] && Object.keys(pipeline[0])[0];
  // These stages must stay first; match right after them instead.
  const mustBeFirst = ['$geoNear', '$search', '$searchMeta', '$vectorSearch', '$collStats', '$indexStats'];
  pipeline.splice(mustBeFirst.includes(first) ? 1 : 0, 0, { $match: { deletedAt: null } });
});

module.exports = mongoose.model('Lead', leadSchema);
