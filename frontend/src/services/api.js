import axios from 'axios';
import { emitCrmSync, CRM_EVENTS } from './crmSyncBus';

export function getWebSocketUrl() {
  if (typeof window !== 'undefined') {
    if (window.location.hostname.includes('academyoftechmasters.com')) {
      return 'wss://api.academyoftechmasters.com/ws';
    }
  }
  const rawApi = import.meta.env.VITE_API_URL;
  if (rawApi && (rawApi.startsWith('http://') || rawApi.startsWith('https://'))) {
    try {
      const u = new URL(rawApi);
      const proto = u.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${proto}//${u.host}/ws`;
    } catch (_) {}
  }
  if (typeof window !== 'undefined') {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    if (window.location.port === '3000' || window.location.port === '5173') {
      return `ws://${window.location.hostname}:5000/ws`;
    }
    return `${proto}//${window.location.host}/ws`;
  }
  return 'ws://localhost:5000/ws';
}

let baseURL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api');
if (baseURL.startsWith('http') && !baseURL.endsWith('/api') && !baseURL.endsWith('/api/')) {
  baseURL = baseURL.replace(/\/$/, '') + '/api';
}
// Collapse accidental double slashes in the configured URL (e.g. "https://host//api").
// They cause a redirect, which browsers refuse on cross-origin preflight requests.
baseURL = baseURL.replace(/([^:/])\/{2,}/g, '$1/');
const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('aotms_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;

  // Force real-time fresh network data and bypass browser disk/memory cache
  config.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate';
  config.headers['Pragma'] = 'no-cache';
  config.headers['Expires'] = '0';

  if (config.method?.toLowerCase() === 'get') {
    config.params = {
      ...(config.params || {}),
      _t: Date.now()
    };
  }

  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !err.config?.url?.includes('/auth/login')) {
      ['aotms_token', 'aotms_user', 'aotms_bulk_uploads', 'wa_active_lead_id', 'token', 'user'].forEach(k => {
        try { localStorage.removeItem(k); } catch (_) {}
      });
      emitCrmSync(CRM_EVENTS.SESSION_RESET);
      if (window.location.pathname !== '/login' && window.location.pathname !== '/sign-up' && window.location.pathname !== '/signup') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  sendRegistrationOtp: (data) => api.post('/auth/send-registration-otp', data),
  getLatestOtp: (email) => api.get('/auth/latest-otp', { params: email ? { email } : {} }),
  uploadAvatar: (data) => api.post('/auth/upload-avatar', data),
  me: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.post('/auth/change-password', data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  resetPassword: (token, data) => api.post(`/auth/reset-password/${token}`, data),
};

export const leadsAPI = {
  getAll: (params) => api.get('/leads', { params }),
  getMyCalls: () => api.get('/leads/my-calls'),
  getStats: () => api.get('/leads/stats'),
  getRealtimeKpis: () => api.get('/leads/realtime-kpis'),
  getRandom: () => api.get('/leads/random'),
  getOne: (id) => api.get(`/leads/${id}`),
  create: async (data) => {
    const res = await api.post('/leads', data);
    emitCrmSync(CRM_EVENTS.LEADS_CHANGED, { action: 'create', data: res.data });
    emitCrmSync(CRM_EVENTS.KPIS_CHANGED);
    return res;
  },
  update: async (id, data) => {
    const res = await api.put(`/leads/${id}`, data);
    emitCrmSync(CRM_EVENTS.LEADS_CHANGED, { action: 'update', id, data: res.data });
    emitCrmSync(CRM_EVENTS.KPIS_CHANGED);
    return res;
  },
  delete: async (id) => {
    const res = await api.delete(`/leads/${id}`);
    emitCrmSync(CRM_EVENTS.LEADS_CHANGED, { action: 'delete', id });
    emitCrmSync(CRM_EVENTS.KPIS_CHANGED);
    return res;
  },
  // Lead Bin (recycle bin)
  getBin: (params) => api.get('/leads/bin', { params }),
  moveToBin: async (ids, reason) => {
    const res = await api.post('/leads/bin/move', { ids, reason });
    emitCrmSync(CRM_EVENTS.LEADS_CHANGED, { action: 'delete', ids });
    emitCrmSync(CRM_EVENTS.KPIS_CHANGED);
    return res;
  },
  restoreFromBin: async (ids) => {
    const res = await api.post('/leads/bin/restore', { ids });
    emitCrmSync(CRM_EVENTS.LEADS_CHANGED, { action: 'restore', ids });
    emitCrmSync(CRM_EVENTS.KPIS_CHANGED);
    return res;
  },
  purgeFromBin: (ids) => api.post('/leads/bin/purge', { ids }),
  logCall: async (id, data) => {
    const res = await api.post(`/leads/${id}/call`, data);
    emitCrmSync(CRM_EVENTS.LEADS_CHANGED, { action: 'logCall', id });
    emitCrmSync(CRM_EVENTS.KPIS_CHANGED);
    return res;
  },
  addNote: async (id, data) => {
    const res = await api.post(`/leads/${id}/note`, data);
    emitCrmSync(CRM_EVENTS.LEADS_CHANGED, { action: 'note', id });
    return res;
  },
  updateStatus: async (id, data) => {
    const res = await api.put(`/leads/${id}/status`, data);
    emitCrmSync(CRM_EVENTS.LEADS_CHANGED, { action: 'updateStatus', id, status: data?.status });
    emitCrmSync(CRM_EVENTS.KPIS_CHANGED);
    return res;
  },
  exportCSV: (params) => api.get('/leads/export', { params, responseType: 'blob' }),
  // Send push notification to caller's mobile app
  initiateCall: (leadId, callerId) => api.post(`/leads/${leadId}/initiate-call`, { callerId }),
  // Transfer leads from one caller to another
  transferLeads: async (data) => {
    const res = await api.post('/leads/transfer', data);
    emitCrmSync(CRM_EVENTS.LEADS_CHANGED, { action: 'transfer' });
    emitCrmSync(CRM_EVENTS.KPIS_CHANGED);
    return res;
  },
  // Get leads by caller
  getByCallerAll: (callerId) => api.get(`/leads/by-caller/${callerId}`),
  // Delete specific activity/call note from a lead (Admin Only)
  deleteActivity: (leadId, activityId) => api.delete(`/leads/${leadId}/activities/${activityId}`),
};

export const followupsAPI = {
  getAll: (params) => api.get('/followups', { params }),
  getByUser: (userId, params) => api.get(`/followups/user/${userId}`, { params }),
  create: (data) => api.post('/followups', data),
  update: (id, data) => api.put(`/followups/${id}`, data),
  delete: (id) => api.delete(`/followups/${id}`),
  import: (formData) => api.post('/followups/import', formData),
};

export const todosAPI = {
  getAll: (params) => api.get('/todos', { params }),
  getByUser: (userId, params) => api.get(`/todos/user/${userId}`, { params }),
  getStats: () => api.get('/todos/stats'),
  getOne: (id) => api.get(`/todos/${id}`),
  create: (data) => api.post('/todos', data),
  update: (id, data) => api.put(`/todos/${id}`, data),
  delete: (id) => api.delete(`/todos/${id}`),
  updateStatus: (id, status) => api.patch(`/todos/${id}/status`, { status }),
  assign: (id, assignedTo) => api.patch(`/todos/${id}/assign`, { assignedTo }),
  addChecklist: (id, title) => api.post(`/todos/${id}/checklist`, { title }),
  toggleChecklist: (id, itemId) => api.patch(`/todos/${id}/checklist/${itemId}`),
  deleteChecklist: (id, itemId) => api.delete(`/todos/${id}/checklist/${itemId}`),
  addComment: (id, text) => api.post(`/todos/${id}/comments`, { text }),
  addAttachment: (id, data) => api.post(`/todos/${id}/attachments`, data),
};


export const campaignsAPI = {
  getAll: () => api.get('/campaigns'),
  getOne: (id) => api.get(`/campaigns/${id}`),
  create: (data) => api.post('/campaigns', data),
  update: (id, data) => api.put(`/campaigns/${id}`, data),
  delete: (id) => api.delete(`/campaigns/${id}`),
  addLeads: (id, payload) => {
    if (Array.isArray(payload)) {
      return api.post(`/campaigns/${id}/add-leads`, { leadIds: payload });
    }
    return api.post(`/campaigns/${id}/add-leads`, payload);
  },
  removeLead: (id, leadId) => api.delete(`/campaigns/${id}/remove-lead/${leadId}`),
  // ====================== NEW (AI Telecaller upgrade) ======================
  aiStart: (id, config) => api.post(`/campaigns/${id}/ai-start`, config),
  aiPause: (id) => api.post(`/campaigns/${id}/ai-pause`),
  aiStatus: (id) => api.get(`/campaigns/${id}/ai-status`),
};

export const reportsAPI = {
  leaderboard: (params) => api.get('/reports/leaderboard', { params }),
  getLeaderboard: (params) => api.get('/reports/leaderboard', { params }),
  callsSummary: () => api.get('/reports/calls-summary'),
  callsTrend: (params) => api.get('/reports/calls-trend', { params }),
  // Used by the Reports page (were missing, so its call cards always showed 0).
  summary: () => api.get('/reports/calls-summary'),
  leadStatus: () => api.get('/reports/calls-summary')
    .then((res) => ({ ...res, data: { breakdown: res.data?.statusBreakdown || [] } })),
  callsList: () => api.get('/reports/calls-list'),
  adminAnalysis: () => api.get('/reports/admin-analysis'),
  getAdminAnalysis: () => api.get('/reports/admin-analysis'),
  userAnalysis: (userId) => api.get(`/reports/user-analysis/${userId}`),
  getUserAnalysis: (userId) => api.get(`/reports/user-analysis/${userId}`),
  leadView: (params) => api.get('/reports/lead-view', { params }),
  leadViewFilters: () => api.get('/reports/lead-view-filters'),
  getEmployeesLiveActivity: () => api.get('/reports/employees-live-activity'),
  getEmployeeCallRecords: (userId, params) => api.get(`/reports/employee-call-records/${userId}`, { params }),
};


export const usersAPI = {
  getAll: () => api.get('/users'),
  getById: (id) => api.get(`/users/${id}`),
  getApprovals: () => api.get('/users/approvals'),
  updateApprovalStatus: (id, data) => api.put(`/users/${id}/approval-status`, data),
  getPreferences: () => api.get('/users/preferences'),
  updatePreferences: (data) => api.put('/users/preferences', data),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
  getLeaderboard: (params) => api.get('/reports/leaderboard', { params }),
  saveFcmToken: () => Promise.resolve({ data: { message: 'FCM disabled' } }),
};

export const coursesAPI = {
  getAll: () => api.get('/courses'),
  getOne: (id) => api.get(`/courses/${id}`),
  create: (data) => api.post('/courses', data),
  update: (id, data) => api.put(`/courses/${id}`, data),
  delete: (id) => api.delete(`/courses/${id}`),
};

export const blocklistAPI = {
  getAll: (params) => api.get('/blocklist', { params }),
  add: (data) => api.post('/blocklist', data),
  remove: (id) => api.delete(`/blocklist/${id}`),
  removeByPhone: (phone) => api.delete(`/blocklist/phone/${phone}`),
  check: (phone) => api.get(`/blocklist/check/${phone}`),
};

export const messageTemplatesAPI = {
  getAll: (params) => api.get('/message-templates', { params }),
  create: (data) => api.post('/message-templates', data),
  update: (id, data) => api.put(`/message-templates/${id}`, data),
  delete: (id) => api.delete(`/message-templates/${id}`),
};

// ── Email Campaign (Message Templates → Email → Create Email Campaign) ───────
export const departmentsAPI = {
  getAll: () => api.get('/departments'),
  create: (data) => api.post('/departments', data),
  update: (id, data) => api.put(`/departments/${id}`, data),
  delete: (id) => api.delete(`/departments/${id}`),
};

export const emailCampaignsAPI = {
  previewRecipients: (campaignIds) => api.post('/email-campaigns/preview-recipients', { campaignIds }),
  send: (data) => api.post('/email-campaigns/send', data),
  getAll: () => api.get('/email-campaigns'),
  getOne: (id) => api.get(`/email-campaigns/${id}`),
  delete: (id) => api.delete(`/email-campaigns/${id}`),
};

// ── WhatsApp Campaign (Marketing → WhatsApp Campaign) ─────────────────────────
export const whatsappCampaignsAPI = {
  getAll: (params) => api.get('/whatsapp-campaigns', { params }),
  getOne: (id) => api.get(`/whatsapp-campaigns/${id}`),
  upload: (formData) => api.post('/whatsapp-campaigns/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  update: (id, data) => api.put(`/whatsapp-campaigns/${id}`, data),
  delete: (id) => api.delete(`/whatsapp-campaigns/${id}`),
  addContact: (id, data) => api.post(`/whatsapp-campaigns/${id}/contacts`, data),
  deleteContact: (id, contactId) => api.delete(`/whatsapp-campaigns/${id}/contacts/${contactId}`),
  send: (id) => api.post(`/whatsapp-campaigns/${id}/send`),
  downloadTemplate: () => api.get('/whatsapp-campaigns/template', { responseType: 'blob' }),
  exportAudience: (id) => api.get(`/whatsapp-campaigns/${id}/export`, { responseType: 'blob' }),
};

export const metaLeadsAPI = {
  getAll: (params) => api.get('/meta-leads', { params }),
  getOne: (id) => api.get(`/meta-leads/${id}`),
  getCampaigns: () => api.get('/meta-leads/campaigns'),
  getAssignments: () => api.get('/meta-leads/assignments'),
  saveAssignments: (data) => api.post('/meta-leads/assignments', data),
  ingest: (data) => api.post('/meta-leads', data),
  create: (data) => api.post('/meta-leads', data),
  convert: (id) => api.post(`/meta-leads/${id}/convert`),
  update: (id, data) => api.patch(`/meta-leads/${id}`, data),
  delete: (id) => api.delete(`/meta-leads/${id}`),
  deleteCampaign: (campaign) => api.delete(`/meta-leads/campaign/${encodeURIComponent(campaign)}`),
  triggerSync: () => api.post('/meta-leads/sync'),
  getSyncStatus: () => api.get('/meta-leads/sync-status'),
  clearAll: () => api.delete('/meta-leads/clear-all'),
  deleteCallNote: (id, noteId) => api.delete(`/meta-leads/${id}/call-notes/${noteId}`),
  getMyAssignmentStatus: () => api.get('/meta-leads/my-assignment-status'),
  aiStart: (campaign, config) => api.post(`/meta-leads/campaign/${encodeURIComponent(campaign)}/ai-start`, config),
  aiPause: (campaign) => api.post(`/meta-leads/campaign/${encodeURIComponent(campaign)}/ai-pause`),
  aiStatus: (campaign) => api.get(`/meta-leads/campaign/${encodeURIComponent(campaign)}/ai-status`),
  getCallDates: (params) => api.get('/meta-leads/call-dates', { params }),
};

export const contactsAPI = {
  getAll: () => api.get('/contacts'),
  create: (data) => api.post('/contacts', data),
  bulkSave: (data) => api.post('/contacts/save', data),
  update: (id, data) => api.put(`/contacts/${id}`, data),
  delete: (id) => api.delete(`/contacts/${id}`),
  whatsappBlast: (data) => api.post('/contacts/whatsapp-blast', data),
  sendSingleWhatsapp: (data) => api.post('/contacts/send-single-whatsapp', data),
};

export const demoBookingsAPI = {
  // Public — landing page "Book a Free Demo" form
  create: (data) => api.post('/demo-bookings', data),
  // Admin — review console
  getAll: (params) => api.get('/demo-bookings', { params }),
  getStats: () => api.get('/demo-bookings/stats'),
  updateStatus: (id, status) => api.patch(`/demo-bookings/${id}/status`, { status }),
  update: (id, data) => api.patch(`/demo-bookings/${id}`, data),
  remove: (id) => api.delete(`/demo-bookings/${id}`),
};

export const emailBlastAPI = {
  getTemplates: () => api.get('/email/templates'),
  createTemplate: (data) => api.post('/email/templates', data),
  updateTemplate: (id, data) => api.put(`/email/templates/${id}`, data),
  deleteTemplate: (id) => api.delete(`/email/templates/${id}`),
  uploadImage: (image, folder) => api.post('/email/upload-image', { image, folder }),
  triggerBulkBlast: (data) => api.post('/email/bulk-blast', data),
};

export const bulkImportAPI = {
  preview: (formData) => api.post('/bulk-import/preview', formData),
  import: (formData) => api.post('/bulk-import/import', formData),
  assign: (data) => api.post('/bulk-import/assign', data),
  downloadTemplate: () => api.get('/bulk-import/template', { responseType: 'blob' }),
};

export const integrationsAPI = {
  getAll: () => api.get('/integrations'),
  getCatalog: () => api.get('/integrations/catalog'),
  getOne: (id) => api.get(`/integrations/${id}`),
  create: (data) => api.post('/integrations', data),
  update: (id, data) => api.put(`/integrations/${id}`, data),
  remove: (id) => api.delete(`/integrations/${id}`),
  getLeads: (id, params) => api.get(`/integrations/${id}/leads`, { params }),
  testWebhook: (id) => api.post(`/integrations/${id}/test-webhook`),
  getSheetColumns: (id, sheetId, range, gid) => api.get(`/integrations/${id}/sheets/columns`, { params: { sheetId, range, gid } }),
  importSheets: (id, sheetId) => api.post(`/integrations/${id}/sheets/import`, { sheetId }),


  // WhatsApp
  sendWhatsApp: (id, data) => api.post(`/integrations/${id}/whatsapp/send`, data),
  sendWhatsAppTemplate: (id, data) => api.post(`/integrations/${id}/whatsapp/send-template`, data),
  getWhatsAppTemplates: (id) => api.get(`/integrations/${id}/whatsapp/templates`),


  // Knowlarity / CallerDesk / Maqsam
  getAgents: (id, type) => api.get(`/integrations/${id}/${type}/agents`),
  getCallLogs: (id, type, params) => api.get(`/integrations/${id}/${type}/call-logs`, { params }),
  makeCall: (id, type, data) => api.post(`/integrations/${id}/${type}/call`, data),
};

export const notificationsAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
};

export const accessTokensAPI = {
  getAll: () => api.get('/access-tokens'),
  create: (data) => api.post('/access-tokens', data),
  revoke: (id) => api.patch(`/access-tokens/${id}/revoke`),
  delete: (id) => api.delete(`/access-tokens/${id}`),
};

export const mcpAPI = {
  status: () => api.get('/mcp/status'),
  requestAccess: (provider) => api.post('/mcp/request-access', { provider }),
  connect: (id) => api.post(`/mcp/${id}/connect`),
  approve: (id) => api.patch(`/mcp/${id}/approve`),
  revoke: (id) => api.patch(`/mcp/${id}/revoke`),
};

export const callIqAPI = {
  templates: () => api.get('/call-iq-agents/templates'),
  getAll: () => api.get('/call-iq-agents'),
  getOne: (id) => api.get(`/call-iq-agents/${id}`),
  create: (data) => api.post('/call-iq-agents', data),
  update: (id, data) => api.put(`/call-iq-agents/${id}`, data),
  delete: (id) => api.delete(`/call-iq-agents/${id}`),
  run: (id, data) => api.post(`/call-iq-agents/${id}/run`, data),
  getAudits: (id) => api.get(`/call-iq-agents/${id}/audits`),
  getByRecording: (recordingId) => api.get(`/call-iq-agents/by-recording/${recordingId}`),
};

// ── Workspace Settings ────────────────────────────────────────────────────────
export const leadFieldsAPI = {
  getAll: (params) => api.get('/lead-fields', { params }),
  create: (data) => api.post('/lead-fields', data),
  update: (id, data) => api.put(`/lead-fields/${id}`, data),
  toggleHide: (id, hidden) => api.patch(`/lead-fields/${id}/hide`, { hidden }),
  delete: (id) => api.delete(`/lead-fields/${id}`),
  reorder: (orderedIds) => api.put('/lead-fields/reorder', { orderedIds }),
};

export const leadStagesAPI = {
  get: () => api.get('/lead-stages'),
  addStatus: (data) => api.post('/lead-stages/statuses', data),
  updateStatus: (id, data) => api.put(`/lead-stages/statuses/${id}`, data),
  setDefault: (id) => api.patch(`/lead-stages/statuses/${id}/default`),
  archiveStatus: (id, archived) => api.patch(`/lead-stages/statuses/${id}/archive`, { archived }),
  deleteStatus: (id) => api.delete(`/lead-stages/statuses/${id}`),
  reorder: (data) => api.put('/lead-stages/reorder', data),
  addLostReason: (name) => api.post('/lead-stages/lost-reasons', { name }),
  updateLostReason: (id, name) => api.put(`/lead-stages/lost-reasons/${id}`, { name }),
  deleteLostReason: (id) => api.delete(`/lead-stages/lost-reasons/${id}`),
};

export const callFeedbackAPI = {
  get: () => api.get('/call-feedback'),
  updateMinDuration: (minConnectedDuration) => api.put('/call-feedback/min-duration', { minConnectedDuration }),
  addStatus: (name) => api.post('/call-feedback/statuses', { name }),
  updateStatus: (id, name) => api.put(`/call-feedback/statuses/${id}`, { name }),
  setDefault: (id) => api.patch(`/call-feedback/statuses/${id}/default`),
  archiveStatus: (id, archived) => api.patch(`/call-feedback/statuses/${id}/archive`, { archived }),
  deleteStatus: (id) => api.delete(`/call-feedback/statuses/${id}`),
  reorder: (orderedIds) => api.put('/call-feedback/reorder', { orderedIds }),
};

export const customActionsAPI = {
  getAll: (status) => api.get('/custom-actions', { params: { status } }),
  getOne: (id) => api.get(`/custom-actions/${id}`),
  create: (data) => api.post('/custom-actions', data),
  update: (id, data) => api.put(`/custom-actions/${id}`, data),
  archive: (id) => api.patch(`/custom-actions/${id}/archive`),
  delete: (id) => api.delete(`/custom-actions/${id}`),
};

export const workspacePreferencesAPI = {
  get: () => api.get('/workspace-preferences'),
  update: (data) => api.put('/workspace-preferences', data),
};

export const permissionTemplatesAPI = {
  getAll: (filter) => api.get('/permission-templates', { params: filter ? { filter } : {} }),
  getOne: (id) => api.get(`/permission-templates/${id}`),
  create: (data) => api.post('/permission-templates', data),
  update: (id, data) => api.put(`/permission-templates/${id}`, data),
  delete: (id) => api.delete(`/permission-templates/${id}`),
};



export const recordingsAPI = {
  getMy: (params = {}) => api.get('/recordings/my', { params }),
  getAll: (paramsOrUserId = {}) => {
    const params = typeof paramsOrUserId === 'object' && paramsOrUserId !== null
      ? paramsOrUserId
      : (paramsOrUserId ? { userId: paramsOrUserId } : {});
    return api.get('/recordings', { params });
  },
  getAnalyticsSummary: (params = {}) => api.get('/recordings/analytics-summary', { params }),
  getCalendarActivity: (params = {}) => api.get('/recordings/calendar-activity', { params }),
  updateDuration: (id, duration) => api.patch(`/recordings/${id}/duration`, { duration }),
  bulkDelete: (payload) => api.post('/recordings/bulk-delete', payload),
  upload: (formData) => api.post('/recordings', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id, data) => api.put(`/recordings/${id}`, data),
  delete: (id) => api.delete(`/recordings/${id}`),
  transcribe: (id, force) => api.post(`/recordings/${id}/transcribe`, { force: !!force }),
  linkLead: (id, payload) => api.post(`/recordings/${id}/link-lead`, typeof payload === 'object' && payload !== null ? payload : { leadId: payload }),
  rematchLeads: () => api.post('/recordings/rematch'),
};

export const audioConversationsAPI = {
  ...recordingsAPI,
  delete: (id) => api.delete(`/audio-conversations/${id}`),
};

export const billingAPI = {
  getInfo: () => api.get('/billing/info'),
  addInfo: (data) => api.post('/billing/info', data),
  getTransactions: (params) => api.get('/billing/transactions', { params }),
  getLicenses: () => api.get('/billing/licenses'),
  buyLicense: (data) => api.post('/billing/buy', data),
};

export const payslipsAPI = {
  getAll: (params) => api.get('/payslips', { params }),
  getOne: (id) => api.get(`/payslips/${id}`),
  calculate: (data) => api.post('/payslips/calculate', data),
  create: (data) => api.post('/payslips', data),
  bulkCreate: (data) => api.post('/payslips/bulk', data),
  update: (id, data) => api.put(`/payslips/${id}`, data),
  delete: (id) => api.delete(`/payslips/${id}`),
};

export const invoicesAPI = {
  getAll: (params) => api.get('/invoices', { params }),
  getOne: (id) => api.get(`/invoices/${id}`),
  create: (data) => api.post('/invoices', data),
  bulkCreate: (data) => api.post('/invoices/bulk', data),
  update: (id, data) => api.put(`/invoices/${id}`, data),
  delete: (id) => api.delete(`/invoices/${id}`),
};

export const trackingAPI = {
  getConfig: () => api.get('/tracking/config'),
  getEmployees: () => api.get('/tracking/employees'),
  getHistory: (employeeId, params) => api.get(`/tracking/employees/${employeeId}/history`, { params }),
  getStatus: () => api.get('/tracking/status'),
  startTracking: (data) => api.post('/tracking/start', data),
  stopTracking: () => api.post('/tracking/stop'),
  pingLocation: (data) => api.post('/tracking/ping', data),
  devSimulate: (data) => api.post('/tracking/dev-simulate', data),
};

export const attendanceAPI = {
  start: async (data) => {
    const res = await api.post('/attendance/start', data);
    emitCrmSync(CRM_EVENTS.ATTENDANCE_CHANGED, { action: 'start' });
    emitCrmSync(CRM_EVENTS.KPIS_CHANGED);
    return res;
  },
  stop: async (data) => {
    const res = await api.post('/attendance/stop', data);
    emitCrmSync(CRM_EVENTS.ATTENDANCE_CHANGED, { action: 'stop' });
    emitCrmSync(CRM_EVENTS.KPIS_CHANGED);
    return res;
  },
  startBreak: async (data) => {
    const res = await api.post('/attendance/break/start', data);
    emitCrmSync(CRM_EVENTS.ATTENDANCE_CHANGED, { action: 'startBreak' });
    return res;
  },
  resumeBreak: async (data) => {
    const res = await api.post('/attendance/break/resume', data);
    emitCrmSync(CRM_EVENTS.ATTENDANCE_CHANGED, { action: 'resumeBreak' });
    return res;
  },
  getCurrentStatus: () => api.get('/attendance/current'),
  getSummary: (params) => api.get('/attendance/summary', { params }),
  getRecords: (params) => api.get('/attendance/records', { params }),
  getEmployeeHistory: (employeeId, params) => api.get(`/attendance/employee/${employeeId}/history`, { params }),
  exportCSV: (params) => api.get('/attendance/export', { params, responseType: 'blob' }),
};

export const digitalCalendarAPI = {
  getAll: (params) => api.get('/marketing/digital-calendar', { params }),
  getStats: (params) => api.get('/marketing/digital-calendar/stats', { params }),
  getEmployees: () => api.get('/marketing/digital-calendar/employees'),
  getOne: (id) => api.get(`/marketing/digital-calendar/${id}`),
  create: async (data) => {
    const res = await api.post('/marketing/digital-calendar', data);
    emitCrmSync(CRM_EVENTS.DIGITAL_CALENDAR_CHANGED, { action: 'create' });
    return res;
  },
  update: async (id, data) => {
    const res = await api.put(`/marketing/digital-calendar/${id}`, data);
    emitCrmSync(CRM_EVENTS.DIGITAL_CALENDAR_CHANGED, { action: 'update', id });
    return res;
  },
  approve: async (id, subIndex = null) => {
    const res = await api.patch(`/marketing/digital-calendar/${id}/approve`, { subIndex });
    emitCrmSync(CRM_EVENTS.DIGITAL_CALENDAR_CHANGED, { action: 'approve', id });
    return res;
  },
  complete: async (id, subIndex = null, times = null) => {
    const payload = { subIndex };
    if (times && typeof times === 'object') {
      payload.times = times;
      Object.assign(payload, times);
    }
    const res = await api.patch(`/marketing/digital-calendar/${id}/complete`, payload);
    emitCrmSync(CRM_EVENTS.DIGITAL_CALENDAR_CHANGED, { action: 'complete', id });
    return res;
  },
  delete: async (id) => {
    const res = await api.delete(`/marketing/digital-calendar/${id}`);
    emitCrmSync(CRM_EVENTS.DIGITAL_CALENDAR_CHANGED, { action: 'delete', id });
    return res;
  },
  updateTimes: async (id, subIndex = null, times = {}) => {
    const payload = { subIndex, times };
    if (times && typeof times === 'object') {
      Object.assign(payload, times);
    }
    const res = await api.patch(`/marketing/digital-calendar/${id}/times`, payload);
    emitCrmSync(CRM_EVENTS.DIGITAL_CALENDAR_CHANGED, { action: 'updateTimes', id });
    return res;
  },
  getGoogleConfig: () => api.get('/marketing/digital-calendar/google/config'),
  getGoogleEvents: (params) => api.get('/marketing/digital-calendar/google/events', { params }),
  importGoogleEvent: async (data) => {
    const res = await api.post('/marketing/digital-calendar/google/import-event', data);
    emitCrmSync(CRM_EVENTS.DIGITAL_CALENDAR_CHANGED, { action: 'import' });
    return res;
  },
};

export const dailyActivityAPI = {
  getCalendar: (params) => api.get('/daily-activities/calendar', { params }),
  getByDate: (params) => api.get('/daily-activities', { params }),
  saveDraft: async (data) => {
    const res = await api.post('/daily-activities', data);
    emitCrmSync(CRM_EVENTS.DAILY_ACTIVITY_CHANGED, { action: 'saveDraft' });
    return res;
  },
  submitActivity: async (id, data) => {
    const res = await api.post(`/daily-activities/${id}/submit`, data);
    emitCrmSync(CRM_EVENTS.DAILY_ACTIVITY_CHANGED, { action: 'submit', id });
    emitCrmSync(CRM_EVENTS.KPIS_CHANGED);
    return res;
  },
  getHistory: (params) => api.get('/daily-activities/history', { params }),
  getFollowUps: () => api.get('/daily-activities/follow-ups'),
  getAdminOverview: (params) => api.get('/daily-activities/admin/overview', { params }),
  getOne: (id) => api.get(`/daily-activities/${id}`),
  reviewActivity: async (id, data) => {
    const res = await api.patch(`/daily-activities/${id}/review`, data);
    emitCrmSync(CRM_EVENTS.DAILY_ACTIVITY_CHANGED, { action: 'review', id });
    return res;
  },
};

export const dailyActivityScheduleAPI = {
  getAll: (params) => api.get('/daily-activity-schedules', { params }),
  getMySchedule: () => api.get('/daily-activity-schedules/me'),
  getStaging: () => api.get('/daily-activity-schedules/staging'),
  confirmStaging: (key, data) => api.post(`/daily-activity-schedules/staging/${key}/confirm`, data),
  getOne: (employeeId) => api.get(`/daily-activity-schedules/${employeeId}`),
  create: (data) => api.post('/daily-activity-schedules', data),
  update: (id, data) => api.put(`/daily-activity-schedules/${id}`, data),
  archive: (id) => api.patch(`/daily-activity-schedules/${id}/archive`),
  restore: (id) => api.patch(`/daily-activity-schedules/${id}/restore`),
  publish: (id) => api.patch(`/daily-activity-schedules/${id}/publish`),
  getAuditHistory: (id) => api.get(`/daily-activity-schedules/${id}/audit-history`),
  delete: (id) => api.delete(`/daily-activity-schedules/${id}`)
};


export const performanceAPI = {
  getComplianceToday: (params) => api.get('/performance/compliance/today', { params }),
  getMyComplianceStatus: () => api.get('/performance/compliance/my-status'),
  runMorningSweep: (data) => api.post('/performance/compliance/run-morning-sweep', data),
  getOverview: (params) => api.get('/performance/overview', { params }),
  getRoster: (params) => api.get('/performance/roster', { params }),
  overrideScore: (id, data) => api.post(`/performance/override/${id}`, data),
  getTickets: (params) => api.get('/performance/tickets', { params }),
  getTicketInsights: (params) => api.get('/performance/tickets/insights', { params }),
  getTicketSummary: (params) => api.get('/performance/tickets/summary', { params }),
  getTicketManagers: () => api.get('/performance/tickets/managers'),
  getEmployeeHistory: (empId, params) => api.get(`/performance/tickets/employee-history/${empId}`, { params }),
  getAnalyticsOverview: (params) => api.get('/performance/tickets/analytics/overview', { params }),
  getTicket: (id) => api.get(`/performance/tickets/${id}`),
  acknowledgeTicket: (id, data) => api.post(`/performance/tickets/${id}/acknowledge`, data),
  explainTicket: (id, data) => api.post(`/performance/tickets/${id}/explain`, data),
  addTicketRemarks: (id, data) => api.post(`/performance/tickets/${id}/remarks`, data),
  assignTicket: (id, data) => api.post(`/performance/tickets/${id}/assign`, data),
  resolveTicket: (id, data) => api.post(`/performance/tickets/${id}/resolve`, data),
  overrideTicket: (id, data) => api.post(`/performance/tickets/${id}/override`, data),
  escalateTicket: (id, data) => api.post(`/performance/tickets/${id}/escalate`, data),
};

export default api;
