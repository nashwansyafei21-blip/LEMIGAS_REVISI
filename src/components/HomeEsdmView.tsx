import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  FileCheck2,
  FileSearch,
  FlaskConical,
  Microscope,
  Play,
  ShieldCheck,
  Sliders,
  X
} from 'lucide-react';
import {
  LABORATORIES_DATA,
  LEMIGAS_INFO,
  NEWS_DATA,
  PUBLICATIONS_DATA
} from '../data/lemigasData';
import { NavigationTab, NewsItem, PublicationItem, SampleTracking } from '../types';
import { downloadPublicationPdf } from '../utils/pdfGenerator';

interface HomeEsdmViewProps {
  lang: 'ID' | 'EN';
  onNavigateTab: (tab: NavigationTab) => void;
  onOpenSampleTracker: (sampleCode?: string) => void;
  onOpenTarifModal: () => void;
  onOpenShuModal: (sample?: SampleTracking) => void;
}

interface InfographicItem {
  id: string;
  kicker: string;
  title: string;
  metric: string;
  metricLabel: string;
  highlights: string[];
  accentBg: string;
  actionLabel: string;
  action: () => void;
}

interface VideoItem {
  id: string;
  title: string;
  duration: string;
  date: string;
  category: string;
  thumbnail: string;
  videoUrl: string;
  summary: string;
  highlights: string[];
}

export const HomeEsdmView: React.FC<HomeEsdmViewProps> = ({
  lang,
  onNavigateTab,
  onOpenSampleTracker,
  onOpenTarifModal,
  onOpenShuModal
}) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [quickSampleCode, setQuickSampleCode] = useState('');
  const [readingArticle, setReadingArticle] = useState<NewsItem | null>(null);
  const [activeInfographic, setActiveInfographic] = useState<InfographicItem | null>(null);
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);
  const [selectedPaper, setSelectedPaper] = useState<PublicationItem | null>(null);

  const heroSlides = [
    {
      kicker: lang === 'ID' ? 'Balai Besar Pengujian Minyak dan Gas Bumi' : 'Research and Testing Center for Oil and Gas',
      title:
        lang === 'ID'
          ? 'Pilar Pengujian Mutu dan Kedaulatan Energi Nasional'
          : 'National Pillar of Oil, Gas, and Energy Quality Testing',
      subtitle:
        lang === 'ID'
          ? 'Mengoperasikan 36 unit laboratorium pengujian dan kalibrasi terakreditasi KAN LP-001-IDN & LK-001-IDN sejak 11 Juni 1965.'
          : 'Operating 36 accredited testing and calibration laboratories (KAN LP-001-IDN & LK-001-IDN) since June 11, 1965.',
      ctaLabel: lang === 'ID' ? 'Jelajahi Laboratorium' : 'Explore Laboratories',
      ctaAction: () => onNavigateTab('laboratorium'),
      image: '/src/assets/images/hero_lemigas_lab_1797583351738.jpg'
    },
    {
      kicker: lang === 'ID' ? 'Program Transisi Energi Kementerian ESDM' : 'Ministry of Energy Transition Program',
      title:
        lang === 'ID'
          ? 'Pengawalan Mutu Mandatori Biofuel B35 hingga B40'
          : 'Quality Assurance for B35 to B40 Biofuel Mandate',
      subtitle:
        lang === 'ID'
          ? 'Pengujian stabilitas oksidasi, kandungan FAME, dan uji kinerja mesin CFR untuk menjamin keandalan bahan bakar nabati.'
          : 'Oxidation stability, FAME content, and CFR engine performance testing to guarantee biofuel reliability.',
      ctaLabel: lang === 'ID' ? 'Lihat Layanan Uji BBM' : 'View Fuel Services',
      ctaAction: () => onNavigateTab('layanan'),
      image: '/src/assets/images/news_biofuel_b40_1797583352912.jpg'
    },
    {
      kicker: lang === 'ID' ? 'Pelayanan Publik Digital PILT' : 'Integrated Digital Service Center (PILT)',
      title:
        lang === 'ID'
          ? 'Pelacakan Sampel Real-Time & Sertifikat Digital BSrE'
          : 'Real-Time Sample Tracking & Digital Certification',
      subtitle:
        lang === 'ID'
          ? 'Transparansi proses uji laboratorium dan simulasi tarif resmi BLU berpedoman pada PMK No. 171/PMK.05/2018.'
          : 'Transparent laboratory testing workflows and official BLU tariff simulation under PMK No. 171/PMK.05/2018.',
      ctaLabel: lang === 'ID' ? 'Lacak Sampel PILT' : 'Track PILT Sample',
      ctaAction: () => onOpenSampleTracker(),
      image: '/src/assets/images/hero_lemigas_refinery_1797583351844.jpg'
    }
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  const infographics: InfographicItem[] = [
    {
      id: 'info-1',
      kicker: 'Alur Layanan PILT',
      title: '5 Tahap Pengujian Sampel Online',
      metric: '98.6%',
      metricLabel: 'Ketepatan Waktu SLA',
      highlights: [
        '1. Penerimaan & verifikasi segel sampel di PILT',
        '2. Kaji ulang teknis & penetapan kode billing SIMPONI',
        '3. Pengujian instrumen terakreditasi KAN',
        '4. Validasi hasil oleh Manajer Teknis',
        '5. Penerbitan SHU digital ber-QR Code BSrE'
      ],
      accentBg: 'bg-neutral-900',
      actionLabel: 'Buka Pelacakan PILT',
      action: () => onOpenSampleTracker()
    },
    {
      id: 'info-2',
      kicker: 'Mandatori Biofuel',
      title: 'Kesiapan Uji Mutu Solar B35 & B40',
      metric: '42+',
      metricLabel: 'Parameter Uji Terakreditasi',
      highlights: [
        'Angka Setana Mesin CFR F5 (ASTM D613)',
        'Kandungan FAME Biodiesel (EN 14078)',
        'Filter Blocking Tendency & Stabilitas Oksidasi',
        'Kandungan Sulfur Ultra-Rendah (Euro 4/5)'
      ],
      accentBg: 'bg-stone-900',
      actionLabel: 'Lihat Layanan Pengujian',
      action: () => onNavigateTab('layanan')
    },
    {
      id: 'info-3',
      kicker: 'Transparansi PNBP BLU',
      title: 'Tarif Resmi PMK No. 171/2018',
      metric: '30+',
      metricLabel: 'Jenis Parameter Simulasi',
      highlights: [
        'Tarif transparan langsung dari regulasi Kemenkeu',
        'Pembayaran non-tunai melalui kode billing SIMPONI',
        'Bebas biaya perantara & pungutan liar (WBK/WBBM)',
        'Estimasi durasi hari kerja terukur sejak registrasi'
      ],
      accentBg: 'bg-neutral-800',
      actionLabel: 'Hitung Estimasi Biaya',
      action: onOpenTarifModal
    },
    {
      id: 'info-4',
      kicker: 'Standar Mutu Nasional',
      title: 'Akreditasi KAN Pertama di Indonesia',
      metric: 'LP-001',
      metricLabel: 'Sertifikasi ISO/IEC 17025',
      highlights: [
        'LP-001-IDN: Laboratorium Pengujian Migas',
        'LK-001-IDN: Laboratorium Kalibrasi & Metrologi',
        'LSPro-031-IDN: Sertifikasi Produk Pelumas NPT',
        'PUP-005-IDN: Penyelenggara Uji Profisiensi'
      ],
      accentBg: 'bg-neutral-950',
      actionLabel: 'Lihat Profil Akreditasi',
      action: () => onNavigateTab('profil')
    }
  ];

  const videos: VideoItem[] = [
    {
      id: 'vid-01',
      title: 'Mengenal Fasilitas Pengujian Biofuel B40 di Laboratorium BBM LEMIGAS',
      duration: '00:13',
      date: '26 Oktober 2026',
      category: 'Liputan Teknologi',
      thumbnail: '/src/assets/images/news_biofuel_b40_1797583352912.jpg',
      videoUrl: '/videos/biofuel_b40.mp4',
      summary:
        'Penjelasan proses pengujian angka setana, viskositas suhu rendah, dan ketahanan oksidasi campuran biodiesel B40 untuk sektor transportasi dan kelistrikan nasional.',
      highlights: [
        'Uji kinerja ruang bakar mesin diesel dengan CFR Engine',
        'Pemantauan kandungan air & monogliserida',
        'Kesesuaian spesifikasi Kepdirjen Migas terbaru'
      ]
    },
    {
      id: 'vid-02',
      title: 'Simulasi Penanggulangan Korosi Pipa Migas & Geothermal Bertekanan Tinggi',
      duration: '00:13',
      date: '19 Oktober 2026',
      category: 'Diseminasi Riset',
      thumbnail: '/src/assets/images/news_corrosion_pipeline_1797583352773.jpg',
      videoUrl: '/videos/korosi_hpht.mp4',
      summary:
        'Demonstrasi alat HPHT Autoclave dan Rotating Cylinder Electrode (RCE) di Laboratorium Korosi LEMIGAS untuk mengevaluasi efisiensi inhibitor korosi CO2 dan H2S.',
      highlights: [
        'Pengujian material baja karbon API 5L X65',
        'Simulasi laju alir fluida multifasa di pipa lepas pantai',
        'Analisis kerusakan logam dengan SEM-EDX'
      ]
    },
    {
      id: 'vid-03',
      title: 'Metrologi & Kalibrasi Custody Transfer Migas Tertelusur Standar Internasional',
      duration: '00:13',
      date: '12 Oktober 2026',
      category: 'Profil Layanan',
      thumbnail: '/src/assets/images/lab_calibration_metrology_1797583352572.jpg',
      videoUrl: '/videos/kalibrasi_lk001.mp4',
      summary:
        'Profil Laboratorium Kalibrasi LK-001-IDN LEMIGAS dalam menjaga akurasi instrumen tekanan, suhu, massa, dan meter arus di kilang maupun terminal migas.',
      highlights: [
        'Dead Weight Tester (DWT) presisi tinggi',
        'Kalibrasi on-site di stasiun metering dan tangki timbun',
        'Ketertelusuran ke Standar Nasional Satuan Ukuran (SNSU)'
      ]
    }
  ];

  const leadNews = NEWS_DATA[0];
  const secondaryNews = NEWS_DATA.slice(1, 4);
  const pressReleases = [
    {
      id: 'pr-1',
      date: '28 Oktober 2026',
      tag: 'Siaran Pers',
      title: 'LEMIGAS Pastikan Kualitas B40 Siap Diterapkan Penuh untuk Sektor Transportasi dan Pembangkit',
      article: NEWS_DATA[0]
    },
    {
      id: 'pr-2',
      date: '25 Oktober 2026',
      tag: 'Berita BLU',
      title: 'Perkuat Peran BLU, LEMIGAS Dampingi Pengawasan Kualitas Pengadaan Minyak Mentah Nasional',
      article: NEWS_DATA[1]
    },
    {
      id: 'pr-3',
      date: '21 Oktober 2026',
      tag: 'Diseminasi',
      title: 'Inovasi Penanggulangan Korosi Fasilitas Panas Bumi dan Pipa Migas Lepas Pantai',
      article: NEWS_DATA[2]
    },
    {
      id: 'pr-4',
      date: '15 Oktober 2026',
      tag: 'Pengumuman',
      title: 'KAN Perpanjang Akreditasi ISO/IEC 17025 LEMIGAS dengan 42 Ruang Lingkup Uji Baru',
      article: NEWS_DATA[3]
    }
  ];

  const flagshipLabs = [
    LABORATORIES_DATA[0],
    LABORATORIES_DATA[3],
    LABORATORIES_DATA[6]
  ];

  const handleQuickTrack = (e: React.FormEvent) => {
    e.preventDefault();
    onOpenSampleTracker(quickSampleCode.trim() || 'LMG-2026-BBM-0492');
  };

  return (
    <div className="bg-white text-slate-800">
      {/* 1. ESDM STYLE HERO CAROUSEL */}
      <section className="relative bg-slate-950 text-white overflow-hidden">
        <div className="relative h-[460px] sm:h-[510px] lg:h-[540px] w-full">
          {heroSlides.map((slide, idx) => (
            <div
              key={idx}
              className={`absolute inset-0 transition-opacity duration-700 ${
                idx === currentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              <img
                src={slide.image}
                alt={slide.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
              {/* Measured dark contrast scrim matching LEMIGAS charcoal-yellow aesthetic */}
              <div className="absolute inset-0 bg-gradient-to-r from-[#121212]/95 via-[#121212]/70 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#121212]/90 via-transparent to-black/25" />

              <div className="relative z-20 max-w-7xl mx-auto h-full px-4 sm:px-8 flex flex-col justify-center">
                <div className="max-w-2xl space-y-4">
                  <div className="w-14 h-1 bg-[#FFE100]" />
                  <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#FFE100]">
                    {slide.kicker}
                  </p>
                  <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold text-white tracking-tight leading-[1.15] text-balance">
                    {slide.title}
                  </h1>
                  <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl">
                    {slide.subtitle}
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={slide.ctaAction}
                      className="inline-flex items-center gap-2 bg-[#FFE100] hover:bg-amber-300 text-slate-950 font-bold text-sm px-6 py-3 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>{slide.ctaLabel}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Left / Right Controls */}
          <button
            type="button"
            onClick={() => setCurrentSlide((prev) => (prev === 0 ? heroSlides.length - 1 : prev - 1))}
            aria-label="Slide sebelumnya"
            className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-30 p-2.5 rounded-full bg-black/40 hover:bg-black/70 text-white border border-white/20 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setCurrentSlide((prev) => (prev + 1) % heroSlides.length)}
            aria-label="Slide berikutnya"
            className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-30 p-2.5 rounded-full bg-black/40 hover:bg-black/70 text-white border border-white/20 transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Bottom Bar Indicators */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2">
            {heroSlides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setCurrentSlide(i)}
                aria-label={`Slide ${i + 1}`}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === currentSlide ? 'w-10 bg-[#FFE100]' : 'w-4 bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 2. KANAL LAYANAN PUBLIK & APLIKASI TERPADU (ESDM QUICK LINKS STRIP) */}
      <section className="bg-slate-50 border-b border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-neutral-900 tracking-tight">
                {lang === 'ID' ? 'Layanan Publik & Aplikasi LEMIGAS' : 'LEMIGAS Public Services & Portals'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                {lang === 'ID'
                  ? 'Akses cepat layanan pengujian laboratorium, simulasi tarif BLU, dan verifikasi sertifikat.'
                  : 'Quick access to laboratory testing, BLU tariff simulation, and certificate verification.'}
              </p>
            </div>

            {/* Inline Quick Sample Lookup */}
            <form onSubmit={handleQuickTrack} className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <FileSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={quickSampleCode}
                  onChange={(e) => setQuickSampleCode(e.target.value)}
                  placeholder="Lacak No. Sampel (LMG-2026-...)"
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 bg-[#FFE100] hover:bg-amber-400 text-neutral-950 font-bold text-xs rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Lacak
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <button
              type="button"
              onClick={() => onOpenSampleTracker()}
              className="bg-white hover:border-amber-500 border border-slate-200 rounded-xl p-4 text-left transition-all group flex items-start gap-3.5"
            >
              <span className="p-2.5 rounded-lg bg-[#FFE100] text-neutral-950 flex-shrink-0">
                <FileSearch className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-amber-800 transition-colors">
                  PILT Online
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                  Registrasi & pelacakan status sampel uji
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenTarifModal}
              className="bg-white hover:border-amber-500 border border-slate-200 rounded-xl p-4 text-left transition-all group flex items-start gap-3.5"
            >
              <span className="p-2.5 rounded-lg bg-amber-100 text-amber-800 flex-shrink-0">
                <Sliders className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-amber-800 transition-colors">
                  Tarif Layanan BLU
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                  Simulasi biaya sesuai PMK 171/2018
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenShuModal()}
              className="bg-white hover:border-amber-500 border border-slate-200 rounded-xl p-4 text-left transition-all group flex items-start gap-3.5"
            >
              <span className="p-2.5 rounded-lg bg-[#FFE100] text-neutral-950 flex-shrink-0">
                <FileCheck2 className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-amber-800 transition-colors">
                  Validasi SHU
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                  Cek Sertifikat Hasil Uji digital BSrE
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('laboratorium')}
              className="bg-white hover:border-amber-500 border border-slate-200 rounded-xl p-4 text-left transition-all group flex items-start gap-3.5"
            >
              <span className="p-2.5 rounded-lg bg-neutral-900 text-[#FFE100] flex-shrink-0">
                <Microscope className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-amber-800 transition-colors">
                  36 Laboratorium
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                  Terakreditasi KAN LP-001 & LK-001
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('ppid')}
              className="bg-white hover:border-amber-500 border border-slate-200 rounded-xl p-4 text-left transition-all group flex items-start gap-3.5"
            >
              <span className="p-2.5 rounded-lg bg-amber-100 text-amber-800 flex-shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-amber-800 transition-colors">
                  PPID & ESDM 136
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                  Informasi publik, WBS & SP4N LAPOR!
                </p>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* 3. BERITA TERKINI & SIARAN PERS (ESDM 2-COLUMN EDITORIAL GRID) */}
      <section className="py-12 sm:py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left Column (7 cols): Berita Terkini */}
            <div className="lg:col-span-7 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div className="flex items-center gap-3">
                  <span className="w-2 h-6 bg-[#FFE100] block rounded-xs" />
                  <h2 className="text-xl sm:text-2xl font-extrabold text-neutral-900 tracking-tight">
                    Berita Terkini
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab('berita')}
                  className="text-xs sm:text-sm font-semibold text-amber-700 hover:underline flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <span>Indeks Berita</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Lead Story */}
              <article
                onClick={() => setReadingArticle(leadNews)}
                className="group cursor-pointer space-y-3 pb-6 border-b border-slate-200"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-slate-100">
                  <img
                    src={leadNews.image}
                    alt={leadNews.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-amber-700">{leadNews.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{leadNews.date}</span>
                  <span aria-hidden="true">·</span>
                  <span>{leadNews.readTime}</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 group-hover:text-amber-700 transition-colors leading-snug text-balance">
                  {leadNews.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {leadNews.summary}
                </p>
              </article>

              {/* Secondary News List */}
              <div className="divide-y divide-slate-200">
                {secondaryNews.map((item) => (
                  <article
                    key={item.id}
                    onClick={() => setReadingArticle(item)}
                    className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row gap-4 cursor-pointer group"
                  >
                    <div className="sm:w-44 aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 flex-shrink-0">
                      <img
                        src={item.image}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="flex-1 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-amber-700">{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.date}</span>
                      </div>
                      <h4 className="text-base font-bold text-slate-900 group-hover:text-amber-700 transition-colors leading-snug">
                        {item.title}
                      </h4>
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {item.summary}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Right Column (5 cols): Siaran Pers & Pengumuman */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2 h-6 bg-[#FFE100] block rounded-xs" />
                    <h2 className="text-lg sm:text-xl font-extrabold text-neutral-900 tracking-tight">
                      Siaran Pers
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('berita')}
                    className="text-xs font-semibold text-amber-700 hover:underline"
                  >
                    Semua Rilis
                  </button>
                </div>

                <div className="divide-y divide-slate-200">
                  {pressReleases.map((pr) => (
                    <button
                      key={pr.id}
                      type="button"
                      onClick={() => setReadingArticle(pr.article)}
                      className="w-full text-left py-3.5 first:pt-0 last:pb-0 group block"
                    >
                      <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                        <span className="font-semibold text-slate-700">{pr.tag}</span>
                        <span aria-hidden="true">·</span>
                        <span>{pr.date}</span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 group-hover:text-amber-700 transition-colors leading-snug">
                        {pr.title}
                      </h3>
                    </button>
                  ))}
                </div>
              </div>

              {/* Maklumat & Indeks Kepuasan Masyarakat Block */}
              <div className="bg-neutral-900 text-white rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#FFE100]">
                    Maklumat Pelayanan Publik BLU
                  </span>
                  <span className="text-xs font-mono tabular-nums text-slate-300">
                    ISO 9001:2015
                  </span>
                </div>
                <p className="text-sm font-semibold leading-relaxed text-slate-100">
                  Komitmen pelayanan pengujian dan kalibrasi migas yang akurat, transparan, dan bebas gratifikasi.
                </p>
                <div className="grid grid-cols-2 gap-4 pt-3 border-t border-white/15">
                  <div>
                    <span className="text-2xl font-extrabold text-[#FFE100] font-mono tabular-nums block">
                      {LEMIGAS_INFO.stats.customerSatisfactionIndex}
                    </span>
                    <span className="text-xs text-slate-300">Indeks Kepuasan (IKM)</span>
                  </div>
                  <div>
                    <span className="text-2xl font-extrabold text-white font-mono tabular-nums block">
                      {LEMIGAS_INFO.stats.onTimeRate}
                    </span>
                    <span className="text-xs text-slate-300">Ketepatan Waktu SHU</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab('profil')}
                  className="text-xs font-bold text-[#FFE100] hover:underline inline-flex items-center gap-1"
                >
                  <span>Baca Profil & Maklumat Lengkap</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. INFOGRAFIS & CAPAIAN ENERGI (ESDM DATA SECTION) */}
      <section className="py-12 sm:py-16 bg-slate-50 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="flex items-center gap-3">
              <span className="w-2 h-7 bg-[#FFE100] block rounded-xs" />
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-neutral-900 tracking-tight">
                  Infografis & Data Layanan LEMIGAS
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Ringkasan visual standar mutu energi, prosedur pengujian PILT, dan capaian kinerja tahunan.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenTarifModal}
              className="text-xs sm:text-sm font-semibold text-amber-700 hover:underline flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span>Simulasi Tarif PMK 171</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 4 Visual Infographic Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {infographics.map((info) => (
              <div
                key={info.id}
                onClick={() => setActiveInfographic(info)}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-amber-500 transition-all cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className={`${info.accentBg} text-white p-5 space-y-2`}>
                    <span className="text-xs font-semibold text-[#FFE100] block">
                      {info.kicker}
                    </span>
                    <div className="text-3xl font-extrabold font-mono tabular-nums text-white">
                      {info.metric}
                    </div>
                    <span className="text-xs text-slate-200 block">{info.metricLabel}</span>
                  </div>
                  <div className="p-5 space-y-3">
                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-amber-700 transition-colors">
                      {info.title}
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-600">
                      {info.highlights.slice(0, 3).map((hl, i) => (
                        <li key={i} className="leading-snug">
                          {hl}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="px-5 pb-4 pt-2 border-t border-slate-100 text-xs font-bold text-amber-700 flex items-center justify-between">
                  <span>Lihat Infografis</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            ))}
          </div>

          {/* Clean 4-Column KPI Strip */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center sm:text-left">
            <div>
              <span className="text-2xl sm:text-3xl font-extrabold text-neutral-900 font-mono tabular-nums block">
                {LEMIGAS_INFO.stats.samplesTestedYearly}
              </span>
              <span className="text-xs text-slate-600 mt-1 block">Sampel Migas Diuji per Tahun</span>
            </div>
            <div className="sm:border-l sm:border-slate-200 sm:pl-6">
              <span className="text-2xl sm:text-3xl font-extrabold text-amber-700 font-mono tabular-nums block">
                {LEMIGAS_INFO.stats.accreditedLabs}
              </span>
              <span className="text-xs text-slate-600 mt-1 block">Laboratorium Terakreditasi KAN</span>
            </div>
            <div className="sm:border-l sm:border-slate-200 sm:pl-6">
              <span className="text-2xl sm:text-3xl font-extrabold text-neutral-900 font-mono tabular-nums block">
                {LEMIGAS_INFO.stats.expertScientists}
              </span>
              <span className="text-xs text-slate-600 mt-1 block">Peneliti & Penguji Tersertifikasi</span>
            </div>
            <div className="sm:border-l sm:border-slate-200 sm:pl-6">
              <span className="text-2xl sm:text-3xl font-extrabold text-amber-700 font-mono tabular-nums block">
                {LEMIGAS_INFO.stats.partnerIndustries}
              </span>
              <span className="text-xs text-slate-600 mt-1 block">Mitra Industri & KKKS Nasional</span>
            </div>
          </div>
        </div>
      </section>

      {/* 5. LABORATORIUM UNGGULAN & PUBLIKASI ILMIAH */}
      <section className="py-12 sm:py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-12">
          {/* Flagship Labs */}
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3">
                <span className="w-2 h-7 bg-[#FFE100] block rounded-xs" />
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-neutral-900 tracking-tight">
                    Laboratorium Pengujian & Kalibrasi
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    Fasilitas pengujian hulu, hilir, dan metrologi berstandar SNI ISO/IEC 17025:2017.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('laboratorium')}
                className="text-xs sm:text-sm font-semibold text-amber-700 hover:underline flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <span>Lihat Seluruh Laboratorium</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {flagshipLabs.map((lab) => (
                <div
                  key={lab.id}
                  onClick={() => onNavigateTab('laboratorium')}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-amber-500 transition-all cursor-pointer group flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[4/3] w-full bg-slate-100 overflow-hidden">
                      <img
                        src={lab.image}
                        alt={lab.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-5 space-y-2">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-amber-700">{lab.kanAccreditation}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 group-hover:text-amber-700 transition-colors leading-snug">
                        {lab.name}
                      </h3>
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {lab.description}
                      </p>
                    </div>
                  </div>
                  <div className="px-5 pb-4 pt-2 border-t border-slate-100 text-xs font-bold text-amber-700 flex items-center justify-between">
                    <span>Detail Instrumen Lab</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Scientific Publications (LPMGB & SCOG) */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3">
                <BookOpen className="w-5 h-5 text-amber-700" />
                <div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-neutral-900">
                    Publikasi Ilmiah & Jurnal Migas (LPMGB & SCOG)
                  </h2>
                  <p className="text-xs text-slate-600">
                    Karya tulis ilmiah peneliti dan perekayasa LEMIGAS terakreditasi SINTA 2.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('publikasi')}
                className="text-xs font-bold text-amber-700 hover:underline flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <span>Repositori Jurnal</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-200">
              {PUBLICATIONS_DATA.slice(0, 3).map((pub) => (
                <div
                  key={pub.id}
                  onClick={() => setSelectedPaper(pub)}
                  className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer group"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-bold text-amber-700">{pub.journal}</span>
                      <span aria-hidden="true">·</span>
                      <span>{pub.volume}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">DOI: {pub.doi}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-amber-700 transition-colors">
                      {pub.title}
                    </h3>
                  </div>
                  <span className="text-xs font-bold text-amber-700 whitespace-nowrap shrink-0">
                    Abstrak →
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. GALERI VIDEO & SINERGI KEMENTERIAN ESDM */}
      <section className="py-12 sm:py-16 bg-slate-50 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-8">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div className="flex items-center gap-3">
              <span className="w-2 h-6 bg-[#FFE100] block rounded-xs" />
              <h2 className="text-xl sm:text-2xl font-extrabold text-neutral-900 tracking-tight">
                Galeri Video & Diseminasi Teknologi
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('berita')}
              className="text-xs sm:text-sm font-semibold text-amber-700 hover:underline"
            >
              Media Center
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {videos.map((vid) => (
              <div
                key={vid.id}
                onClick={() => setActiveVideo(vid)}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-amber-500 transition-all cursor-pointer group"
              >
                <div className="relative aspect-video bg-slate-900 overflow-hidden">
                  <img
                    src={vid.thumbnail}
                    alt={vid.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 opacity-90"
                  />
                  <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                    <span className="w-12 h-12 rounded-full bg-[#FFE100] text-slate-950 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    </span>
                  </div>
                  <span className="absolute bottom-2.5 right-2.5 bg-black/75 text-white font-mono text-[11px] px-2 py-0.5 rounded">
                    {vid.duration}
                  </span>
                </div>
                <div className="p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-amber-700">{vid.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{vid.date}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-amber-700 transition-colors leading-snug">
                    {vid.title}
                  </h3>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* MODAL: Article Reader */}
      {readingArticle && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="relative h-56 w-full bg-slate-900">
              <img
                src={readingArticle.image}
                alt={readingArticle.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />
              <button
                type="button"
                onClick={() => setReadingArticle(null)}
                className="absolute top-4 right-4 bg-black/50 text-white hover:bg-black/80 p-2 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-4 left-6 right-6 text-white">
                <span className="text-xs font-semibold text-[#FFE100]">
                  {readingArticle.category} · {readingArticle.date}
                </span>
                <h3 className="text-lg sm:text-xl font-bold leading-snug mt-1">
                  {readingArticle.title}
                </h3>
              </div>
            </div>
            <div className="p-6 space-y-4 text-sm text-slate-700 leading-relaxed">
              <p className="text-xs text-slate-500 border-b border-slate-200 pb-3">
                {readingArticle.author} · {readingArticle.readTime}
              </p>
              <p className="font-semibold text-slate-900">{readingArticle.summary}</p>
              <p>{readingArticle.content}</p>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setReadingArticle(null)}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-neutral-900 text-[#FFE100]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Infographic Detail */}
      {activeInfographic && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden">
            <div className={`${activeInfographic.accentBg} text-white p-6 flex items-start justify-between`}>
              <div>
                <span className="text-xs font-semibold text-[#FFE100]">{activeInfographic.kicker}</span>
                <h3 className="text-xl font-extrabold mt-1">{activeInfographic.title}</h3>
                <div className="text-3xl font-extrabold font-mono mt-3">
                  {activeInfographic.metric}{' '}
                  <span className="text-xs font-sans font-normal text-slate-200">
                    {activeInfographic.metricLabel}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveInfographic(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs sm:text-sm text-slate-700">
              <h4 className="font-bold text-slate-900">Poin Informasi Utama:</h4>
              <ul className="space-y-2">
                {activeInfographic.highlights.map((hl, i) => (
                  <li key={i} className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                    {hl}
                  </li>
                ))}
              </ul>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveInfographic(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-200"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  const fn = activeInfographic.action;
                  setActiveInfographic(null);
                  fn();
                }}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-[#FFE100] hover:bg-amber-400 text-neutral-950"
              >
                {activeInfographic.actionLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Playable Video Player */}
      {activeVideo && (
        <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden">
            <div className="bg-neutral-900 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#FFE100]">{activeVideo.category}</span>
                <span className="text-slate-400 text-xs">·</span>
                <span className="text-xs text-slate-200">{activeVideo.date}</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                aria-label="Tutup pemutar video"
                className="text-slate-300 hover:text-white p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="relative aspect-video bg-black">
              <video
                key={activeVideo.id}
                src={activeVideo.videoUrl}
                poster={activeVideo.thumbnail}
                controls
                autoPlay
                playsInline
                className="w-full h-full object-contain"
              >
                Browser Anda tidak mendukung pemutar video HTML5.
              </video>
            </div>
            <div className="p-6 space-y-3 text-xs sm:text-sm text-slate-700">
              <h3 className="text-base sm:text-lg font-bold text-neutral-900">
                {activeVideo.title}
              </h3>
              <p>{activeVideo.summary}</p>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1.5">
                <strong className="text-slate-900 block text-xs">Pokok Bahasan:</strong>
                {activeVideo.highlights.map((h, i) => (
                  <p key={i} className="text-xs text-slate-600">
                    • {h}
                  </p>
                ))}
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <a
                href={activeVideo.videoUrl}
                download
                className="text-xs font-bold text-amber-700 hover:underline inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Video (MP4)</span>
              </a>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-neutral-900 text-[#FFE100]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Paper Abstract */}
      {selectedPaper && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="text-xs font-bold text-amber-700">
                {selectedPaper.journal} · {selectedPaper.volume}
              </span>
              <button
                type="button"
                onClick={() => setSelectedPaper(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <h3 className="text-lg font-bold text-neutral-900">{selectedPaper.title}</h3>
            <p className="text-xs text-slate-500">
              Penulis: {selectedPaper.authors.join(', ')} · DOI: {selectedPaper.doi}
            </p>
            <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200">
              {selectedPaper.abstract}
            </p>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedPaper(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedPaper(null);
                  onNavigateTab('publikasi');
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-neutral-900 hover:bg-neutral-800 text-white cursor-pointer"
              >
                Buka Repositori Jurnal
              </button>
              <button
                type="button"
                onClick={() => downloadPublicationPdf(selectedPaper)}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-[#FFE100] hover:bg-amber-400 text-neutral-950 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
