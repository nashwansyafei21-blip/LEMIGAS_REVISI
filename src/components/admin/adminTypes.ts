import type { SampleTracking, TestParameter } from '../../types';
import type { SavedConsultationMessage } from '../../utils/firestoreService';
import type { PhpAdminMessage } from '../../utils/phpApiService';

export type AdminTab = 'samples' | 'messages' | 'tariffs' | 'news' | 'publications';
export type MessageStatus = 'Baru' | 'Diproses' | 'Selesai';
export type SampleStatus = SampleTracking['status'];

export interface UnifiedMessage {
  id: string;
  ticketCode?: string;
  senderName: string;
  senderEmail: string;
  messageBody: string;
  channel: string;
  status: MessageStatus;
  adminReply?: string;
  repliedAt?: string;
  repliedBy?: string;
  submittedAt: string;
}

export interface SampleDraft {
  status: SampleStatus;
  currentStep: number;
  progressPercent: number;
  notes: string;
  shuNumber: string;
}

export interface TariffDraft {
  price: string;
  durationDays: string;
}

export const SAMPLE_STATUS_OPTIONS: SampleStatus[] = [
  'Penerimaan',
  'Kaji Ulang',
  'Pengujian',
  'Validasi SHU',
  'Selesai',
];

export const MESSAGE_STATUS_OPTIONS: MessageStatus[] = ['Baru', 'Diproses', 'Selesai'];

export const DEFAULT_PROGRESS_BY_STATUS: Record<SampleStatus, { step: number; progress: number }> = {
  Penerimaan: { step: 1, progress: 15 },
  'Kaji Ulang': { step: 2, progress: 30 },
  Pengujian: { step: 3, progress: 60 },
  'Validasi SHU': { step: 4, progress: 85 },
  Selesai: { step: 5, progress: 100 },
};

export const DEFAULT_LAB_BY_CATEGORY: Record<TestParameter['category'], string> = {
  bbm: 'lab-bbm',
  pelumas: 'lab-pelumas',
  gas: 'lab-gas',
  reservoir: 'lab-eksploitasi',
  korosi: 'lab-korosi',
  lingkungan: 'lab-lingkungan',
  kalibrasi: 'lab-kalibrasi',
};

export function formatCurrency(amount: number): string {
  return `Rp ${Number(amount || 0).toLocaleString('id-ID')}`;
}

export function sampleStatusBadge(status: SampleStatus): string {
  switch (status) {
    case 'Selesai':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'Validasi SHU':
      return 'bg-sky-100 text-sky-800 border-sky-200';
    case 'Pengujian':
      return 'bg-amber-100 text-amber-900 border-amber-200';
    case 'Kaji Ulang':
      return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function messageStatusBadge(status: MessageStatus): string {
  switch (status) {
    case 'Selesai':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'Diproses':
      return 'bg-amber-100 text-amber-900 border-amber-200';
    default:
      return 'bg-rose-100 text-rose-800 border-rose-200';
  }
}

export function formatFirestoreDate(ts?: { seconds: number }): string {
  if (!ts || typeof ts.seconds !== 'number') return '-';
  try {
    return new Date(ts.seconds * 1000).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '-';
  }
}

export function mapFirestoreMessages(rows: SavedConsultationMessage[]): UnifiedMessage[] {
  return rows.map((row) => ({
    id: row.messageId,
    senderName: row.name,
    senderEmail: row.email,
    messageBody: row.message,
    channel: 'Firestore Web Form',
    status: row.status,
    submittedAt: formatFirestoreDate(row.createdAt),
  }));
}

export function mapPhpMessages(rows: PhpAdminMessage[]): UnifiedMessage[] {
  return rows.map((row) => ({
    id: row.id,
    ticketCode: row.ticketCode || undefined,
    senderName: row.senderName,
    senderEmail: row.senderEmail,
    messageBody: row.messageBody,
    channel: row.channel,
    status: row.status,
    adminReply: row.adminReply || undefined,
    repliedAt: row.repliedAt || undefined,
    repliedBy: row.repliedBy || undefined,
    submittedAt: row.submittedAt || '-',
  }));
}

export function buildMailtoReplyHref(msgItem: UnifiedMessage, isEn: boolean): string | null {
  const email = (msgItem.senderEmail || '').trim();
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) return null;

  const ticketTag = msgItem.ticketCode ? `[${msgItem.ticketCode}] ` : '';
  const subject = isEn
    ? `Re: ${ticketTag}LEMIGAS PILT / PPID Consultation`
    : `Balasan: ${ticketTag}Konsultasi PILT / PPID LEMIGAS`;
  const greeting = isEn
    ? `Dear ${msgItem.senderName},`
    : `Yth. Bapak/Ibu ${msgItem.senderName},`;
  const intro = isEn
    ? 'Thank you for contacting LEMIGAS Public Information & Testing Services (PILT / PPID).'
    : 'Terima kasih telah menghubungi Layanan Informasi Publik & Pengujian (PILT / PPID) LEMIGAS.';
  const replyBlock = msgItem.adminReply ? `\n\n${msgItem.adminReply}\n` : '\n\n';
  const quoted = (msgItem.messageBody || '')
    .split('\n')
    .map((line) => `> ${line}`)
    .join('\n');
  const footer = isEn
    ? `\n\nOriginal message:\n${quoted}\n\nBest regards,\nPILT / PPID Team\nBBPMGB LEMIGAS`
    : `\n\nPesan asli Anda:\n${quoted}\n\nHormat kami,\nTim PILT / PPID\nBBPMGB LEMIGAS`;

  const body = `${greeting}\n\n${intro}${replyBlock}${footer}`;
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
