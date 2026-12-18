import React, { useState } from 'react';
import {
  ChevronDown,
  FileSearch,
  Menu,
  Phone,
  Search,
  Sliders,
  X
} from 'lucide-react';
import { NavigationTab } from '../types';

interface HeaderProps {
  currentTab: NavigationTab;
  setCurrentTab: (tab: NavigationTab) => void;
  onSelectSubTab?: (tab: NavigationTab, subTab?: string) => void;
  onOpenSampleTracker: (sampleCode?: string) => void;
  onOpenTarifModal: () => void;
  fontSizeLevel?: number;
  setFontSizeLevel?: React.Dispatch<React.SetStateAction<number>>;
  lang: 'ID' | 'EN';
  setLang: (lang: 'ID' | 'EN') => void;
}

interface NavSubItem {
  label: string;
  targetTab: NavigationTab;
  subTab?: string;
  action?: () => void;
}

interface NavItem {
  id: NavigationTab;
  label: string;
  dropdown?: NavSubItem[];
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  setCurrentTab,
  onSelectSubTab,
  onOpenSampleTracker,
  onOpenTarifModal,
  lang,
  setLang
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');

  const navItems: NavItem[] = [
    {
      id: 'beranda',
      label: lang === 'ID' ? 'Beranda' : 'Home'
    },
    {
      id: 'profil',
      label: lang === 'ID' ? 'Profil' : 'Profile',
      dropdown: [
        { label: lang === 'ID' ? 'Sejarah & Kilas Balik LEMIGAS' : 'History & Heritage', targetTab: 'profil', subTab: 'sejarah' },
        { label: lang === 'ID' ? 'Visi, Misi & Tata Nilai BerAKHLAK' : 'Vision, Mission & Values', targetTab: 'profil', subTab: 'visimisi' },
        { label: lang === 'ID' ? 'Tugas Pokok & Fungsi (TUSI)' : 'Core Duties & Functions', targetTab: 'profil', subTab: 'tusi' },
        { label: lang === 'ID' ? 'Struktur Organisasi & Pimpinan' : 'Leadership & Organization', targetTab: 'profil', subTab: 'struktur' },
        { label: lang === 'ID' ? 'Akreditasi & Sertifikasi Mutu KAN' : 'KAN Accreditations', targetTab: 'profil', subTab: 'akreditasi' },
        { label: lang === 'ID' ? 'Maklumat Pelayanan Publik' : 'Service Charter', targetTab: 'profil', subTab: 'maklumat' }
      ]
    },
    {
      id: 'layanan',
      label: lang === 'ID' ? 'Layanan' : 'Services',
      dropdown: [
        { label: lang === 'ID' ? 'Pengujian BBM & Biofuel (B35/B40)' : 'Fuel & Biofuel Testing', targetTab: 'layanan', subTab: 'bbm' },
        { label: lang === 'ID' ? 'Pengujian Minyak Pelumas & NPT' : 'Lubricants Testing', targetTab: 'layanan', subTab: 'pelumas' },
        { label: lang === 'ID' ? 'Pengujian Gas Bumi & LPG Pipa' : 'Natural Gas & LPG Analysis', targetTab: 'layanan', subTab: 'gas' },
        { label: lang === 'ID' ? 'Analisis Batuan & Fluida Reservoir PVT' : 'Core & PVT Analysis', targetTab: 'layanan', subTab: 'hulu' },
        { label: lang === 'ID' ? 'Pengujian Korosi & Metalurgi Pipa' : 'Corrosion & Metallurgy', targetTab: 'layanan', subTab: 'hulu' },
        { label: lang === 'ID' ? 'Jasa Kalibrasi & Metrologi (LK-001)' : 'Calibration Services', targetTab: 'layanan', subTab: 'kalibrasi' },
        { label: lang === 'ID' ? 'Kalkulator Tarif BLU (PMK 171)' : 'BLU Tariff Calculator', targetTab: 'tarif', action: onOpenTarifModal }
      ]
    },
    {
      id: 'laboratorium',
      label: lang === 'ID' ? 'Laboratorium' : 'Laboratories',
      dropdown: [
        { label: lang === 'ID' ? 'Divisi Laboratorium Hilir Migas' : 'Downstream Labs', targetTab: 'laboratorium', subTab: 'hilir' },
        { label: lang === 'ID' ? 'Divisi Laboratorium Hulu Migas' : 'Upstream Exploration Labs', targetTab: 'laboratorium', subTab: 'hulu' },
        { label: lang === 'ID' ? 'Divisi Korosi, Kalibrasi & Lingkungan' : 'Support & Calibration Labs', targetTab: 'laboratorium', subTab: 'penunjang' }
      ]
    },
    {
      id: 'publikasi',
      label: lang === 'ID' ? 'Publikasi' : 'Publications',
      dropdown: [
        { label: lang === 'ID' ? 'Jurnal Ilmiah LPMGB (SINTA 2)' : 'LPMGB Journal', targetTab: 'publikasi', subTab: 'LPMGB' },
        { label: lang === 'ID' ? 'Scientific Contributions Oil & Gas (SCOG)' : 'SCOG Journal', targetTab: 'publikasi', subTab: 'SCOG' },
        { label: lang === 'ID' ? 'Berita, Kegiatan & Siaran Pers' : 'News & Press Releases', targetTab: 'berita' },
        { label: lang === 'ID' ? 'Keterbukaan Informasi Publik (PPID)' : 'Public Information (PPID)', targetTab: 'ppid' }
      ]
    },
    {
      id: 'pilt',
      label: 'PILT Online'
    },
    {
      id: 'kontak',
      label: 'ESDM 136'
    }
  ];

  const handleSelectNav = (tabId: NavigationTab, customAction?: () => void, subTab?: string) => {
    if (customAction) {
      customAction();
    } else if (onSelectSubTab) {
      onSelectSubTab(tabId, subTab);
    } else {
      setCurrentTab(tabId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setActiveDropdown(null);
    setMobileMenuOpen(false);
  };

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = globalSearchQuery.trim().toLowerCase();
    if (!q) return;

    if (q.startsWith('lmg-') || q.includes('sampel') || q.includes('shu') || q.includes('lacak')) {
      onOpenSampleTracker(globalSearchQuery.trim());
    } else if (q.includes('tarif') || q.includes('harga') || q.includes('biaya') || q.includes('pmk')) {
      onOpenTarifModal();
    } else if (q.includes('lab') || q.includes('kalibrasi') || q.includes('instrumen')) {
      handleSelectNav('laboratorium');
    } else if (q.includes('jurnal') || q.includes('lpmgb') || q.includes('scog')) {
      handleSelectNav('publikasi');
    } else if (q.includes('berita') || q.includes('b40') || q.includes('siaran')) {
      handleSelectNav('berita');
    } else if (q.includes('ppid') || q.includes('kontak') || q.includes('alamat')) {
      handleSelectNav('kontak');
    } else {
      handleSelectNav('layanan');
    }
    setSearchOpen(false);
    setGlobalSearchQuery('');
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-white shadow-sm">
      {/* 1. Bright ESDM Yellow Utility Top Bar */}
      <div className="bg-[#FFE100] text-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-9 sm:h-10 flex items-center justify-end gap-5 sm:gap-6">
          {/* Search Trigger */}
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label={lang === 'ID' ? 'Cari di portal LEMIGAS' : 'Search LEMIGAS portal'}
            className="p-1.5 rounded-md text-slate-900 hover:bg-black/5 transition-colors flex items-center justify-center"
          >
            {searchOpen ? (
              <X className="w-4 h-4 stroke-[2.25]" />
            ) : (
              <Search className="w-4 h-4 stroke-[2.25]" />
            )}
          </button>

          {/* Language Switcher: ID | EN */}
          <div className="flex items-center gap-1.5 text-xs sm:text-[13px] font-bold text-slate-900 whitespace-nowrap shrink-0">
            <button
              type="button"
              onClick={() => setLang('ID')}
              className={`transition-opacity ${
                lang === 'ID' ? 'text-slate-950 font-extrabold' : 'text-slate-700 font-semibold hover:text-slate-950'
              }`}
            >
              ID
            </button>
            <span className="text-slate-800 font-medium" aria-hidden="true">|</span>
            <button
              type="button"
              onClick={() => setLang('EN')}
              className={`transition-opacity ${
                lang === 'EN' ? 'text-slate-950 font-extrabold' : 'text-slate-700 font-semibold hover:text-slate-950'
              }`}
            >
              EN
            </button>
          </div>

          {/* Call 136 Action */}
          <a
            href="tel:136"
            className="flex items-center gap-2 whitespace-nowrap shrink-0 group"
          >
            <span className="w-6 h-6 rounded-full bg-neutral-950 text-[#FFE100] flex items-center justify-center shadow-xs group-hover:bg-neutral-800 transition-colors">
              <Phone className="w-3 h-3 fill-current" />
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-neutral-950 group-hover:text-neutral-700 tracking-tight">
              Call 136
            </span>
          </a>
        </div>
      </div>

      {/* 2. Main Clean White Navigation Bar */}
      <div className="bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 sm:h-[74px] flex items-center justify-between gap-6">
          {/* Left: Official ESDM Emblem + Wordmark */}
          <button
            type="button"
            onClick={() => handleSelectNav('beranda')}
            className="flex items-center gap-3 text-left whitespace-nowrap shrink-0 group focus:outline-none"
          >
            {/* Kementerian ESDM Shield Logo */}
            <svg
              viewBox="0 0 120 120"
              className="w-10 h-10 sm:w-12 sm:h-12 flex-shrink-0"
              aria-hidden="true"
            >
              {/* Outer Shield */}
              <path
                d="M60 8 L108 30 L102 82 C99 98 80 109 60 114 C40 109 21 98 18 82 L12 30 Z"
                fill="#FFE100"
                stroke="#0A0A0A"
                strokeWidth="7"
                strokeLinejoin="round"
              />
              {/* Inner Crosshairs */}
              <line x1="60" y1="14" x2="60" y2="108" stroke="#0A0A0A" strokeWidth="5.5" />
              <line x1="17" y1="58" x2="103" y2="58" stroke="#0A0A0A" strokeWidth="5.5" />
              {/* Top-left Pickaxe/Hammer symbol */}
              <path
                d="M27 38 Q39 27 50 32 M38 30 L48 52"
                fill="none"
                stroke="#0A0A0A"
                strokeWidth="5"
                strokeLinecap="round"
              />
              {/* Top-right Flame / Oil Drop symbol */}
              <path
                d="M78 24 C86 34 89 45 81 51 C74 56 69 47 73 36 C74 32 76 28 78 24 Z"
                fill="#0A0A0A"
              />
              {/* Bottom-left Radiating Lines */}
              <path
                d="M52 68 Q34 72 28 84 M53 79 Q40 84 36 94 M54 90 Q46 95 45 102"
                fill="none"
                stroke="#0A0A0A"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              {/* Bottom-right Lightning / Energy Bolt */}
              <path
                d="M76 66 L67 82 L76 82 L70 99 L88 78 L78 78 Z"
                fill="#0A0A0A"
              />
            </svg>

            {/* Stacked Wordmark matching ESDM screenshot */}
            <div className="flex flex-col">
              <span className="text-[10px] sm:text-[11px] font-bold tracking-[0.04em] text-slate-900 uppercase leading-none">
                KEMENTERIAN ESDM
              </span>
              <span className="text-xl sm:text-[23px] font-black tracking-tight text-slate-950 leading-none mt-1 group-hover:text-amber-700 transition-colors">
                LEMIGAS
              </span>
            </div>
          </button>

          {/* Right: Clean Single-Line Navigation Links */}
          <nav className="hidden lg:flex items-center gap-6 xl:gap-7" aria-label="Navigasi Utama">
            {navItems.map((item) => {
              const isActive =
                currentTab === item.id ||
                (item.dropdown && item.dropdown.some((sub) => sub.targetTab === currentTab));
              const hasDropdown = Boolean(item.dropdown && item.dropdown.length > 0);

              return (
                <div
                  key={item.id}
                  className="relative"
                  onMouseEnter={() => hasDropdown && setActiveDropdown(item.id)}
                  onMouseLeave={() => hasDropdown && setActiveDropdown(null)}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    className={`flex items-center gap-1.5 py-2 text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 cursor-pointer ${
                      isActive
                        ? 'text-neutral-950 border-[#FFE100] font-bold'
                        : 'text-slate-800 border-transparent hover:text-amber-700'
                    }`}
                  >
                    <span>{item.label}</span>
                    {hasDropdown && (
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-150 ${
                          activeDropdown === item.id ? 'rotate-180 text-amber-700' : 'text-slate-600'
                        }`}
                      />
                    )}
                  </button>

                  {/* Clean Dropdown Menu with seamless hover bridge */}
                  {hasDropdown && activeDropdown === item.id && (
                    <div className="absolute top-full right-0 xl:left-0 pt-1.5 z-50">
                      <div className="w-72 bg-white text-slate-800 rounded-xl shadow-xl border border-amber-200/80 py-2">
                        {item.dropdown?.map((sub, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleSelectNav(sub.targetTab, sub.action, sub.subTab)}
                            className="w-full text-left px-4 py-2.5 text-[13px] font-medium text-slate-700 hover:bg-amber-50 hover:text-amber-800 transition-colors flex items-center justify-between cursor-pointer"
                          >
                            <span>{sub.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Mobile Menu Toggle */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="p-2 rounded-lg text-slate-800 hover:bg-slate-100 border border-slate-200"
              aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* 3. Expandable Global Search Bar (triggered by Search Icon in Yellow Bar) */}
      {searchOpen && (
        <div className="bg-slate-50 border-b border-slate-200 px-4 sm:px-8 py-4 shadow-md">
          <div className="max-w-4xl mx-auto">
            <form onSubmit={handleGlobalSearch} className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={globalSearchQuery}
                  onChange={(e) => setGlobalSearchQuery(e.target.value)}
                  placeholder={
                    lang === 'ID'
                      ? 'Cari nomor sampel PILT (contoh: LMG-2026-BBM-0492), tarif uji, laboratorium, atau jurnal...'
                      : 'Search PILT sample ID, testing tariffs, laboratories, or publications...'
                  }
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#FFE100] hover:bg-amber-400 text-neutral-950 font-bold text-sm rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {lang === 'ID' ? 'Cari' : 'Search'}
              </button>
            </form>
            <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <span>{lang === 'ID' ? 'Akses Cepat:' : 'Quick Links:'}</span>
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  onOpenSampleTracker('LMG-2026-BBM-0492');
                }}
                className="text-amber-800 hover:underline font-semibold"
              >
                LMG-2026-BBM-0492
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  onOpenTarifModal();
                }}
                className="text-amber-800 hover:underline font-semibold"
              >
                {lang === 'ID' ? 'Simulasi Tarif PMK 171' : 'BLU Tariff Calculator'}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  handleSelectNav('laboratorium');
                }}
                className="text-amber-800 hover:underline font-semibold"
              >
                {lang === 'ID' ? 'Laboratorium KAN' : 'KAN Laboratories'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 top-[100px] sm:top-[114px] bg-slate-900/50 backdrop-blur-xs z-50">
          <div className="bg-white w-full max-w-sm h-full overflow-y-auto p-5 shadow-2xl flex flex-col justify-between">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenSampleTracker();
                  }}
                  className="p-2.5 bg-[#FFE100] text-slate-950 font-bold rounded-lg text-xs flex items-center justify-center gap-1.5"
                >
                  <FileSearch className="w-4 h-4" />
                  <span>Lacak Sampel</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenTarifModal();
                  }}
                  className="p-2.5 bg-neutral-900 text-[#FFE100] font-bold rounded-lg text-xs flex items-center justify-center gap-1.5"
                >
                  <Sliders className="w-4 h-4" />
                  <span>Tarif BLU</span>
                </button>
              </div>

              <ul className="space-y-1 pt-2 border-t border-slate-100">
                {navItems.map((item) => {
                  const isActive = currentTab === item.id;
                  return (
                    <li key={item.id} className="space-y-1">
                      <button
                        type="button"
                        onClick={() => handleSelectNav(item.id)}
                        className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors flex items-center justify-between ${
                          isActive
                            ? 'bg-amber-100 text-neutral-950'
                            : 'text-slate-800 hover:bg-amber-50'
                        }`}
                      >
                        <span>{item.label}</span>
                      </button>
                      {item.dropdown && (
                        <div className="pl-4 space-y-0.5">
                          {item.dropdown.map((sub, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleSelectNav(sub.targetTab, sub.action, sub.subTab)}
                              className="w-full text-left px-3 py-1.5 text-xs text-slate-600 hover:text-amber-800 block cursor-pointer"
                            >
                              {sub.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="pt-5 border-t border-slate-200 text-xs text-slate-500 space-y-1">
              <p className="font-semibold text-slate-800">Balai Besar Pengujian Migas LEMIGAS</p>
              <p>Jl. Ciledug Raya Kav. 109, Jakarta Selatan</p>
              <p className="text-amber-800 font-bold pt-1">Contact Center ESDM: 136</p>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
