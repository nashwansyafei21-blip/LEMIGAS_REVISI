import type { jsPDF } from 'jspdf';
import { NewsItem, PublicationItem, SampleTracking, TestParameter } from '../types';

export interface ExportMessageRow {
  id: string;
  senderName: string;
  senderEmail: string;
  messageBody: string;
  channel: string;
  status: string;
  submittedAt: string;
}

function sanitizePdfText(text: string): string {
  return String(text ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '-')
    .replace(/\u2264/g, '<=')
    .replace(/\u2265/g, '>=')
    .replace(/\u00B0/g, ' deg ')
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, ' ');
}

/**
 * Mitigasi CSV Formula Injection (CWE-1236) + RFC 4180 escaping
 */
function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '').replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function exportRowsToCsv(
  fileName: string,
  headers: string[],
  rows: Array<Array<unknown>>
): void {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  // BOM UTF-8 agar Microsoft Excel membaca karakter Indonesia & simbol dengan rapi
  const csvContent = `\uFEFF${[headerLine, ...dataLines].join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = fileName.endsWith('.csv') ? fileName : `${fileName}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function drawLandscapeReportBanner(doc: jsPDF, title: string, subtitle: string): void {
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(20, 20, 20);
  doc.rect(0, 0, pageWidth, 23, 'F');
  doc.setFillColor(255, 225, 0);
  doc.rect(0, 23, pageWidth, 2, 'F');

  doc.setFillColor(255, 225, 0);
  doc.roundedRect(12, 4.8, 13, 13, 2, 2, 'F');
  doc.setTextColor(20, 20, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('ESDM', 18.5, 12.6, { align: 'center' });

  doc.setTextColor(255, 225, 0);
  doc.setFontSize(8);
  doc.text('KEMENTERIAN ESDM REPUBLIK INDONESIA  |  LEMIGAS', 30, 9.5);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(12);
  doc.text(sanitizePdfText(title), 30, 15.2);

  doc.setTextColor(200, 200, 200);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.text(sanitizePdfText(subtitle), 30, 20);
}

function drawLandscapeReportFooter(doc: jsPDF, footerNote: string, lang: 'ID' | 'EN'): void {
  const pageCount = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(220, 220, 220);
    doc.line(12, pageHeight - 12, pageWidth - 12, pageHeight - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text(sanitizePdfText(footerNote), 12, pageHeight - 7.5);
    doc.text(
      lang === 'EN' ? `Page ${i} of ${pageCount}` : `Halaman ${i} dari ${pageCount}`,
      pageWidth - 12,
      pageHeight - 7.5,
      { align: 'right' }
    );
  }
}

async function downloadTableReportPdf(params: {
  fileName: string;
  title: string;
  subtitle: string;
  columns: Array<{ header: string; width: number; align?: 'left' | 'right' }>;
  rows: string[][];
  lang: 'ID' | 'EN';
  footerNote: string;
}): Promise<void> {
  const { jsPDF: JsPdfCtor } = await import('jspdf');
  const doc = new JsPdfCtor({ unit: 'mm', format: 'a4', orientation: 'landscape' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const startX = 12;
  const totalWidth = params.columns.reduce((sum, col) => sum + col.width, 0);

  drawLandscapeReportBanner(doc, params.title, params.subtitle);

  let y = 32;

  const drawHeaderRow = () => {
    doc.setFillColor(23, 23, 23);
    doc.rect(startX, y, totalWidth, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(255, 225, 0);

    let x = startX;
    for (const col of params.columns) {
      if (col.align === 'right') {
        doc.text(sanitizePdfText(col.header), x + col.width - 2, y + 5.2, { align: 'right' });
      } else {
        doc.text(sanitizePdfText(col.header), x + 2, y + 5.2);
      }
      x += col.width;
    }
    y += 8;
  };

  drawHeaderRow();

  if (params.rows.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(
      params.lang === 'EN' ? 'No records available.' : 'Tidak ada data untuk ditampilkan.',
      pageWidth / 2,
      y + 12,
      { align: 'center' }
    );
  } else {
    params.rows.forEach((row, idx) => {
      const wrappedCells = params.columns.map((col, cIdx) =>
        doc.splitTextToSize(sanitizePdfText(row[cIdx] ?? '-'), Math.max(col.width - 4, 8))
      );
      const maxLines = Math.max(...wrappedCells.map((lines) => lines.length), 1);
      const rowHeight = Math.max(maxLines * 3.8 + 3.2, 7.2);

      if (y + rowHeight > pageHeight - 18) {
        doc.addPage();
        y = 14;
        drawHeaderRow();
      }

      doc.setFillColor(
        idx % 2 === 0 ? 255 : 248,
        idx % 2 === 0 ? 255 : 250,
        idx % 2 === 0 ? 255 : 252
      );
      doc.setDrawColor(226, 232, 240);
      doc.rect(startX, y, totalWidth, rowHeight, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.4);
      doc.setTextColor(30, 41, 59);

      let x = startX;
      params.columns.forEach((col, cIdx) => {
        const lines = wrappedCells[cIdx];
        if (col.align === 'right') {
          doc.text(lines, x + col.width - 2, y + 4.4, { align: 'right' });
        } else {
          doc.text(lines, x + 2, y + 4.4);
        }
        x += col.width;
      });

      y += rowHeight;
    });
  }

  drawLandscapeReportFooter(doc, params.footerNote, params.lang);
  doc.save(params.fileName.endsWith('.pdf') ? params.fileName : `${params.fileName}.pdf`);
}

function reportTimestamp(lang: 'ID' | 'EN'): string {
  return new Date().toLocaleString(lang === 'EN' ? 'en-US' : 'id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function fileDateSlug(): string {
  return new Date().toISOString().slice(0, 10);
}

export function exportSamplesCsv(samples: SampleTracking[]): void {
  exportRowsToCsv(
    `LEMIGAS_Sampel_PILT_${fileDateSlug()}.csv`,
    ['Kode Sampel', 'Perusahaan', 'Jenis Sampel', 'Tanggal Masuk', 'Estimasi Selesai', 'Tahap', 'Status', 'Progres (%)', 'No SHU', 'Catatan'],
    samples.map((s) => [
      s.sampleCode,
      s.customerName,
      s.sampleType,
      s.submissionDate,
      s.estimatedCompletionDate,
      s.currentStep,
      s.status,
      s.progressPercent,
      s.shuNumber || '',
      s.notes || '',
    ])
  );
}

export async function exportSamplesPdf(samples: SampleTracking[], lang: 'ID' | 'EN'): Promise<void> {
  const isEn = lang === 'EN';
  await downloadTableReportPdf({
    fileName: `LEMIGAS_Laporan_Sampel_PILT_${fileDateSlug()}.pdf`,
    title: isEn ? 'PILT SAMPLE TRACKING REPORT' : 'LAPORAN REKAPITULASI SAMPEL PILT',
    subtitle: `${isEn ? 'Generated' : 'Dicetak'}: ${reportTimestamp(lang)}  |  ${samples.length} ${isEn ? 'records' : 'data'}`,
    columns: [
      { header: isEn ? 'Sample Code' : 'Kode Sampel', width: 38 },
      { header: isEn ? 'Company' : 'Perusahaan', width: 52 },
      { header: isEn ? 'Sample Type' : 'Jenis Sampel', width: 66 },
      { header: isEn ? 'Submitted' : 'Tgl Masuk', width: 25 },
      { header: isEn ? 'Est. Done' : 'Estimasi', width: 25 },
      { header: 'Status', width: 29 },
      { header: isEn ? 'Step' : 'Tahap', width: 16, align: 'right' },
      { header: 'Progres', width: 22, align: 'right' },
    ],
    rows: samples.map((s) => [
      s.sampleCode,
      s.customerName,
      s.sampleType,
      s.submissionDate || '-',
      s.estimatedCompletionDate || '-',
      s.status,
      `${s.currentStep}/5`,
      `${s.progressPercent}%`,
    ]),
    lang,
    footerNote: `Portal Digital LEMIGAS  |  ${isEn ? 'PILT Admin Report' : 'Laporan Admin PILT'}`,
  });
}

export function exportMessagesCsv(messages: ExportMessageRow[]): void {
  exportRowsToCsv(
    `LEMIGAS_Pesan_PPID_${fileDateSlug()}.csv`,
    ['ID', 'Nama Pengirim', 'Email', 'Kanal', 'Status', 'Tanggal Kirim', 'Isi Pesan'],
    messages.map((m) => [
      m.id,
      m.senderName,
      m.senderEmail,
      m.channel,
      m.status,
      m.submittedAt,
      m.messageBody,
    ])
  );
}

export async function exportMessagesPdf(messages: ExportMessageRow[], lang: 'ID' | 'EN'): Promise<void> {
  const isEn = lang === 'EN';
  await downloadTableReportPdf({
    fileName: `LEMIGAS_Laporan_Pesan_PPID_${fileDateSlug()}.pdf`,
    title: isEn ? 'PPID CONSULTATION MESSAGES REPORT' : 'LAPORAN PESAN KONSULTASI PPID',
    subtitle: `${isEn ? 'Generated' : 'Dicetak'}: ${reportTimestamp(lang)}  |  ${messages.length} ${isEn ? 'messages' : 'pesan'}`,
    columns: [
      { header: isEn ? 'Sender' : 'Pengirim', width: 42 },
      { header: 'Email', width: 52 },
      { header: isEn ? 'Channel' : 'Kanal', width: 26 },
      { header: 'Status', width: 22 },
      { header: isEn ? 'Date' : 'Tanggal', width: 32 },
      { header: isEn ? 'Message' : 'Isi Pesan', width: 99 },
    ],
    rows: messages.map((m) => [
      m.senderName,
      m.senderEmail,
      m.channel,
      m.status,
      m.submittedAt,
      m.messageBody,
    ]),
    lang,
    footerNote: `Portal Digital LEMIGAS  |  ${isEn ? 'PPID Admin Report' : 'Laporan Admin PPID'}`,
  });
}

export function exportTariffsCsv(tariffs: TestParameter[]): void {
  exportRowsToCsv(
    `LEMIGAS_Tarif_BLU_PMK171_${fileDateSlug()}.csv`,
    ['ID Parameter', 'Kategori', 'Nama Parameter Uji', 'Metode', 'Tarif (Rp)', 'Satuan', 'Estimasi (Hari)'],
    tariffs.map((t) => [
      t.id,
      t.category,
      t.name,
      t.method,
      t.price,
      t.unit,
      t.durationDays,
    ])
  );
}

export async function exportTariffsPdf(tariffs: TestParameter[], lang: 'ID' | 'EN'): Promise<void> {
  const isEn = lang === 'EN';
  await downloadTableReportPdf({
    fileName: `LEMIGAS_Katalog_Tarif_BLU_${fileDateSlug()}.pdf`,
    title: isEn ? 'BLU SERVICE TARIFF CATALOG (PMK 171)' : 'KATALOG TARIF LAYANAN BLU (PMK 171)',
    subtitle: `${isEn ? 'Generated' : 'Dicetak'}: ${reportTimestamp(lang)}  |  ${tariffs.length} ${isEn ? 'parameters' : 'parameter'}`,
    columns: [
      { header: 'ID', width: 22 },
      { header: isEn ? 'Category' : 'Kategori', width: 25 },
      { header: isEn ? 'Parameter Name' : 'Nama Parameter Uji', width: 102 },
      { header: isEn ? 'Method' : 'Metode', width: 46 },
      { header: isEn ? 'Unit' : 'Satuan', width: 24 },
      { header: isEn ? 'Tariff (IDR)' : 'Tarif (Rp)', width: 32, align: 'right' },
      { header: isEn ? 'Days' : 'Hari', width: 22, align: 'right' },
    ],
    rows: tariffs.map((t) => [
      t.id,
      t.category.toUpperCase(),
      t.name,
      t.method,
      t.unit,
      `Rp ${Number(t.price || 0).toLocaleString('id-ID')}`,
      `${t.durationDays} ${isEn ? 'd' : 'hr'}`,
    ]),
    lang,
    footerNote: `Portal Digital LEMIGAS  |  PMK No. 171/PMK.05/2018`,
  });
}

export function exportNewsCsv(articles: NewsItem[]): void {
  exportRowsToCsv(
    `LEMIGAS_Berita_${fileDateSlug()}.csv`,
    ['ID', 'Judul', 'Kategori', 'Tanggal Terbit', 'Penulis', 'Waktu Baca', 'Ringkasan'],
    articles.map((a) => [
      a.id,
      a.title,
      a.category,
      a.date,
      a.author,
      a.readTime,
      a.summary,
    ])
  );
}

export async function exportNewsPdf(articles: NewsItem[], lang: 'ID' | 'EN'): Promise<void> {
  const isEn = lang === 'EN';
  await downloadTableReportPdf({
    fileName: `LEMIGAS_Laporan_Berita_${fileDateSlug()}.pdf`,
    title: isEn ? 'NEWS & PRESS RELEASES REPORT' : 'LAPORAN BERITA & SIARAN PERS LEMIGAS',
    subtitle: `${isEn ? 'Generated' : 'Dicetak'}: ${reportTimestamp(lang)}  |  ${articles.length} ${isEn ? 'articles' : 'artikel'}`,
    columns: [
      { header: 'ID', width: 24 },
      { header: isEn ? 'Category' : 'Kategori', width: 28 },
      { header: isEn ? 'Date' : 'Tanggal', width: 26 },
      { header: isEn ? 'Title' : 'Judul', width: 95 },
      { header: isEn ? 'Author' : 'Penulis', width: 52 },
      { header: isEn ? 'Summary' : 'Ringkasan', width: 48 },
    ],
    rows: articles.map((a) => [a.id, a.category, a.date, a.title, a.author, a.summary]),
    lang,
    footerNote: `Portal Digital LEMIGAS  |  ${isEn ? 'News Archive' : 'Arsip Berita'}`,
  });
}

export function exportPublicationsCsv(pubs: PublicationItem[]): void {
  exportRowsToCsv(
    `LEMIGAS_Publikasi_Ilmiah_${fileDateSlug()}.csv`,
    ['ID', 'Jurnal', 'Volume', 'Tahun', 'Judul', 'Penulis', 'DOI', 'Unduhan'],
    pubs.map((p) => [
      p.id,
      p.journal,
      p.volume,
      p.year,
      p.title,
      p.authors.join('; '),
      p.doi,
      p.downloadCount,
    ])
  );
}

export async function exportPublicationsPdf(pubs: PublicationItem[], lang: 'ID' | 'EN'): Promise<void> {
  const isEn = lang === 'EN';
  await downloadTableReportPdf({
    fileName: `LEMIGAS_Laporan_Publikasi_${fileDateSlug()}.pdf`,
    title: isEn ? 'SCIENTIFIC PUBLICATIONS REPORT' : 'LAPORAN PUBLIKASI ILMIAH LEMIGAS',
    subtitle: `${isEn ? 'Generated' : 'Dicetak'}: ${reportTimestamp(lang)}  |  ${pubs.length} ${isEn ? 'papers' : 'naskah'}`,
    columns: [
      { header: 'ID', width: 22 },
      { header: isEn ? 'Journal' : 'Jurnal', width: 22 },
      { header: isEn ? 'Year' : 'Tahun', width: 15, align: 'right' },
      { header: isEn ? 'Title' : 'Judul', width: 88 },
      { header: isEn ? 'Authors' : 'Penulis', width: 58 },
      { header: 'DOI', width: 48 },
      { header: isEn ? 'DL' : 'Unduh', width: 20, align: 'right' },
    ],
    rows: pubs.map((p) => [
      p.id,
      p.journal,
      String(p.year),
      p.title,
      p.authors.join(', '),
      p.doi,
      String(p.downloadCount),
    ]),
    lang,
    footerNote: `Portal Digital LEMIGAS  |  LPMGB & SCOG`,
  });
}
