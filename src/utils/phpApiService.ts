import { SampleTracking, TestParameter } from '../types';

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
}): Promise<{ id: string; status: 'Baru' | 'Diproses' | 'Selesai' }> {
  const res = await fetch(`${PHP_API_URL}/messages.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sender_name: input.name,
      sender_email: input.email,
      message_body: input.message,
    }),
  });
  const json = await res.json();
  if (!res.ok || !json?.ok) {
    throw new Error(json?.error || 'Gagal mengirim pesan ke MySQL.');
  }
  return {
    id: String(json.id),
    status: 'Baru',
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
  senderName: string;
  senderEmail: string;
  messageBody: string;
  channel: string;
  status: 'Baru' | 'Diproses' | 'Selesai';
  submittedAt: string;
}

export async function fetchPhpAdminSamples(adminKey: string): Promise<SampleTracking[]> {
  const res = await fetch(`${PHP_API_URL}/samples.php`, {
    headers: { 'X-Admin-Key': adminKey },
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
  }
): Promise<void> {
  const res = await fetch(`${PHP_API_URL}/samples.php`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Key': adminKey,
    },
    body: JSON.stringify({
      sample_code: input.sampleCode,
      status: input.status,
      current_step: input.currentStep,
      progress_percent: input.progressPercent,
      notes: input.notes || '',
    }),
  });
  const json = await res.json();
  if (!res.ok || !json?.ok) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
}

export async function fetchPhpAdminMessages(adminKey: string): Promise<PhpAdminMessage[]> {
  const res = await fetch(`${PHP_API_URL}/messages.php`, {
    headers: { 'X-Admin-Key': adminKey },
  });
  const json = await res.json();
  if (!res.ok || !json?.ok || !Array.isArray(json.data)) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
  return json.data.map((row: Record<string, unknown>) => ({
    id: String(row.id || ''),
    senderName: String(row.sender_name || ''),
    senderEmail: String(row.sender_email || ''),
    messageBody: String(row.message_body || ''),
    channel: String(row.channel || 'Web Form'),
    status: String(row.status || 'Baru') as PhpAdminMessage['status'],
    submittedAt: String(row.submitted_at || ''),
  }));
}

export async function updatePhpMessageAdmin(
  adminKey: string,
  id: string,
  status: PhpAdminMessage['status']
): Promise<void> {
  const res = await fetch(`${PHP_API_URL}/messages.php`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Key': adminKey,
    },
    body: JSON.stringify({ id, status }),
  });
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
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Key': adminKey,
    },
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

