import { NewsItem, PublicationItem, SampleTracking, TestParameter } from '../types';

const rawBase = (import.meta.env.VITE_PHP_API_URL || '').trim().replace(/\/+$/, '');

// Hanya aktif jika URL backend PHP valid (http/https) diisi di .env lokal
export const PHP_API_URL =
  /^https?:\/\//i.test(rawBase) ? rawBase : '';

export const isPhpApiEnabled = Boolean(PHP_API_URL);

export type CommodityCategory =
  | 'bbm'
  | 'pelumas'
  | 'gas'
  | 'reservoir'
  | 'korosi'
  | 'lingkungan'
  | 'kalibrasi';

export function mapCommodityToCategory(label: string): CommodityCategory {
  const lower = label.toLowerCase();
  if (lower.includes('pelumas') || lower.includes('lubricant')) return 'pelumas';
  if (lower.includes('gas') || lower.includes('lpg')) return 'gas';
  if (lower.includes('batuan') || lower.includes('core') || lower.includes('reservoir')) return 'reservoir';
  if (lower.includes('korosi') || lower.includes('corrosion')) return 'korosi';
  if (lower.includes('kalibrasi') || lower.includes('calibration')) return 'kalibrasi';
  if (lower.includes('lingkungan') || lower.includes('environment')) return 'lingkungan';
  return 'bbm';
}

function normalizeSampleFromPhp(raw: Record<string, unknown>): SampleTracking {
  const paramsRaw = Array.isArray(raw.parameters) ? raw.parameters : [];
  return {
    sampleCode: String(raw.sample_code || ''),
    customerName: String(raw.company_name || ''),
    sampleType: String(raw.sample_type || ''),
    submissionDate: String(raw.submission_date || ''),
    estimatedCompletionDate: String(raw.estimated_done_date || ''),
    currentStep: Number(raw.current_step || 1),
    status: String(raw.status || 'Kaji Ulang') as SampleTracking['status'],
    progressPercent: Number(raw.progress_percent || 0),
    notes: raw.notes ? String(raw.notes) : undefined,
    shuNumber: raw.shu_number ? String(raw.shu_number) : undefined,
    parameters: paramsRaw.map((p) => {
      const item = (p && typeof p === 'object' ? p : {}) as Record<string, unknown>;
      return {
        name: String(item.name || ''),
        method: String(item.method || ''),
        result: String(item.result || ''),
        spec: String(item.spec || ''),
        status: (String(item.status || 'Pending') as 'Pending' | 'In Progress' | 'Completed'),
      };
    }),
  };
}

export async function fetchPhpTariffs(): Promise<TestParameter[]> {
  if (!isPhpApiEnabled) return [];
  const res = await fetch(`${PHP_API_URL}/tariffs.php`);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const json = await res.json();
  if (!json?.ok || !Array.isArray(json.data)) {
    throw new Error(json?.error || 'Format data tarif tidak valid.');
  }
  return json.data.map((row: Record<string, unknown>) => ({
    id: String(row.parameter_id || ''),
    name: String(row.parameter_name || ''),
    method: String(row.method || ''),
    price: Number(row.price || 0),
    unit: String(row.unit || 'Sampel'),
    durationDays: Number(row.duration_days || 1),
    category: String(row.category || 'bbm') as TestParameter['category'],
  }));
}

export async function fetchPhpSampleByCode(code: string): Promise<SampleTracking | null> {
  if (!isPhpApiEnabled) return null;
  const clean = code.trim().toUpperCase();
  if (!/^LMG-[A-Z0-9-]{2,28}$/.test(clean)) return null;

  const res = await fetch(`${PHP_API_URL}/samples.php?code=${encodeURIComponent(clean)}`);
  if (res.status === 404) return null;
  if (!res.ok) return null;
  const json = await res.json();
  if (!json?.ok || !json.data) return null;
  return normalizeSampleFromPhp(json.data as Record<string, unknown>);
}

export async function createPhpSample(input: {
  companyName: string;
  sampleType: string;
  commodityLabel: string;
  contactEmail: string;
  phoneNumber?: string;
  notes?: string;
}): Promise<SampleTracking> {
  const res = await fetch(`${PHP_API_URL}/samples.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      company_name: input.companyName,
      sample_type: input.sampleType,
      commodity_category: mapCommodityToCategory(input.commodityLabel),
      contact_email: input.contactEmail,
      phone_number: input.phoneNumber || '',
      notes: input.notes || '',
    }),
  });
  const json = await res.json();
  if (!res.ok || !json?.ok) {
    throw new Error(json?.error || 'Gagal menyimpan sampel ke MySQL.');
  }

  return {
    sampleCode: String(json.sample_code),
    customerName: input.companyName,
    sampleType: input.sampleType,
    submissionDate: String(json.submission_date),
    estimatedCompletionDate: String(json.estimated_done_date),
    currentStep: Number(json.current_step || 2),
    status: String(json.status || 'Kaji Ulang') as SampleTracking['status'],
    progressPercent: Number(json.progress_percent || 30),
    notes:
      input.notes ||
      'Permohonan berhasil didaftarkan secara online melalui PILT (tersimpan di MySQL).',
    parameters: [
      {
        name: 'Verifikasi Fisik & Segel Sampel',
        method: 'Prosedur PILT',
        result: 'Terverifikasi Lengkap',
        spec: 'Sesuai SNI/ASTM',
        status: 'Completed',
      },
      {
        name: 'Penjadwalan Alat Uji Laboratorium',
        method: 'Manajemen Lab',
        result: 'Dalam Antrean',
        spec: 'Kaji Ulang Teknis',
        status: 'In Progress',
      },
    ],
  };
}

export async function submitPhpConsultationMessage(input: {
  name: string;
  email: string;
  message: string;
  website?: string;
}): Promise<{ id: string; ticketCode: string; status: 'Baru' | 'Diproses' | 'Selesai' }> {
  const res = await fetch(`${PHP_API_URL}/messages.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sender_name: input.name,
      sender_email: input.email,
      message_body: input.message,
      website: input.website || '',
    }),
  });
  const json = await res.json();
  if (!res.ok || !json?.ok) {
    throw new Error(json?.error || 'Gagal mengirim pesan ke MySQL.');
  }
  return {
    id: String(json.id),
    ticketCode: json.ticket_code ? String(json.ticket_code) : '',
    status: 'Baru',
  };
}

export interface PhpMessageLookupResult {
  ticketCode: string;
  senderName: string;
  messageBody: string;
  status: 'Baru' | 'Diproses' | 'Selesai';
  submittedAt: string;
  adminReply: string | null;
  repliedAt: string | null;
  repliedBy: string | null;
}

export async function fetchPhpMessageByTicket(
  ticketCode: string,
  email: string
): Promise<PhpMessageLookupResult> {
  const res = await fetch(
    `${PHP_API_URL}/messages.php?ticket=${encodeURIComponent(ticketCode.trim().toUpperCase())}&email=${encodeURIComponent(email.trim().toLowerCase())}`
  );
  const json = await res.json();
  if (!res.ok || !json?.ok || !json.data) {
    throw new Error(json?.error || 'Pesan tidak ditemukan.');
  }
  const row = json.data as Record<string, unknown>;
  return {
    ticketCode: String(row.ticket_code || ticketCode.trim().toUpperCase()),
    senderName: String(row.sender_name || ''),
    messageBody: String(row.message_body || ''),
    status: String(row.status || 'Baru') as PhpMessageLookupResult['status'],
    submittedAt: String(row.submitted_at || ''),
    adminReply: row.admin_reply ? String(row.admin_reply) : null,
    repliedAt: row.replied_at ? String(row.replied_at) : null,
    repliedBy: row.replied_by ? String(row.replied_by) : null,
  };
}

export async function savePhpQuotation(input: {
  parameterIds: string[];
  sampleQuantity: number;
}): Promise<{
  id: string;
  quotationNumber: string;
  totalAmount: number;
  estimatedDays: number;
}> {
  const res = await fetch(`${PHP_API_URL}/quotations.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      parameter_ids: input.parameterIds,
      sample_quantity: input.sampleQuantity,
    }),
  });
  const json = await res.json();
  if (!res.ok || !json?.ok) {
    throw new Error(json?.error || 'Gagal menyimpan simulasi tarif ke MySQL.');
  }
  return {
    id: String(json.id),
    quotationNumber: String(json.quotation_number),
    totalAmount: Number(json.total_amount),
    estimatedDays: Number(json.estimated_days),
  };
}

export interface PhpAdminMessage {
  id: string;
  ticketCode?: string;
  senderName: string;
  senderEmail: string;
  messageBody: string;
  channel: string;
  status: 'Baru' | 'Diproses' | 'Selesai';
  adminReply?: string;
  repliedAt?: string;
  repliedBy?: string;
  submittedAt: string;
}

export interface PhpAdminUser {
  id: number;
  username: string;
  email: string | null;
  fullName: string;
  role: 'admin' | 'editor';
}

export interface PhpAuthStatus {
  hasAdminUsers: boolean;
  adminKeyConfigured: boolean;
  authenticated: boolean;
  user: PhpAdminUser | null;
}

export const COOKIE_SESSION_SENTINEL = '__cookie_session__';

export function isPhpSessionToken(credential: string): boolean {
  return /^lmg_[a-f0-9]{64}$/.test(credential.trim());
}

export function buildAdminHeaders(
  credential: string,
  includeJsonContentType = false
): Record<string, string> {
  const headers: Record<string, string> = {};
  if (includeJsonContentType) {
    headers['Content-Type'] = 'application/json';
  }
  const clean = credential.trim();
  if (clean === '' || clean === COOKIE_SESSION_SENTINEL) {
    return headers;
  }
  if (isPhpSessionToken(clean)) {
    headers['Authorization'] = `Bearer ${clean}`;
  } else {
    headers['X-Admin-Key'] = clean;
  }
  return headers;
}

function normalizeAdminUser(raw: unknown): PhpAdminUser | null {
  if (!raw || typeof raw !== 'object') return null;
  const u = raw as Record<string, unknown>;
  return {
    id: Number(u.id || 0),
    username: String(u.username || ''),
    email: u.email ? String(u.email) : null,
    fullName: String(u.full_name || u.username || 'Admin LEMIGAS'),
    role: String(u.role || 'admin') === 'editor' ? 'editor' : 'admin',
  };
}

export async function fetchPhpAuthStatus(token?: string | null): Promise<PhpAuthStatus> {
  const headers: Record<string, string> = {};
  if (token && isPhpSessionToken(token)) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(`${PHP_API_URL}/auth.php?action=status`, {
    headers,
    credentials: 'include',
  });
  const json = await res.json();
  if (!res.ok || !json?.ok) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
  return {
    hasAdminUsers: Boolean(json.has_admin_users),
    adminKeyConfigured: Boolean(json.admin_key_configured),
    authenticated: Boolean(json.authenticated),
    user: normalizeAdminUser(json.user),
  };
}

export async function setupPhpFirstAdmin(input: {
  username: string;
  fullName: string;
  email?: string;
  password: string;
  adminKey?: string;
}): Promise<{ token: string; expiresAt: string; user: PhpAdminUser }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (input.adminKey?.trim()) {
    headers['X-Admin-Key'] = input.adminKey.trim();
  }
  const res = await fetch(`${PHP_API_URL}/auth.php?action=setup`, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify({
      username: input.username.trim(),
      full_name: input.fullName.trim(),
      email: input.email?.trim() || '',
      password: input.password,
      admin_key: input.adminKey?.trim() || '',
    }),
  });
  const json = await res.json();
  if (!res.ok || !json?.ok || !json.token) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
  const user = normalizeAdminUser(json.user);
  if (!user) throw new Error('Profil admin tidak valid.');
  return {
    token: String(json.token),
    expiresAt: String(json.expires_at || ''),
    user,
  };
}

export async function loginPhpAdmin(
  username: string,
  password: string
): Promise<{ token: string; expiresAt: string; user: PhpAdminUser }> {
  const res = await fetch(`${PHP_API_URL}/auth.php?action=login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      username: username.trim(),
      password,
    }),
  });
  const json = await res.json();
  if (!res.ok || !json?.ok || !json.token) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
  const user = normalizeAdminUser(json.user);
  if (!user) throw new Error('Profil admin tidak valid.');
  return {
    token: String(json.token),
    expiresAt: String(json.expires_at || ''),
    user,
  };
}

export async function logoutPhpAdmin(credential: string): Promise<void> {
  if (!isPhpApiEnabled) return;
  try {
    await fetch(`${PHP_API_URL}/auth.php?action=logout`, {
      method: 'POST',
      headers: buildAdminHeaders(credential),
      credentials: 'include',
    });
  } catch {
    // Ignore network failures on client logout cleanup
  }
}

export async function uploadPhpNewsImage(
  credential: string,
  file: File
): Promise<{ url: string; filename: string }> {
  const formData = new FormData();
  formData.append('image', file);
  const res = await fetch(`${PHP_API_URL}/upload.php`, {
    method: 'POST',
    headers: buildAdminHeaders(credential, false),
    credentials: 'include',
    body: formData,
  });
  const json = await res.json();
  if (!res.ok || !json?.ok || !json.url) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
  return {
    url: String(json.url),
    filename: String(json.filename || ''),
  };
}

export async function fetchPhpAdminSamples(adminKey: string): Promise<SampleTracking[]> {
  const res = await fetch(`${PHP_API_URL}/samples.php`, {
    headers: buildAdminHeaders(adminKey),
    credentials: 'include',
  });
  const json = await res.json();
  if (!res.ok || !json?.ok || !Array.isArray(json.data)) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
  return json.data.map((row: Record<string, unknown>) =>
    normalizeSampleFromPhp(row)
  );
}

export async function updatePhpSampleAdmin(
  adminKey: string,
  input: {
    sampleCode: string;
    status: SampleTracking['status'];
    currentStep: number;
    progressPercent: number;
    notes?: string;
    shuNumber?: string;
  }
): Promise<void> {
  const res = await fetch(`${PHP_API_URL}/samples.php`, {
    method: 'PATCH',
    headers: buildAdminHeaders(adminKey, true),
    credentials: 'include',
    body: JSON.stringify({
      sample_code: input.sampleCode,
      status: input.status,
      current_step: input.currentStep,
      progress_percent: input.progressPercent,
      notes: input.notes || '',
      shu_number: input.shuNumber || '',
    }),
  });
  const json = await res.json();
  if (!res.ok || !json?.ok) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
}

export async function deletePhpSampleAdmin(
  adminKey: string,
  sampleCode: string
): Promise<void> {
  const res = await fetch(
    `${PHP_API_URL}/samples.php?sample_code=${encodeURIComponent(sampleCode)}`,
    {
      method: 'DELETE',
      headers: buildAdminHeaders(adminKey),
      credentials: 'include',
    }
  );
  const json = await res.json();
  if (!res.ok || !json?.ok) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
}

export async function fetchPhpAdminMessages(adminKey: string): Promise<PhpAdminMessage[]> {
  const res = await fetch(`${PHP_API_URL}/messages.php`, {
    headers: buildAdminHeaders(adminKey),
    credentials: 'include',
  });
  const json = await res.json();
  if (!res.ok || !json?.ok || !Array.isArray(json.data)) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
  return json.data.map((row: Record<string, unknown>) => ({
    id: String(row.id || ''),
    ticketCode: row.ticket_code ? String(row.ticket_code) : undefined,
    senderName: String(row.sender_name || ''),
    senderEmail: String(row.sender_email || ''),
    messageBody: String(row.message_body || ''),
    channel: String(row.channel || 'Web Form'),
    status: String(row.status || 'Baru') as PhpAdminMessage['status'],
    adminReply: row.admin_reply ? String(row.admin_reply) : undefined,
    repliedAt: row.replied_at ? String(row.replied_at) : undefined,
    repliedBy: row.replied_by ? String(row.replied_by) : undefined,
    submittedAt: String(row.submitted_at || ''),
  }));
}

export async function updatePhpMessageAdmin(
  adminKey: string,
  id: string,
  status: PhpAdminMessage['status'],
  adminReply?: string
): Promise<{
  status: PhpAdminMessage['status'];
  adminReply: string | null;
  repliedAt: string | null;
  repliedBy: string | null;
}> {
  const payload: Record<string, unknown> = { id, status };
  if (typeof adminReply === 'string') {
    payload.admin_reply = adminReply;
  }
  const res = await fetch(`${PHP_API_URL}/messages.php`, {
    method: 'PATCH',
    headers: buildAdminHeaders(adminKey, true),
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || !json?.ok) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
  return {
    status: String(json.status || status) as PhpAdminMessage['status'],
    adminReply: json.admin_reply ? String(json.admin_reply) : null,
    repliedAt: json.replied_at ? String(json.replied_at) : null,
    repliedBy: json.replied_by ? String(json.replied_by) : null,
  };
}

export async function deletePhpMessageAdmin(
  adminKey: string,
  id: string
): Promise<void> {
  const res = await fetch(
    `${PHP_API_URL}/messages.php?id=${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: buildAdminHeaders(adminKey),
      credentials: 'include',
    }
  );
  const json = await res.json();
  if (!res.ok || !json?.ok) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
}

export async function updatePhpTariffAdmin(
  adminKey: string,
  input: {
    parameterId: string;
    price: number;
    durationDays: number;
  }
): Promise<void> {
  const res = await fetch(`${PHP_API_URL}/tariffs.php`, {
    method: 'PATCH',
    headers: buildAdminHeaders(adminKey, true),
    credentials: 'include',
    body: JSON.stringify({
      parameter_id: input.parameterId,
      price: input.price,
      duration_days: input.durationDays,
    }),
  });
  const json = await res.json();
  if (!res.ok || !json?.ok) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
}

export async function createPhpTariffAdmin(
  adminKey: string,
  input: {
    id: string;
    labId?: string;
    name: string;
    method: string;
    price: number;
    unit: string;
    durationDays: number;
    category: TestParameter['category'];
  }
): Promise<TestParameter> {
  const res = await fetch(`${PHP_API_URL}/tariffs.php`, {
    method: 'POST',
    headers: buildAdminHeaders(adminKey, true),
    credentials: 'include',
    body: JSON.stringify({
      parameter_id: input.id,
      lab_id: input.labId || '',
      parameter_name: input.name,
      method: input.method,
      price: input.price,
      unit: input.unit,
      duration_days: input.durationDays,
      category: input.category,
    }),
  });
  const json = await res.json();
  if (!res.ok || !json?.ok || !json.data) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
  const row = json.data as Record<string, unknown>;
  return {
    id: String(row.parameter_id || input.id),
    name: String(row.parameter_name || input.name),
    method: String(row.method || input.method),
    price: Number(row.price ?? input.price),
    unit: String(row.unit || input.unit),
    durationDays: Number(row.duration_days ?? input.durationDays),
    category: String(row.category || input.category) as TestParameter['category'],
  };
}

export async function deletePhpTariffAdmin(
  adminKey: string,
  parameterId: string
): Promise<void> {
  const res = await fetch(
    `${PHP_API_URL}/tariffs.php?id=${encodeURIComponent(parameterId)}`,
    {
      method: 'DELETE',
      headers: buildAdminHeaders(adminKey),
      credentials: 'include',
    }
  );
  const json = await res.json();
  if (!res.ok || !json?.ok) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
}

const DEFAULT_NEWS_IMAGE_URL = '/images/hero_lemigas_lab_1797583351738.webp';
const BUNDLED_OPTIMIZED_IMAGES = new Set([
  'hero_lemigas_lab_1797583351738',
  'hero_lemigas_refinery_1797583351844',
  'lab_calibration_metrology_1797583352572',
  'news_biofuel_b40_1797583352912',
  'news_corrosion_pipeline_1797583352773',
]);

function normalizeNewsImageUrl(raw: unknown): string {
  const value = String(raw || '').trim();
  if (!value) return DEFAULT_NEWS_IMAGE_URL;
  const normalized = value.replace(/^\/src\/assets\/images\//, '/images/');
  const match = normalized.match(/^\/images\/([a-z0-9_]+)\.jpg$/i);
  if (match && BUNDLED_OPTIMIZED_IMAGES.has(match[1])) {
    return `/images/${match[1]}.webp`;
  }
  return normalized;
}

export async function fetchPhpNews(): Promise<NewsItem[]> {
  if (!isPhpApiEnabled) return [];
  const res = await fetch(`${PHP_API_URL}/news.php`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (!json?.ok || !Array.isArray(json.data)) {
    throw new Error(json?.error || 'Format data berita tidak valid.');
  }
  return json.data.map((row: Record<string, unknown>) => ({
    id: String(row.id || ''),
    title: String(row.title || ''),
    category: String(row.category || 'Berita') as NewsItem['category'],
    date: String(row.published_date || ''),
    summary: String(row.summary || ''),
    content: String(row.content || ''),
    author: String(row.author_name || 'Tim Humas LEMIGAS'),
    image: normalizeNewsImageUrl(row.image_url),
    readTime: String(row.read_time || '3 menit baca'),
  }));
}

export async function createPhpNewsAdmin(
  adminKey: string,
  input: Omit<NewsItem, 'id'> & { id?: string }
): Promise<NewsItem> {
  const res = await fetch(`${PHP_API_URL}/news.php`, {
    method: 'POST',
    headers: buildAdminHeaders(adminKey, true),
    credentials: 'include',
    body: JSON.stringify({
      id: input.id || '',
      title: input.title,
      category: input.category,
      published_date: input.date,
      summary: input.summary,
      content: input.content,
      author_name: input.author,
      image_url: input.image,
      read_time: input.readTime,
    }),
  });
  const json = await res.json();
  if (!res.ok || !json?.ok || !json.data) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
  const row = json.data as Record<string, unknown>;
  return {
    id: String(row.id || ''),
    title: String(row.title || ''),
    category: String(row.category || 'Berita') as NewsItem['category'],
    date: String(row.published_date || ''),
    summary: String(row.summary || ''),
    content: String(row.content || ''),
    author: String(row.author_name || 'Tim Humas LEMIGAS'),
    image: normalizeNewsImageUrl(row.image_url),
    readTime: String(row.read_time || '3 menit baca'),
  };
}

export async function updatePhpNewsAdmin(
  adminKey: string,
  input: NewsItem
): Promise<void> {
  const res = await fetch(`${PHP_API_URL}/news.php`, {
    method: 'PATCH',
    headers: buildAdminHeaders(adminKey, true),
    credentials: 'include',
    body: JSON.stringify({
      id: input.id,
      title: input.title,
      category: input.category,
      published_date: input.date,
      summary: input.summary,
      content: input.content,
      author_name: input.author,
      image_url: input.image,
      read_time: input.readTime,
    }),
  });
  const json = await res.json();
  if (!res.ok || !json?.ok) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
}

export async function deletePhpNewsAdmin(
  adminKey: string,
  id: string
): Promise<void> {
  const res = await fetch(
    `${PHP_API_URL}/news.php?id=${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: buildAdminHeaders(adminKey),
      credentials: 'include',
    }
  );
  const json = await res.json();
  if (!res.ok || !json?.ok) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
}

export async function fetchPhpPublications(): Promise<PublicationItem[]> {
  if (!isPhpApiEnabled) return [];
  const res = await fetch(`${PHP_API_URL}/publications.php`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (!json?.ok || !Array.isArray(json.data)) {
    throw new Error(json?.error || 'Format data publikasi tidak valid.');
  }
  return json.data.map((row: Record<string, unknown>) => ({
    id: String(row.id || ''),
    title: String(row.title || ''),
    journal: String(row.journal || 'LPMGB') as PublicationItem['journal'],
    volume: String(row.volume || ''),
    year: Number(row.year || new Date().getFullYear()),
    authors: Array.isArray(row.authors) ? row.authors.map(String) : [],
    abstract: String(row.abstract || ''),
    doi: String(row.doi || ''),
    downloadCount: Number(row.download_count || 0),
  }));
}

export async function createPhpPublicationAdmin(
  adminKey: string,
  input: Omit<PublicationItem, 'id' | 'downloadCount'> & { id?: string; downloadCount?: number }
): Promise<PublicationItem> {
  const res = await fetch(`${PHP_API_URL}/publications.php`, {
    method: 'POST',
    headers: buildAdminHeaders(adminKey, true),
    credentials: 'include',
    body: JSON.stringify({
      id: input.id || '',
      title: input.title,
      journal: input.journal,
      volume: input.volume,
      year: input.year,
      authors: input.authors,
      abstract: input.abstract,
      doi: input.doi,
      download_count: input.downloadCount ?? 0,
    }),
  });
  const json = await res.json();
  if (!res.ok || !json?.ok || !json.data) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
  const row = json.data as Record<string, unknown>;
  return {
    id: String(row.id || ''),
    title: String(row.title || ''),
    journal: String(row.journal || 'LPMGB') as PublicationItem['journal'],
    volume: String(row.volume || ''),
    year: Number(row.year || input.year),
    authors: Array.isArray(row.authors) ? row.authors.map(String) : input.authors,
    abstract: String(row.abstract || input.abstract),
    doi: String(row.doi || input.doi),
    downloadCount: Number(row.download_count || 0),
  };
}

export async function updatePhpPublicationAdmin(
  adminKey: string,
  input: PublicationItem
): Promise<void> {
  const res = await fetch(`${PHP_API_URL}/publications.php`, {
    method: 'PATCH',
    headers: buildAdminHeaders(adminKey, true),
    credentials: 'include',
    body: JSON.stringify({
      id: input.id,
      title: input.title,
      journal: input.journal,
      volume: input.volume,
      year: input.year,
      authors: input.authors,
      abstract: input.abstract,
      doi: input.doi,
    }),
  });
  const json = await res.json();
  if (!res.ok || !json?.ok) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
}

export async function deletePhpPublicationAdmin(
  adminKey: string,
  id: string
): Promise<void> {
  const res = await fetch(
    `${PHP_API_URL}/publications.php?id=${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: buildAdminHeaders(adminKey),
      credentials: 'include',
    }
  );
  const json = await res.json();
  if (!res.ok || !json?.ok) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
}


