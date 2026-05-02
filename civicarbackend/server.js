/**
 * ═══════════════════════════════════════════════════════════════
 *  CivicAR — Backend Server
 *  Node.js + Express
 *
 *  API Endpoints:
 *    POST /api/complaints       → Submit a civic issue
 *    GET  /api/complaints       → List all complaints (admin)
 *    GET  /api/complaints/:id   → Get one complaint by ticket
 *    PATCH /api/complaints/:id  → Update complaint status (admin)
 *    POST /api/chat             → AI chatbot (proxies Anthropic)
 *    POST /api/alerts/subscribe → Subscribe to ward alerts
 *    GET  /api/stats            → Dashboard stats
 * ═══════════════════════════════════════════════════════════════
 */

require('dotenv').config();

const express  = require('express');
const cors     = require('cors');
const multer   = require('multer');
const path     = require('path');
const fs       = require('fs');
const { v4: uuidv4 } = require('uuid');

const app  = express();
const PORT = process.env.PORT || 3000;

// ─── MIDDLEWARE ────────────────────────────────────────────────
app.use(cors());                          // Allow cross-origin (dev)
app.use(express.json({ limit: '10mb' })); // Parse JSON bodies (photos come as filenames, not base64)
app.use(express.urlencoded({ extended: true }));

// Serve the frontend HTML from the same folder (optional)
app.use(express.static(path.join(__dirname, 'public')));

// ─── IN-MEMORY DATABASE ────────────────────────────────────────
// For production, replace this with PostgreSQL / MongoDB
// Structure: Map<ticket_num, complaint_object>
const complaints = new Map();
const subscribers = [];   // alert subscriptions

// ─── HELPERS ──────────────────────────────────────────────────
/**
 * Generate a ticket number like  CIV-2026-AB12
 */
function generateTicket() {
  const year  = new Date().getFullYear();
  const alpha = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const rand2 = () => alpha[Math.floor(Math.random() * alpha.length)];
  const num2  = () => String(Math.floor(Math.random() * 90 + 10));
  return `CIV-${year}-${rand2()}${rand2()}${num2()}`;
}

/**
 * Map issue_type → department for routing
 */
const DEPARTMENT_ROUTER = {
  pothole:      'PWD (Public Works Department)',
  road_damage:  'PWD (Public Works Department)',
  streetlight:  'Electricity Department / LESA',
  electricity:  'Electricity Department / LESA',
  sewage:       'Jal Sansthan – Sewage Division',
  waterlogging: 'Nagar Nigam – Drainage Division',
  garbage:      'Nagar Nigam – Sanitation',
  water_supply: 'Jal Sansthan – Water Supply',
  tree_fallen:  'Nagar Nigam – Horticulture',
  stray_animals:'Animal Husbandry Department',
  encroachment: 'Nagar Nigam – Anti-Encroachment',
  other:        'Nagar Nigam – General Complaints',
};

/**
 * Simulate AI verification (in production, call a real model)
 * Returns { verified: bool, confidence: number, note: string }
 */
function simulateAIVerification(payload) {
  const hasDesc  = payload.description && payload.description.length > 20;
  const hasPhoto = payload.photos && payload.photos.length > 0;
  const confidence = Math.round(
    70 + (hasDesc ? 15 : 0) + (hasPhoto ? 10 : 0) + Math.random() * 5
  );
  return {
    verified:   confidence >= 75,
    confidence: Math.min(confidence, 99),
    note: hasPhoto
      ? 'Photo submitted — high confidence'
      : 'No photo — description-based verification',
  };
}

// ─── ROUTE: POST /api/complaints ──────────────────────────────
/**
 * Submit a new civic complaint.
 *
 * Request body (JSON):
 *   issue_type   string  required  e.g. "pothole"
 *   location     string  required  address text
 *   landmark     string  optional
 *   description  string  optional  free-text description
 *   severity     number  optional  0=low 1=medium 2=high
 *   contact      string  optional  phone or email
 *   photos       array   optional  filenames of uploaded photos
 *   lat          number  optional  GPS latitude
 *   lon          number  optional  GPS longitude
 *   ward         string  optional  ward/zone selection
 *
 * Response (JSON):
 *   { success: true, ticket_num, department, ai_verified, created_at }
 */
app.post('/api/complaints', (req, res) => {
  const { issue_type, location, landmark, description,
          severity, contact, photos, lat, lon, ward } = req.body;

  // ── Validation ──────────────────────────────────
  if (!issue_type) {
    return res.status(400).json({ success: false, error: 'issue_type is required' });
  }
  if (!location || location.trim().length === 0) {
    return res.status(400).json({ success: false, error: 'location is required' });
  }

  // ── Build complaint record ───────────────────────
  const ticket_num  = generateTicket();
  const department  = DEPARTMENT_ROUTER[issue_type] || DEPARTMENT_ROUTER.other;
  const ai          = simulateAIVerification({ description, photos });
  const created_at  = new Date().toISOString();

  const complaint = {
    ticket_num,
    issue_type,
    location:    location.trim(),
    landmark:    landmark  || '',
    description: description || '',
    severity:    severity !== undefined ? Number(severity) : 1,
    contact:     contact  || '',
    photos:      Array.isArray(photos) ? photos : [],
    lat:         lat  || null,
    lon:         lon  || null,
    ward:        ward || '',
    department,
    ai_verified:   ai.verified,
    ai_confidence: ai.confidence,
    ai_note:       ai.note,
    status:     'open',        // open | in_progress | resolved | closed
    status_history: [
      { status: 'open', changed_at: created_at, note: 'Complaint received' }
    ],
    created_at,
    updated_at: created_at,
  };

  complaints.set(ticket_num, complaint);

  console.log(`[NEW] ${ticket_num} | ${issue_type} | ${location} | dept: ${department}`);

  return res.status(201).json({
    success:    true,
    ticket_num,
    department,
    ai_verified:   ai.verified,
    ai_confidence: ai.confidence,
    created_at,
  });
});

// ─── ROUTE: GET /api/complaints ───────────────────────────────
/**
 * List all complaints (admin / dashboard use).
 * Optional query params: status, ward, issue_type
 */
app.get('/api/complaints', (req, res) => {
  let list = Array.from(complaints.values());

  const { status, ward, issue_type } = req.query;
  if (status)     list = list.filter(c => c.status === status);
  if (ward)       list = list.filter(c => c.ward === ward);
  if (issue_type) list = list.filter(c => c.issue_type === issue_type);

  // Sort newest first
  list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  return res.json({ success: true, count: list.length, complaints: list });
});

// ─── ROUTE: GET /api/complaints/:ticket ───────────────────────
/**
 * Get a single complaint by ticket number.
 * Used by the "My Issues" tracker tab.
 */
app.get('/api/complaints/:ticket', (req, res) => {
  const complaint = complaints.get(req.params.ticket.toUpperCase());
  if (!complaint) {
    return res.status(404).json({ success: false, error: 'Ticket not found' });
  }
  return res.json({ success: true, complaint });
});

// ─── ROUTE: PATCH /api/complaints/:ticket ─────────────────────
/**
 * Update a complaint's status (used by admin / department staff).
 *
 * Request body:
 *   status  string  required  new status value
 *   note    string  optional  reason / update note
 */
app.patch('/api/complaints/:ticket', (req, res) => {
  const complaint = complaints.get(req.params.ticket.toUpperCase());
  if (!complaint) {
    return res.status(404).json({ success: false, error: 'Ticket not found' });
  }

  const { status, note } = req.body;
  const valid = ['open', 'in_progress', 'resolved', 'closed'];
  if (!valid.includes(status)) {
    return res.status(400).json({ success: false, error: `status must be one of: ${valid.join(', ')}` });
  }

  const now = new Date().toISOString();
  complaint.status     = status;
  complaint.updated_at = now;
  complaint.status_history.push({ status, changed_at: now, note: note || '' });

  console.log(`[UPDATE] ${complaint.ticket_num} → ${status}`);

  return res.json({ success: true, complaint });
});

// ─── ROUTE: POST /api/chat ────────────────────────────────────
/**
 * Proxy the Anthropic Messages API for the chatbot.
 * The frontend sends: { system, messages }
 * We forward to Anthropic and return the raw response body.
 *
 * Requires: ANTHROPIC_API_KEY in .env
 */
app.post('/api/chat', async (req, res) => {
  const { system, messages } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'messages array is required' });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'ANTHROPIC_API_KEY not configured on server' });
  }

  try {
    const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type':         'application/json',
        'x-api-key':            apiKey,
        'anthropic-version':    '2023-06-01',
      },
      body: JSON.stringify({
        model:      'claude-sonnet-4-20250514',
        max_tokens: 512,
        system:     system || '',
        messages,
      }),
    });

    const data = await anthropicRes.json();

    if (!anthropicRes.ok) {
      console.error('[CHAT ERROR]', data);
      return res.status(anthropicRes.status).json({ error: data.error?.message || 'AI error' });
    }

    return res.json(data);   // Return raw Anthropic response — frontend reads data.content[0].text
  } catch (err) {
    console.error('[CHAT FETCH ERROR]', err.message);
    return res.status(500).json({ error: 'Failed to reach AI service' });
  }
});

// ─── ROUTE: POST /api/alerts/subscribe ───────────────────────
/**
 * Subscribe a phone/email to ward alerts.
 *
 * Request body:
 *   contact  string  required  phone number or email
 *   ward     string  optional  ward name ("All Wards" = all)
 */
app.post('/api/alerts/subscribe', (req, res) => {
  const { contact, ward } = req.body;
  if (!contact) {
    return res.status(400).json({ success: false, error: 'contact is required' });
  }

  // Prevent duplicates
  const exists = subscribers.find(s => s.contact === contact && s.ward === (ward || 'All Wards'));
  if (exists) {
    return res.json({ success: true, message: 'Already subscribed' });
  }

  subscribers.push({
    contact,
    ward:       ward || 'All Wards',
    subscribed_at: new Date().toISOString(),
  });

  console.log(`[SUBSCRIBE] ${contact} → ${ward || 'All Wards'}`);

  return res.json({ success: true, message: 'Subscribed successfully' });
});

// ─── ROUTE: GET /api/stats ────────────────────────────────────
/**
 * Return dashboard stats derived from the complaints store.
 */
app.get('/api/stats', (req, res) => {
  const all  = Array.from(complaints.values());
  const open = all.filter(c => c.status === 'open').length;
  const inProgress = all.filter(c => c.status === 'in_progress').length;
  const resolved   = all.filter(c => c.status === 'resolved' || c.status === 'closed').length;

  // Resolution rate %
  const rate = all.length > 0
    ? Math.round((resolved / all.length) * 100)
    : 0;

  return res.json({
    success: true,
    stats: {
      total:       all.length,
      open,
      in_progress: inProgress,
      resolved,
      resolution_rate: rate,
      ai_verified: all.filter(c => c.ai_verified).length,
    }
  });
});

// ─── 404 HANDLER ──────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

// ─── ERROR HANDLER ────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[ERROR]', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

// ─── START ────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🏙️  CivicAR Backend running on http://localhost:${PORT}`);
  console.log(`   POST /api/complaints     → Submit complaint`);
  console.log(`   GET  /api/complaints     → List all`);
  console.log(`   GET  /api/complaints/:id → Get one`);
  console.log(`   PATCH /api/complaints/:id→ Update status`);
  console.log(`   POST /api/chat           → AI chatbot`);
  console.log(`   POST /api/alerts/subscribe`);
  console.log(`   GET  /api/stats\n`);
});