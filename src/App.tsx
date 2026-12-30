/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useState, useEffect } from 'react';
import { 
  Building2, 
  ChevronRight, 
  Clock, 
  Droplet, 
  FileCheck2, 
  FileSearch, 
  Flame, 
  FlaskConical, 
  Home, 
  Layers, 
  MessageSquare, 
  Microscope, 
  PhoneCall, 
  Search, 
  ShieldCheck, 
  Sliders, 
  Sparkles, 
  Users 
} from 'lucide-react';
import { Header } from './components/Header';
import { HomeEsdmView } from './components/HomeEsdmView';
import { Footer } from './components/Footer';
import { WhatsAppWidget } from './components/WhatsAppWidget';

const PiltTrackingSection = lazy(() =>
  import('./components/PiltTrackingSection').then((m) => ({ default: m.PiltTrackingSection }))
);
const ServicesSection = lazy(() =>
  import('./components/ServicesSection').then((m) => ({ default: m.ServicesSection }))
);
const LaboratoriesSection = lazy(() =>
  import('./components/LaboratoriesSection').then((m) => ({ default: m.LaboratoriesSection }))
);
const TarifCalculatorSection = lazy(() =>
  import('./components/TarifCalculatorSection').then((m) => ({ default: m.TarifCalculatorSection }))
);
const NewsSection = lazy(() =>
  import('./components/NewsSection').then((m) => ({ default: m.NewsSection }))
);
const PublicationsSection = lazy(() =>
  import('./components/PublicationsSection').then((m) => ({ default: m.PublicationsSection }))
);
const ProfilSection = lazy(() =>
  import('./components/ProfilSection').then((m) => ({ default: m.ProfilSection }))
);
const PpidSection = lazy(() =>
  import('./components/PpidSection').then((m) => ({ default: m.PpidSection }))
);
const AdminDashboardSection = lazy(() =>
  import('./components/AdminDashboardSection').then((m) => ({ default: m.AdminDashboardSection }))
);
const ShuModal = lazy(() =>
  import('./components/ShuModal').then((m) => ({ default: m.ShuModal }))
);
import { MOCK_SAMPLES } from './data/lemigasData';
import { LanguageContext } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import { PortalDataProvider } from './context/PortalDataContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  buildRouteUrl,
  getTabDocumentTitle,
  parseRouteFromLocation,
} from './utils/routing';
import {
  LabDivision,
  LayananCategory,
  NavigationTab,
  ProfilSubTab,
  PublicationJournal,
  SampleTracking
} from './types';

export default function App() {
  const initialRoute = React.useMemo(() => parseRouteFromLocation(), []);
  const [currentTab, setCurrentTab] = useState<NavigationTab>(initialRoute.tab);
  const [profilSubTab, setProfilSubTab] = useState<ProfilSubTab>(initialRoute.profilSubTab || 'sejarah');
  const [layananCategory, setLayananCategory] = useState<LayananCategory>(initialRoute.layananCategory || 'all');
  const [labDivision, setLabDivision] = useState<LabDivision>(initialRoute.labDivision || 'all');
  const [pubJournal, setPubJournal] = useState<PublicationJournal>(initialRoute.pubJournal || 'all');
  const [activeSampleCode, setActiveSampleCode] = useState<string>(
    initialRoute.sampleCode || 'LMG-2026-BBM-0492'
  );
  const [isShuModalOpen, setIsShuModalOpen] = useState(false);
  const [shuSampleData, setShuSampleData] = useState<SampleTracking | null>(null);
  const [fontSizeLevel, setFontSizeLevel] = useState<number>(0);
  const [lang, setLang] = useState<'ID' | 'EN'>('ID');

  useEffect(() => {
    document.documentElement.lang = lang === 'EN' ? 'en' : 'id';
    document.title = getTabDocumentTitle(currentTab, lang);
  }, [lang, currentTab]);

  // Listen to browser Back/Forward buttons and hash navigation
  useEffect(() => {
    const applyRouteFromLocation = () => {
      const next = parseRouteFromLocation();
      setCurrentTab(next.tab);
      setProfilSubTab(next.profilSubTab || 'sejarah');
      setLayananCategory(next.layananCategory || 'all');
      setLabDivision(next.labDivision || 'all');
      setPubJournal(next.pubJournal || 'all');
      setActiveSampleCode(next.sampleCode || 'LMG-2026-BBM-0492');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.addEventListener('popstate', applyRouteFromLocation);
    window.addEventListener('hashchange', applyRouteFromLocation);
    return () => {
      window.removeEventListener('popstate', applyRouteFromLocation);
      window.removeEventListener('hashchange', applyRouteFromLocation);
    };
  }, []);

  // Push active tab & sub-tab into browser URL
  useEffect(() => {
    const activeSubTab =
      currentTab === 'profil'
        ? profilSubTab
        : currentTab === 'layanan'
        ? layananCategory
        : currentTab === 'laboratorium'
        ? labDivision
        : currentTab === 'publikasi'
        ? pubJournal
        : undefined;

    const targetUrl = buildRouteUrl(currentTab, {
      subTab: activeSubTab,
      sampleCode:
        currentTab === 'pilt' && activeSampleCode !== 'LMG-2026-BBM-0492'
          ? activeSampleCode
          : undefined,
    });
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (currentUrl !== targetUrl) {
      try {
        window.history.pushState({ tab: currentTab }, '', targetUrl);
      } catch {
        // Ignore SecurityError in restricted iframe environments
      }
    }
  }, [currentTab, profilSubTab, layananCategory, labDivision, pubJournal, activeSampleCode]);

  const handleNavigateWithSubTab = (tab: NavigationTab, subTab?: string) => {
    setCurrentTab(tab);

    if (tab === 'profil') {
      setProfilSubTab((subTab as ProfilSubTab) || 'sejarah');
    } else if (tab === 'layanan') {
      setLayananCategory((subTab as LayananCategory) || 'all');
    } else if (tab === 'laboratorium') {
      setLabDivision((subTab as LabDivision) || 'all');
    } else if (tab === 'publikasi') {
      setPubJournal((subTab as PublicationJournal) || 'all');
    }

    if (subTab) {
      setTimeout(() => {
        const sectionIdMap: Partial<Record<NavigationTab, string>> = {
          profil: 'profil-section',
          layanan: 'layanan-section',
          laboratorium: 'laboratorium-section',
          publikasi: 'publikasi-section'
        };
        const targetId = sectionIdMap[tab];
        const el = targetId ? document.getElementById(targetId) : null;
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenSampleTracker = (sampleCode?: string) => {
    if (sampleCode) {
      setActiveSampleCode(sampleCode);
    }
    setCurrentTab('pilt');
    // Scroll to pilt section smoothly
    setTimeout(() => {
      const el = document.getElementById('pilt-section');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  const handleOpenTarifModal = () => {
    setCurrentTab('tarif');
    setTimeout(() => {
      const el = document.getElementById('tarif-section');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  const handleOpenShuModal = (sample?: SampleTracking) => {
    setShuSampleData(sample || MOCK_SAMPLES[0]);
    setIsShuModalOpen(true);
  };

  // Font size class based on level
  const fontClass = fontSizeLevel === 1 ? 'text-[105%]' : fontSizeLevel === 2 ? 'text-[112%]' : '';

  return (
    <ErrorBoundary>
      <AuthProvider>
        <LanguageContext.Provider value={{ lang, setLang }}>
          <PortalDataProvider lang={lang}>
          <div className={`min-h-screen flex flex-col bg-slate-50 text-slate-800 transition-all ${fontClass}`}>
        {/* 1. Header with Government Topbar and Responsive Navbar */}
        <Header
          currentTab={currentTab}
          setCurrentTab={setCurrentTab}
          onSelectSubTab={handleNavigateWithSubTab}
          onOpenSampleTracker={handleOpenSampleTracker}
          onOpenTarifModal={handleOpenTarifModal}
          fontSizeLevel={fontSizeLevel}
          setFontSizeLevel={setFontSizeLevel}
          lang={lang}
          setLang={setLang}
        />

        {/* Main Content Area */}
        <main className="flex-1">
          <Suspense
            fallback={
              <div className="py-20 px-4 text-center text-xs sm:text-sm font-semibold text-slate-500">
                {lang === 'EN' ? 'Loading page...' : 'Memuat halaman...'}
              </div>
            }
          >
          {/* Render for Tab: BERANDA (ESDM-style Homepage) */}
          {currentTab === 'beranda' && (
            <HomeEsdmView
              lang={lang}
              onNavigateTab={(tab) => {
                setCurrentTab(tab);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenSampleTracker={handleOpenSampleTracker}
              onOpenTarifModal={handleOpenTarifModal}
              onOpenShuModal={handleOpenShuModal}
            />
          )}

          {/* Render for Tab: PROFIL */}
          {currentTab === 'profil' && (
            <div>
              <div className="bg-neutral-900 text-white py-10 px-4 sm:px-8 border-b-4 border-[#FFE100]">
                <div className="max-w-7xl mx-auto">
                  <div className="flex items-center space-x-2 text-xs text-[#FFE100] mb-2">
                    <button onClick={() => setCurrentTab('beranda')} className="hover:underline">
                      {lang === 'EN' ? 'Home' : 'Beranda'}
                    </button>
                    <span>/</span>
                    <span>{lang === 'EN' ? 'LEMIGAS Profile' : 'Profil LEMIGAS'}</span>
                  </div>
                  <h1 className="text-3xl font-extrabold text-white tracking-tight">
                    {lang === 'EN'
                      ? 'Profile of the Oil and Gas Testing Center (LEMIGAS)'
                      : 'Profil Lembaga Balai Besar Pengujian Minyak dan Gas Bumi'}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
                    {lang === 'EN'
                      ? 'Heritage, vision & mission, core duties & functions (TUSI), organizational structure, and international quality accreditations.'
                      : 'Sejarah, visi misi, tugas pokok dan fungsi (TUSI), struktur organisasi, serta akreditasi mutu standar internasional.'}
                  </p>
                </div>
              </div>
              <ProfilSection
                activeSubTab={profilSubTab}
                onChangeSubTab={setProfilSubTab}
              />
            </div>
          )}

          {/* Render for Tab: LAYANAN */}
          {currentTab === 'layanan' && (
            <div>
              <div className="bg-neutral-900 text-white py-10 px-4 sm:px-8 border-b-4 border-[#FFE100]">
                <div className="max-w-7xl mx-auto">
                  <div className="flex items-center space-x-2 text-xs text-[#FFE100] mb-2">
                    <button onClick={() => setCurrentTab('beranda')} className="hover:underline">
                      {lang === 'EN' ? 'Home' : 'Beranda'}
                    </button>
                    <span>/</span>
                    <span>{lang === 'EN' ? 'Testing Services' : 'Layanan Pengujian'}</span>
                  </div>
                  <h1 className="text-3xl font-extrabold text-white tracking-tight">
                    {lang === 'EN'
                      ? 'Oil & Gas Testing and Product Certification Services'
                      : 'Layanan Pengujian & Sertifikasi Produk Migas'}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
                    {lang === 'EN'
                      ? 'Fuel oil, Biofuel (B35 & B40), NPT lubricants, natural gas, reservoir fluids, corrosion testing, and traceable calibration.'
                      : 'Pengujian BBM, Biofuel (B35 & B40), pelumas NPT, gas bumi, fluida reservoir, korosi, dan kalibrasi tertelusur.'}
                  </p>
                </div>
              </div>
              <ServicesSection
                activeCategory={layananCategory}
                onChangeCategory={setLayananCategory}
                onOpenTarifModal={handleOpenTarifModal}
                onOpenSampleTracker={() => handleOpenSampleTracker()}
              />
            </div>
          )}

          {/* Render for Tab: LABORATORIUM */}
          {currentTab === 'laboratorium' && (
            <div>
              <div className="bg-neutral-900 text-white py-10 px-4 sm:px-8 border-b-4 border-[#FFE100]">
                <div className="max-w-7xl mx-auto">
                  <div className="flex items-center space-x-2 text-xs text-[#FFE100] mb-2">
                    <button onClick={() => setCurrentTab('beranda')} className="hover:underline">
                      {lang === 'EN' ? 'Home' : 'Beranda'}
                    </button>
                    <span>/</span>
                    <span>{lang === 'EN' ? 'Laboratories' : 'Laboratorium'}</span>
                  </div>
                  <h1 className="text-3xl font-extrabold text-white tracking-tight">
                    {lang === 'EN'
                      ? 'KAN-Accredited Testing & Calibration Laboratories'
                      : 'Laboratorium Pengujian & Kalibrasi Berstandar KAN'}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
                    {lang === 'EN'
                      ? 'Upstream, downstream, and technical support laboratories accredited under KAN LP-001-IDN and LK-001-IDN.'
                      : 'Fasilitas laboratorium hulu, hilir, dan penunjang dengan akreditasi KAN LP-001-IDN dan LK-001-IDN.'}
                  </p>
                </div>
              </div>
              <LaboratoriesSection
                selectedDivision={labDivision}
                onChangeDivision={setLabDivision}
                onOpenTarifModal={handleOpenTarifModal}
                onOpenSampleTracker={() => handleOpenSampleTracker()}
              />
            </div>
          )}

          {/* Render for Tab: TARIF */}
          {currentTab === 'tarif' && (
            <div>
              <div className="bg-neutral-900 text-white py-10 px-4 sm:px-8 border-b-4 border-[#FFE100]">
                <div className="max-w-7xl mx-auto">
                  <div className="flex items-center space-x-2 text-xs text-[#FFE100] mb-2">
                    <button onClick={() => setCurrentTab('beranda')} className="hover:underline">
                      {lang === 'EN' ? 'Home' : 'Beranda'}
                    </button>
                    <span>/</span>
                    <span>{lang === 'EN' ? 'BLU Tariffs & Simulation' : 'Tarif BLU & Simulasi'}</span>
                  </div>
                  <h1 className="text-3xl font-extrabold text-white tracking-tight">
                    {lang === 'EN'
                      ? 'LEMIGAS BLU Service Tariff Calculator'
                      : 'Kalkulator Tarif Layanan BLU LEMIGAS'}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
                    {lang === 'EN'
                      ? 'Official testing cost simulation under Minister of Finance Regulation No. 171/PMK.05/2018 with per-parameter fee and turnaround estimates.'
                      : 'Simulasi biaya resmi berdasarkan PMK No. 171/PMK.05/2018 dengan rincian biaya per parameter uji dan waktu estimasi.'}
                  </p>
                </div>
              </div>
              <TarifCalculatorSection
                onOpenSampleTracker={() => handleOpenSampleTracker()}
                onOpenShuModal={() => handleOpenShuModal()}
              />
            </div>
          )}

          {/* Render for Tab: PILT */}
          {currentTab === 'pilt' && (
            <div>
              <div className="bg-neutral-900 text-white py-10 px-4 sm:px-8 border-b-4 border-[#FFE100]">
                <div className="max-w-7xl mx-auto">
                  <div className="flex items-center space-x-2 text-xs text-[#FFE100] mb-2">
                    <button onClick={() => setCurrentTab('beranda')} className="hover:underline">
                      {lang === 'EN' ? 'Home' : 'Beranda'}
                    </button>
                    <span>/</span>
                    <span>{lang === 'EN' ? 'Integrated Service Information Center (PILT)' : 'Pusat Informasi Layanan Terpadu (PILT)'}</span>
                  </div>
                  <h1 className="text-3xl font-extrabold text-white tracking-tight">
                    {lang === 'EN'
                      ? 'Integrated Service Information Center (PILT) Online'
                      : 'Pusat Informasi Layanan Terpadu (PILT) Online'}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
                    {lang === 'EN'
                      ? 'Track your sample testing workflow, submit new testing applications digitally, and verify digital Certificates of Analysis (SHU).'
                      : 'Lacak proses pengujian sampel Anda, ajukan sampel baru secara digital, dan periksa keaslian Sertifikat Hasil Uji (SHU).'}
                  </p>
                </div>
              </div>
              <PiltTrackingSection
                initialCode={activeSampleCode}
                onOpenShuModal={handleOpenShuModal}
              />
            </div>
          )}

          {/* Render for Tab: PUBLIKASI */}
          {currentTab === 'publikasi' && (
            <div>
              <div className="bg-neutral-900 text-white py-10 px-4 sm:px-8 border-b-4 border-[#FFE100]">
                <div className="max-w-7xl mx-auto">
                  <div className="flex items-center space-x-2 text-xs text-[#FFE100] mb-2">
                    <button onClick={() => setCurrentTab('beranda')} className="hover:underline">
                      {lang === 'EN' ? 'Home' : 'Beranda'}
                    </button>
                    <span>/</span>
                    <span>{lang === 'EN' ? 'Scientific Publications' : 'Publikasi Ilmiah'}</span>
                  </div>
                  <h1 className="text-3xl font-extrabold text-white tracking-tight">
                    {lang === 'EN'
                      ? 'Scientific Journals & Oil and Gas Research'
                      : 'Jurnal Ilmiah & Riset Minyak dan Gas Bumi'}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
                    {lang === 'EN'
                      ? 'Official LEMIGAS research repository: LPMGB Journal (SINTA 2) and Scientific Contributions Oil and Gas (SCOG).'
                      : 'Repositori naskah publikasi resmi LEMIGAS: Jurnal LPMGB (SINTA 2) dan Scientific Contributions Oil and Gas (SCOG).'}
                  </p>
                </div>
              </div>
              <PublicationsSection
                selectedJournal={pubJournal}
                onChangeJournal={setPubJournal}
              />
            </div>
          )}

          {/* Render for Tab: BERITA */}
          {currentTab === 'berita' && (
            <div>
              <div className="bg-neutral-900 text-white py-10 px-4 sm:px-8 border-b-4 border-[#FFE100]">
                <div className="max-w-7xl mx-auto">
                  <div className="flex items-center space-x-2 text-xs text-[#FFE100] mb-2">
                    <button onClick={() => setCurrentTab('beranda')} className="hover:underline">
                      {lang === 'EN' ? 'Home' : 'Beranda'}
                    </button>
                    <span>/</span>
                    <span>{lang === 'EN' ? 'News & Events' : 'Berita & Agenda'}</span>
                  </div>
                  <h1 className="text-3xl font-extrabold text-white tracking-tight">
                    {lang === 'EN'
                      ? 'Latest News, Events & Press Releases'
                      : 'Kabar Terkini, Kegiatan & Siaran Pers'}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
                    {lang === 'EN'
                      ? 'Latest updates on research activities, national energy quality testing, and strategic LEMIGAS collaborations.'
                      : 'Pembaruan informasi terkini kegiatan riset, pengujian energi nasional, serta kerja sama strategis LEMIGAS.'}
                  </p>
                </div>
              </div>
              <NewsSection />
            </div>
          )}

          {/* Render for Tab: PPID & KONTAK */}
          {(currentTab === 'ppid' || currentTab === 'kontak') && (
            <div>
              <div className="bg-neutral-900 text-white py-10 px-4 sm:px-8 border-b-4 border-[#FFE100]">
                <div className="max-w-7xl mx-auto">
                  <div className="flex items-center space-x-2 text-xs text-[#FFE100] mb-2">
                    <button onClick={() => setCurrentTab('beranda')} className="hover:underline">
                      {lang === 'EN' ? 'Home' : 'Beranda'}
                    </button>
                    <span>/</span>
                    <span>
                      {currentTab === 'ppid'
                        ? lang === 'EN' ? 'PPID & Public Information' : 'PPID & Informasi Publik'
                        : lang === 'EN' ? 'Service Contact' : 'Kontak Layanan'}
                    </span>
                  </div>
                  <h1 className="text-3xl font-extrabold text-white tracking-tight">
                    {currentTab === 'ppid'
                      ? lang === 'EN' ? 'Public Information & Documentation Officer (PPID)' : 'Pejabat Pengelola Informasi & Dokumentasi'
                      : lang === 'EN' ? 'Contact PILT LEMIGAS' : 'Hubungi PILT LEMIGAS'}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
                    {lang === 'EN'
                      ? 'Public information services, SP4N LAPOR! complaints, Whistleblowing System (WBS), and direct Cipulir office contacts.'
                      : 'Informasi layanan publik, pengaduan SP4N LAPOR!, sistem pelaporan pelanggaran WBS, serta kontak langsung kantor Cipulir.'}
                  </p>
                </div>
              </div>
              <PpidSection />
            </div>
          )}

          {/* Render for Tab: ADMIN */}
          {currentTab === 'admin' && (
            <div>
              <div className="bg-neutral-900 text-white py-10 px-4 sm:px-8 border-b-4 border-[#FFE100]">
                <div className="max-w-7xl mx-auto">
                  <div className="flex items-center space-x-2 text-xs text-[#FFE100] mb-2">
                    <button onClick={() => setCurrentTab('beranda')} className="hover:underline cursor-pointer">
                      {lang === 'EN' ? 'Home' : 'Beranda'}
                    </button>
                    <span>/</span>
                    <span>{lang === 'EN' ? 'Admin Dashboard' : 'Dashboard Admin'}</span>
                  </div>
                  <h1 className="text-3xl font-extrabold text-white tracking-tight">
                    {lang === 'EN'
                      ? 'LEMIGAS Portal Administration Console'
                      : 'Dashboard Admin Portal LEMIGAS'}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
                    {lang === 'EN'
                      ? 'Manage PILT sample testing workflows, follow up on PPID consultation messages, and update BLU tariff parameters.'
                      : 'Kelola status permohonan sampel PILT, tindak lanjuti pesan konsultasi PPID, dan perbarui parameter tarif layanan BLU.'}
                  </p>
                </div>
              </div>
              <AdminDashboardSection />
            </div>
          )}
          </Suspense>
        </main>

        {/* Quick Sample Tracker on larger viewports + Official WhatsApp PILT Widget */}
        <button
          onClick={() => handleOpenSampleTracker()}
          className="hidden md:flex fixed bottom-5 right-48 z-40 items-center space-x-2 bg-[#FFE100] hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-4 py-3 rounded-full shadow-xl hover:scale-[1.03] transition-all border border-slate-900/10 cursor-pointer"
        >
          <FileSearch className="w-4 h-4 text-slate-950" />
          <span>{lang === 'EN' ? 'Track PILT Sample' : 'Lacak Sampel PILT'}</span>
        </button>

        <WhatsAppWidget
          lang={lang}
          onOpenSampleTracker={() => handleOpenSampleTracker()}
        />

        {/* Official Certificate of Analysis (SHU) Modal */}
        {isShuModalOpen && (
          <Suspense fallback={null}>
            <ShuModal
              sample={shuSampleData}
              onClose={() => setIsShuModalOpen(false)}
            />
          </Suspense>
        )}

        {/* 11. Government Footer */}
        <Footer
          onNavigateTab={(tab) => {
            setCurrentTab(tab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenSampleTracker={() => handleOpenSampleTracker()}
          onOpenTarifModal={handleOpenTarifModal}
        />
      </div>
          </PortalDataProvider>
        </LanguageContext.Provider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
