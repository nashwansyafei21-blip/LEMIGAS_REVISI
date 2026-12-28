import React, { useEffect, useState } from 'react';
import { 
  BookOpen, 
  Download, 
  ExternalLink, 
  FileCheck2, 
  FileText, 
  Layers, 
  Search, 
  Sparkles, 
  Users 
} from 'lucide-react';
import { PUBLICATIONS_DATA } from '../data/lemigasData';
import { PUBLICATIONS_DATA_EN } from '../data/lemigasDataEn';
import { useLanguage } from '../context/LanguageContext';
import { PublicationItem, PublicationJournal } from '../types';
import { downloadPublicationPdf } from '../utils/pdfGenerator';
import { fetchPhpPublications, isPhpApiEnabled } from '../utils/phpApiService';

interface PublicationsSectionProps {
  selectedJournal?: PublicationJournal;
  onChangeJournal?: (journal: PublicationJournal) => void;
}

export const PublicationsSection: React.FC<PublicationsSectionProps> = ({
  selectedJournal: controlledJournal,
  onChangeJournal
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'EN';
  const [phpPubs, setPhpPubs] = useState<PublicationItem[] | null>(null);

  useEffect(() => {
    if (!isPhpApiEnabled) return;
    let active = true;
    void fetchPhpPublications()
      .then((rows) => {
        if (active && rows.length > 0) setPhpPubs(rows);
      })
      .catch(() => {
        // Fallback ke data bawaan jika API lokal belum aktif
      });
    return () => {
      active = false;
    };
  }, []);

  const pubsSource = phpPubs && phpPubs.length > 0 ? phpPubs : (isEn ? PUBLICATIONS_DATA_EN : PUBLICATIONS_DATA);

  const [localJournal, setLocalJournal] = useState<PublicationJournal>('all');
  const selectedJournal = controlledJournal ?? localJournal;
  const setSelectedJournal = (journal: PublicationJournal) => {
    setLocalJournal(journal);
    onChangeJournal?.(journal);
  };
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPaper, setSelectedPaper] = useState<PublicationItem | null>(null);
  const [downloads, setDownloads] = useState<Record<string, number>>({});
  const [downloadedId, setDownloadedId] = useState<string | null>(null);

  const filteredPubs = pubsSource.filter((pub) => {
    const matchesJournal = selectedJournal === 'all' || pub.journal === selectedJournal;
    const matchesQuery = pub.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pub.authors.some(a => a.toLowerCase().includes(searchQuery.toLowerCase())) ||
      pub.abstract.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesJournal && matchesQuery;
  });

  const resolvedPaper = selectedPaper
    ? pubsSource.find((p) => p.id === selectedPaper.id) || selectedPaper
    : null;

  const handleDownload = (paper: PublicationItem) => {
    downloadPublicationPdf(paper, lang);
    setDownloads(prev => ({
      ...prev,
      [paper.id]: (prev[paper.id] || 0) + 1
    }));
    setDownloadedId(paper.id);
    setTimeout(() => {
      setDownloadedId(current => (current === paper.id ? null : current));
    }, 3500);
  };

  return (
    <section id="publikasi-section" className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <div className="inline-flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-amber-900 bg-amber-100/80 px-3 py-1 rounded-full mb-2">
              <BookOpen className="w-3.5 h-3.5 text-amber-800" />
              <span>
                {isEn
                  ? 'Scientific Publications & Oil-Gas Research'
                  : 'Publikasi Ilmiah & Riset Minyak dan Gas Bumi'}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-900 tracking-tight">
              {isEn ? 'Nationally Accredited Scientific Journals' : 'Jurnal Ilmiah Terakreditasi Nasional'}
            </h2>
            <p className="text-slate-600 text-xs sm:text-sm mt-1 max-w-2xl">
              {isEn ? (
                <>
                  LEMIGAS publishes two reputable scientific journals: <strong>Lembaran Publikasi Minyak dan Gas Bumi (LPMGB - SINTA 2 Accredited)</strong> and <strong>Scientific Contributions Oil and Gas (SCOG - Open Access English)</strong>.
                </>
              ) : (
                <>
                  LEMIGAS menerbitkan dua jurnal ilmiah bereputasi: <strong>Lembaran Publikasi Minyak dan Gas Bumi (LPMGB - Terakreditasi SINTA 2)</strong> dan <strong>Scientific Contributions Oil and Gas (SCOG - Open Access English)</strong>.
                </>
              )}
            </p>
          </div>

          {/* Journal Switcher */}
          <div className="flex items-center gap-1.5 text-xs">
            {(isEn
              ? [
                  { id: 'all', label: 'All Publications' },
                  { id: 'LPMGB', label: 'LPMGB Journal (SINTA 2)' },
                  { id: 'SCOG', label: 'SCOG Journal (International)' }
                ]
              : [
                  { id: 'all', label: 'Semua Publikasi' },
                  { id: 'LPMGB', label: 'Jurnal LPMGB (SINTA 2)' },
                  { id: 'SCOG', label: 'Jurnal SCOG (Internasional)' }
                ]
            ).map((j) => (
              <button
                key={j.id}
                onClick={() => setSelectedJournal(j.id as any)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  selectedJournal === j.id
                    ? 'bg-[#FFE100] text-neutral-950 font-bold'
                    : 'bg-slate-100 hover:bg-amber-50 text-slate-700'
                }`}
              >
                {j.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative mb-6">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={
              isEn
                ? 'Search paper titles, authors, or research topics (e.g., B40, corrosion, biomarker, shale gas)...'
                : 'Cari judul paper, penulis, atau topik riset (misal: B40, korosi, biomarker, shale gas)...'
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs pl-10 pr-4 py-3 rounded-xl border border-slate-300 bg-slate-50 focus:outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
          />
        </div>

        {/* Papers List */}
        <div className="space-y-4">
          {filteredPubs.map((pub) => {
            const count = (downloads[pub.id] || 0) + pub.downloadCount;
            return (
              <div
                key={pub.id}
                className="bg-slate-50/70 hover:bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 hover:border-amber-500 hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className={`px-2.5 py-0.5 rounded-full font-bold uppercase ${
                      pub.journal === 'LPMGB' 
                        ? 'bg-[#FFE100] text-neutral-950' 
                        : 'bg-neutral-900 text-[#FFE100]'
                    }`}>
                      {pub.journal}
                    </span>
                    <span className="text-slate-500 font-medium">{pub.volume}</span>
                    <span className="text-slate-300">•</span>
                    <span className="font-mono text-slate-500">DOI: {pub.doi}</span>
                  </div>

                  <h3 
                    onClick={() => setSelectedPaper(pub)}
                    className="font-bold text-slate-900 text-sm sm:text-base hover:text-amber-800 cursor-pointer transition-colors leading-snug"
                  >
                    {pub.title}
                  </h3>

                  <div className="flex items-center space-x-2 text-xs text-slate-500">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      {isEn ? 'Authors:' : 'Penulis:'} <strong>{pub.authors.join(', ')}</strong>
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2 mt-1">
                    {pub.abstract}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-200 flex-shrink-0">
                  <button
                    onClick={() => setSelectedPaper(pub)}
                    className="text-xs font-bold text-amber-800 hover:text-amber-600 underline underline-offset-4"
                  >
                    {isEn ? 'View Full Abstract' : 'Lihat Abstrak Lengkap'}
                  </button>

                  <button
                    onClick={() => handleDownload(pub)}
                    className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#FFE100] hover:bg-amber-400 text-neutral-950 font-bold text-xs shadow-xs transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>
                      {downloadedId === pub.id
                        ? isEn
                          ? 'PDF Downloaded ✓'
                          : 'PDF Diunduh ✓'
                        : isEn
                        ? `Download PDF (${count})`
                        : `Unduh PDF (${count})`}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Modal: Abstrak Paper */}
        {resolvedPaper && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto animate-in fade-in duration-200">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <div className="flex items-center space-x-2 text-xs">
                  <span className="px-2.5 py-0.5 rounded-full font-bold bg-[#FFE100] text-neutral-950">
                    {resolvedPaper.journal}
                  </span>
                  <span className="text-slate-500">{resolvedPaper.volume}</span>
                </div>
                <button
                  onClick={() => setSelectedPaper(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                >
                  ✕
                </button>
              </div>

              <div className="py-4 space-y-4 text-xs text-slate-700">
                <h3 className="text-base sm:text-lg font-bold text-neutral-900 leading-snug">
                  {resolvedPaper.title}
                </h3>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                  <div className="text-slate-500">{isEn ? 'Authors:' : 'Penulis:'}</div>
                  <div className="font-semibold text-slate-800">{resolvedPaper.authors.join('; ')}</div>
                  <div className="text-slate-500 mt-1">
                    {isEn
                      ? 'Institution: Oil and Gas Testing Center (LEMIGAS)'
                      : 'Institusi: Balai Besar Pengujian Minyak dan Gas Bumi (LEMIGAS)'}
                  </div>
                  <div className="text-amber-800 font-mono mt-1">DOI: {resolvedPaper.doi}</div>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 uppercase tracking-wide text-xs mb-1">
                    {isEn ? 'Abstract:' : 'Abstrak (Abstract):'}
                  </h4>
                  <p className="leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100">
                    {resolvedPaper.abstract}
                  </p>
                </div>
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-slate-200 text-xs">
                <span className="text-slate-400">
                  {downloadedId === resolvedPaper.id
                    ? isEn
                      ? '✓ Manuscript PDF downloaded successfully'
                      : '✓ File PDF manuskrip berhasil diunduh'
                    : isEn
                    ? 'LEMIGAS Open Access Journal'
                    : 'Open Access Journal LEMIGAS'}
                </span>
                <div className="flex space-x-2">
                  <button
                    onClick={() => setSelectedPaper(null)}
                    className="px-4 py-2 rounded-lg font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    {isEn ? 'Close' : 'Tutup'}
                  </button>
                  <button
                    onClick={() => handleDownload(resolvedPaper)}
                    className="px-4 py-2 rounded-lg font-bold bg-[#FFE100] hover:bg-amber-400 text-neutral-950 flex items-center space-x-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>
                      {downloadedId === resolvedPaper.id
                        ? isEn
                          ? 'PDF Downloaded ✓'
                          : 'PDF Diunduh ✓'
                        : isEn
                        ? 'Download Full Paper (PDF)'
                        : 'Unduh Naskah Lengkap (PDF)'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
