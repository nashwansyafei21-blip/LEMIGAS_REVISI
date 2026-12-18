import { jsPDF } from 'jspdf';
import { PublicationItem, SampleTracking, TestParameter } from '../types';

function sanitizePdfText(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '-')
    .replace(/\u2264/g, '<=')
    .replace(/\u2265/g, '>=')
    .replace(/\u00B0/g, ' deg ')
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, ' ');
}

function slugifyFileName(value: string): string {
  return value
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(amount);
}

function drawLemigasHeaderBanner(doc: jsPDF, subtitle: string) {
  const pageWidth = doc.internal.pageSize.getWidth();

  // Dark charcoal header band + LEMIGAS yellow accent stripe
  doc.setFillColor(20, 20, 20);
  doc.rect(0, 0, pageWidth, 26, 'F');
  doc.setFillColor(255, 225, 0);
  doc.rect(0, 26, pageWidth, 2.5, 'F');

  // Emblem shield square
  doc.setFillColor(255, 225, 0);
  doc.roundedRect(14, 5.5, 14, 14, 2, 2, 'F');
  doc.setTextColor(20, 20, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('ESDM', 21, 13.8, { align: 'center' });

  // Title text
  doc.setTextColor(255, 225, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('KEMENTERIAN ENERGI DAN SUMBER DAYA MINERAL REPUBLIK INDONESIA', 33, 10.5);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(12);
  doc.text('BALAI BESAR PENGUJIAN MINYAK DAN GAS BUMI (LEMIGAS)', 33, 16.5);

  doc.setTextColor(200, 200, 200);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(sanitizePdfText(subtitle), 33, 21.5);
}

function drawPageFooter(doc: jsPDF, footerNote: string, lang: 'ID' | 'EN' = 'ID') {
  const pageCount = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(220, 220, 220);
    doc.line(14, pageHeight - 14, pageWidth - 14, pageHeight - 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(sanitizePdfText(footerNote), 14, pageHeight - 8.5);
    doc.text(
      lang === 'EN' ? `Page ${i} of ${pageCount}` : `Halaman ${i} dari ${pageCount}`,
      pageWidth - 14,
      pageHeight - 8.5,
      { align: 'right' }
    );
  }
}

export function downloadPublicationPdf(paper: PublicationItem, lang: 'ID' | 'EN' = 'ID'): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - 28;
  const isEn = lang === 'EN';

  const journalFullName =
    paper.journal === 'LPMGB'
      ? isEn
        ? 'Lembaran Publikasi Minyak dan Gas Bumi (SINTA 2 Accredited)'
        : 'Lembaran Publikasi Minyak dan Gas Bumi (Terakreditasi SINTA 2)'
      : 'Scientific Contributions Oil and Gas (Open Access Journal)';

  drawLemigasHeaderBanner(doc, `${journalFullName}  |  ${paper.volume}`);

  let y = 38;

  // Metadata badge box
  doc.setFillColor(254, 249, 195);
  doc.setDrawColor(234, 179, 8);
  doc.roundedRect(14, y - 4, contentWidth, 16, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(146, 64, 14);
  doc.text(
    `${paper.journal}  |  ${sanitizePdfText(paper.volume)}  |  ${isEn ? 'Year' : 'Tahun'} ${paper.year}`,
    18,
    y + 1.5
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text(`DOI: ${sanitizePdfText(paper.doi)}   |   Open Access Repository LEMIGAS`, 18, y + 7.5);

  y += 20;

  // Paper Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(sanitizePdfText(paper.title), contentWidth);
  doc.text(titleLines, 14, y);
  y += titleLines.length * 6.5 + 4;

  // Authors & Affiliation
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  const authorLines = doc.splitTextToSize(
    `${isEn ? 'Authors' : 'Penulis'}: ${sanitizePdfText(paper.authors.join('; '))}`,
    contentWidth
  );
  doc.text(authorLines, 14, y);
  y += authorLines.length * 4.8 + 1.5;

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    isEn
      ? 'Affiliation: Oil and Gas Testing Center (LEMIGAS), Directorate General of Oil and Gas, Ministry of ESDM'
      : 'Afiliasi: Balai Besar Pengujian Minyak dan Gas Bumi (LEMIGAS), Ditjen Migas, Kementerian ESDM RI',
    14,
    y
  );
  y += 8;

  doc.setDrawColor(203, 213, 225);
  doc.line(14, y, pageWidth - 14, y);
  y += 7;

  // Section Helper
  const addSection = (heading: string, paragraphs: string[]) => {
    if (y > 260) {
      doc.addPage();
      y = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(180, 83, 9);
    doc.text(sanitizePdfText(heading), 14, y);
    y += 5.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);

    for (const p of paragraphs) {
      const lines = doc.splitTextToSize(sanitizePdfText(p), contentWidth);
      if (y + lines.length * 4.8 > 274) {
        doc.addPage();
        y = 20;
      }
      doc.text(lines, 14, y);
      y += lines.length * 4.8 + 3;
    }
    y += 3;
  };

  addSection(isEn ? 'ABSTRACT / EXECUTIVE SUMMARY' : 'ABSTRAK / RINGKASAN EKSEKUTIF', [paper.abstract]);

  addSection(
    isEn ? '1. BACKGROUND & RESEARCH SCOPE' : '1. LATAR BELAKANG & RUANG LINGKUP PENELITIAN',
    isEn
      ? [
          `This research was conducted by researchers and testing engineers at the Oil and Gas Testing Center (LEMIGAS) to strengthen national energy quality standards and provide technical support for Indonesia's upstream and downstream oil and gas sector (${paper.year}).`,
          'All laboratory testing workflows follow quality management procedures accredited by the National Accreditation Committee (KAN LP-001-IDN and LK-001-IDN) under ISO/IEC 17025.'
        ]
      : [
          `Penelitian ini dilaksanakan oleh kelompok peneliti dan penguji mutu Balai Besar Pengujian Minyak dan Gas Bumi (LEMIGAS) dalam rangka penguatan standar mutu energi nasional serta dukungan teknis bagi sektor hulu dan hilir migas Indonesia (${paper.year}).`,
          'Seluruh rangkaian pengujian mengacu pada prosedur mutu laboratorium terakreditasi Komite Akreditasi Nasional (KAN LP-001-IDN dan LK-001-IDN) berbasis standar internasional ISO/IEC 17025.'
        ]
  );

  addSection(
    isEn ? '2. LABORATORY METHODOLOGY & FACILITIES' : '2. METODOLOGI & FASILITAS LABORATORIUM LEMIGAS',
    isEn
      ? [
          'Test samples were prepared and characterized using high-precision analytical instrumentation at the LEMIGAS Cipulir campus in South Jakarta, covering instrument calibration verification, certified reference materials (CRM), and ASTM/ISO/NACE/SNI method validation.',
          'Experimental measurements were replicated to establish calibrated measurement uncertainty and national metrological traceability.'
        ]
      : [
          'Sampel uji disiapkan dan dikarakterisasi menggunakan instrumen analitik presisi tinggi di kampus LEMIGAS Cipulir, Jakarta Selatan, mencakup verifikasi kalibrasi alat ukur, pengendalian mutu internal (CRM), dan validasi metode sesuai acuan ASTM, ISO, NACE, dan SNI.',
          'Data eksperimen dicatat secara berulang untuk menjamin tingkat ketidakpastian pengukuran (measurement uncertainty) yang terukur serta ketertelusuran metrologi nasional.'
        ]
  );

  addSection(
    isEn ? '3. KEY FINDINGS & INDUSTRY IMPLICATIONS' : '3. TEMUAN UTAMA & IMPLIKASI INDUSTRI',
    isEn
      ? [
          paper.abstract,
          'These findings serve as a technical benchmark for regulators (Directorate General of Oil and Gas), upstream PSC operators, downstream distributors, and energy transition stakeholders.'
        ]
      : [
          paper.abstract,
          'Hasil kajian ini memberikan rujukan teknis langsung bagi regulator (Ditjen Migas), pelaku industri hilir dan KKKS, serta pemangku kepentingan transisi energi nasional.'
        ]
  );

  addSection(
    isEn ? '4. CITATION & ARCHIVE DETAILS' : '4. REFERENSI & INFORMASI SITASI',
    isEn
      ? [
          `Official Citation: ${paper.authors.join(', ')} (${paper.year}). "${paper.title}". ${paper.journal}, ${paper.volume}. DOI: ${paper.doi}.`,
          'LEMIGAS Scientific Repository: https://www.lemigas.esdm.go.id  |  Jl. Ciledug Raya Kav. 109, Cipulir, South Jakarta 12230.'
        ]
      : [
          `Sitasi Resmi: ${paper.authors.join(', ')} (${paper.year}). "${paper.title}". ${paper.journal}, ${paper.volume}. DOI: ${paper.doi}.`,
          'Portal Publikasi Ilmiah LEMIGAS: https://www.lemigas.esdm.go.id  |  Jl. Ciledug Raya Kav. 109, Cipulir, Jakarta Selatan 12230.'
        ]
  );

  drawPageFooter(doc, `LEMIGAS Open Access Repository  |  DOI: ${paper.doi}`, lang);
  doc.save(`LEMIGAS_${paper.journal}_${paper.year}_${slugifyFileName(paper.title)}.pdf`);
}

export function downloadShuPdf(sample: SampleTracking, lang: 'ID' | 'EN' = 'ID'): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - 28;
  const shuNo = sample.shuNumber || 'SHU-BBM/LEMIGAS/10/2026/0492';
  const isEn = lang === 'EN';

  drawLemigasHeaderBanner(
    doc,
    'Jl. Ciledug Raya Kav. 109, Cipulir, Jakarta Selatan 12230  |  KAN LP-001-IDN & LK-001-IDN'
  );

  let y = 39;

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(
    isEn ? 'CERTIFICATE OF ANALYSIS (DIGITAL SHU)' : 'SERTIFIKAT HASIL UJI (DIGITAL)',
    pageWidth / 2,
    y,
    { align: 'center' }
  );
  y += 6;

  doc.setFontSize(9.5);
  doc.setTextColor(146, 64, 14);
  doc.text(`${isEn ? 'NUMBER' : 'NOMOR'}: ${sanitizePdfText(shuNo)}`, pageWidth / 2, y, { align: 'center' });
  y += 8;

  // Metadata Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(14, y, contentWidth, 26, 2, 2, 'FD');

  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.text(isEn ? 'Applicant / Client:' : 'Nama Pemohon / Pelanggan:', 18, y + 6);
  doc.text(isEn ? 'Sample Code:' : 'Nomor Kode Contoh:', 112, y + 6);
  doc.text(isEn ? 'Sample Description:' : 'Deskripsi Contoh:', 18, y + 16);
  doc.text(isEn ? 'Date Received at PILT:' : 'Tanggal Penerimaan PILT:', 112, y + 16);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(sanitizePdfText(sample.customerName).slice(0, 42), 18, y + 11);
  doc.setTextColor(146, 64, 14);
  doc.text(sanitizePdfText(sample.sampleCode), 112, y + 11);
  doc.setTextColor(15, 23, 42);
  doc.text(sanitizePdfText(sample.sampleType).slice(0, 45), 18, y + 21);
  doc.text(sanitizePdfText(sample.submissionDate), 112, y + 21);

  y += 34;

  // Section header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(isEn ? 'LABORATORY TEST RESULTS:' : 'HASIL PENGUJIAN LABORATORIUM:', 14, y);
  y += 4;

  // Table header
  const colX = [14, 24, 72, 108, 154, pageWidth - 14];
  doc.setFillColor(23, 23, 23);
  doc.rect(14, y, contentWidth, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 225, 0);
  doc.text('No', colX[0] + 2, y + 5.2);
  doc.text(isEn ? 'Test Parameter' : 'Parameter Uji', colX[1] + 2, y + 5.2);
  doc.text(isEn ? 'Method' : 'Metode', colX[2] + 2, y + 5.2);
  doc.text(isEn ? 'Specification' : 'Spesifikasi', colX[3] + 2, y + 5.2);
  doc.text(isEn ? 'Test Result' : 'Hasil Uji', colX[5] - 2, y + 5.2, { align: 'right' });
  y += 8;

  sample.parameters.forEach((param, idx) => {
    const paramLines = doc.splitTextToSize(sanitizePdfText(param.name), 45);
    const specLines = doc.splitTextToSize(sanitizePdfText(param.spec), 43);
    const rowLines = Math.max(paramLines.length, specLines.length, 1);
    const rowHeight = Math.max(rowLines * 4.5 + 3.5, 8);

    if (y + rowHeight > 250) {
      doc.addPage();
      y = 20;
    }

    doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
    doc.setDrawColor(226, 232, 240);
    doc.rect(14, y, contentWidth, rowHeight, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(String(idx + 1), colX[0] + 2, y + 5);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(paramLines, colX[1] + 2, y + 5);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(sanitizePdfText(param.method).slice(0, 18), colX[2] + 2, y + 5);
    doc.text(specLines, colX[3] + 2, y + 5);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(146, 64, 14);
    doc.text(sanitizePdfText(param.result), colX[5] - 2, y + 5, { align: 'right' });

    y += rowHeight;
  });

  y += 8;

  // Notes Box
  const noteText =
    sample.notes ||
    (isEn
      ? 'Test results apply solely to the specific sample tested at LEMIGAS laboratories per written client request.'
      : 'Hasil pengujian hanya berlaku untuk contoh yang diuji di laboratorium LEMIGAS sesuai permohonan tertulis pelanggan.');
  const noteLines = doc.splitTextToSize(
    `${isEn ? 'Technical Notes' : 'Catatan Teknis'}: ${sanitizePdfText(noteText)}`,
    contentWidth - 8
  );
  const noteBoxH = noteLines.length * 4.5 + 10;

  doc.setFillColor(254, 252, 232);
  doc.setDrawColor(250, 204, 21);
  doc.roundedRect(14, y, contentWidth, noteBoxH, 2, 2, 'FD');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text(noteLines, 18, y + 5.5);
  doc.text(
    isEn
      ? '* This certificate is legally valid and digitally signed via BSrE / BSSN certification.'
      : '* Sertifikat ini sah secara elektronik dan ditandatangani tersertifikasi BSrE.',
    18,
    y + noteBoxH - 3
  );

  y += noteBoxH + 10;

  // Signature block
  if (y > 250) {
    doc.addPage();
    y = 24;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(146, 64, 14);
  doc.text(isEn ? 'DIGITALLY VERIFIED (BSrE / BSSN)' : 'TERVERIFIKASI DIGITAL (BSrE / BSSN)', 14, y + 4);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`${isEn ? 'Document validation' : 'Validasi dokumen'}: www.lemigas.esdm.go.id`, 14, y + 9.5);

  doc.text(`Jakarta, ${sanitizePdfText(sample.estimatedCompletionDate)}`, pageWidth - 14, y, { align: 'right' });
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(isEn ? 'Technical Manager, LEMIGAS Laboratory' : 'Manajer Teknis Laboratorium LEMIGAS', pageWidth - 14, y + 5, {
    align: 'right'
  });
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(146, 64, 14);
  doc.text(isEn ? '[Digitally signed]' : '[Ditandatangani secara elektronik]', pageWidth - 14, y + 14, {
    align: 'right'
  });
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Dr. Ir. Hendra Wardhana, M.Si.', pageWidth - 14, y + 22, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('NIP. 19740815 199903 1 002', pageWidth - 14, y + 26.5, { align: 'right' });

  drawPageFooter(
    doc,
    `${isEn ? 'Official Certificate of Analysis BLU LEMIGAS' : 'Sertifikat Hasil Uji Resmi BLU LEMIGAS'}  |  ${shuNo}  |  KAN LP-001-IDN`,
    lang
  );
  doc.save(`SHU_${slugifyFileName(sample.sampleCode)}.pdf`);
}

export function downloadQuotationPdf(
  selectedObjects: TestParameter[],
  sampleQuantity: number,
  baseSubtotal: number,
  totalAmount: number,
  maxDays: number,
  lang: 'ID' | 'EN' = 'ID'
): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - 28;
  const isEn = lang === 'EN';

  drawLemigasHeaderBanner(
    doc,
    isEn
      ? 'Integrated Service Information Center (PILT)  |  Tel: (021) 7394422  |  WA: +62 811-6344-422'
      : 'Pusat Informasi Layanan Terpadu (PILT)  |  Telp: (021) 7394422  |  WA: +62 811-6344-422'
  );

  let y = 39;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    isEn ? 'LABORATORY TESTING FEE ESTIMATION SUMMARY' : 'RINCIAN ESTIMASI BIAYA PENGUJIAN LABORATORIUM',
    pageWidth / 2,
    y,
    { align: 'center' }
  );
  y += 5.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    isEn
      ? 'Tariff Simulation Document BLU-SIM/2026/088  |  Under PMK No. 171/PMK.05/2018'
      : 'Dokumen Simulasi Tarif BLU-SIM/2026/088  |  Mengacu pada PMK No. 171/PMK.05/2018',
    pageWidth / 2,
    y,
    { align: 'center' }
  );
  y += 8;

  // Summary strip
  doc.setFillColor(254, 249, 195);
  doc.setDrawColor(234, 179, 8);
  doc.roundedRect(14, y, contentWidth, 14, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`${isEn ? 'Parameters' : 'Jumlah Parameter'}: ${selectedObjects.length}`, 18, y + 6);
  doc.text(
    `${isEn ? 'Samples' : 'Jumlah Sampel'}: ${sampleQuantity} ${isEn ? 'Sample(s)' : 'Contoh'}`,
    78,
    y + 6
  );
  doc.text(
    `${isEn ? 'Est. Lead Time' : 'Estimasi Selesai'}: ${maxDays} ${isEn ? 'Working Days' : 'Hari Kerja'}`,
    136,
    y + 6
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `${isEn ? 'Issued Date' : 'Tanggal Terbit Simulasi'}: ${new Date().toLocaleDateString(
      isEn ? 'en-US' : 'id-ID',
      { day: 'numeric', month: 'long', year: 'numeric' }
    )}`,
    18,
    y + 11.2
  );
  y += 20;

  // Table header
  const colX = [14, 24, 104, 138, 174, pageWidth - 14];
  doc.setFillColor(23, 23, 23);
  doc.rect(14, y, contentWidth, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 225, 0);
  doc.text('No', colX[0] + 2, y + 5.2);
  doc.text(isEn ? 'Test Parameter' : 'Parameter Pengujian', colX[1] + 2, y + 5.2);
  doc.text(isEn ? 'Test Method' : 'Metode Uji', colX[2] + 2, y + 5.2);
  doc.text(isEn ? 'Unit Tariff' : 'Tarif Satuan', colX[4] - 2, y + 5.2, { align: 'right' });
  doc.text(isEn ? 'Lead Time' : 'Waktu', colX[5] - 2, y + 5.2, { align: 'right' });
  y += 8;

  selectedObjects.forEach((item, idx) => {
    const nameLines = doc.splitTextToSize(sanitizePdfText(item.name), 76);
    const rowH = Math.max(nameLines.length * 4.5 + 3.5, 8);

    if (y + rowH > 250) {
      doc.addPage();
      y = 20;
    }

    doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
    doc.setDrawColor(226, 232, 240);
    doc.rect(14, y, contentWidth, rowH, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(String(idx + 1), colX[0] + 2, y + 5);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(nameLines, colX[1] + 2, y + 5);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(sanitizePdfText(item.method).slice(0, 18), colX[2] + 2, y + 5);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(sanitizePdfText(formatRupiah(item.price)), colX[4] - 2, y + 5, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.text(`${item.durationDays} ${isEn ? 'Days' : 'Hari'}`, colX[5] - 2, y + 5, { align: 'right' });

    y += rowH;
  });

  // Totals box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.rect(14, y, contentWidth, 16, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text(isEn ? 'Subtotal Per Sample' : 'Subtotal Per Sampel', 18, y + 5.5);
  doc.text(sanitizePdfText(formatRupiah(baseSubtotal)), pageWidth - 18, y + 5.5, { align: 'right' });

  doc.setTextColor(146, 64, 14);
  doc.setFontSize(9.5);
  doc.text(
    isEn ? `Total Estimate (${sampleQuantity} Sample(s))` : `Total Estimasi (${sampleQuantity} Sampel)`,
    18,
    y + 12.2
  );
  doc.text(sanitizePdfText(formatRupiah(totalAmount)), pageWidth - 18, y + 12.2, { align: 'right' });
  y += 24;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    isEn
      ? 'Note: Official PNBP payments use Ministry of Finance SIMPONI billing codes. Contact WA +62 811-6344-422 for PILT sample registration.'
      : 'Catatan: Pembayaran PNBP resmi menggunakan kode billing SIMPONI Kementerian Keuangan. Hubungi WA +62 811-6344-422 untuk pendaftaran PILT.',
    14,
    y,
    { maxWidth: contentWidth }
  );

  drawPageFooter(
    doc,
    isEn
      ? 'BLU LEMIGAS Tariff Simulation (PMK 171/PMK.05/2018)  |  www.lemigas.esdm.go.id'
      : 'Simulasi Tarif BLU LEMIGAS (PMK 171/PMK.05/2018)  |  www.lemigas.esdm.go.id',
    lang
  );
  doc.save(
    isEn
      ? `BLU_LEMIGAS_Fee_Estimate_${sampleQuantity}_Samples.pdf`
      : `Estimasi_Tarif_BLU_LEMIGAS_${sampleQuantity}_Sampel.pdf`
  );
}
