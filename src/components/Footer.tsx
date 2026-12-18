import React from 'react';
import { 
  Building2, 
  ExternalLink, 
  FileCheck2, 
  Mail, 
  MapPin, 
  MessageCircle, 
  Phone, 
  PhoneCall, 
  ShieldCheck 
} from 'lucide-react';
import { LEMIGAS_INFO } from '../data/lemigasData';
import { NavigationTab } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface FooterProps {
  onNavigateTab: (tab: NavigationTab) => void;
  onOpenSampleTracker: () => void;
  onOpenTarifModal: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigateTab,
  onOpenSampleTracker,
  onOpenTarifModal
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'EN';

  const goTab = (tab: NavigationTab) => {
    onNavigateTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#141414] text-neutral-300 text-xs border-t-4 border-[#FFE100]">
      {/* Upper Footer: Main columns */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Column 1: Brand & Ministry Info (2 cols width on lg) */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center space-x-3">
              <svg
                viewBox="0 0 120 120"
                className="w-11 h-11 flex-shrink-0"
                aria-hidden="true"
              >
                <path
                  d="M60 8 L108 30 L102 82 C99 98 80 109 60 114 C40 109 21 98 18 82 L12 30 Z"
                  fill="#FFE100"
                  stroke="#0A0A0A"
                  strokeWidth="7"
                  strokeLinejoin="round"
                />
                <line x1="60" y1="14" x2="60" y2="108" stroke="#0A0A0A" strokeWidth="5.5" />
                <line x1="17" y1="58" x2="103" y2="58" stroke="#0A0A0A" strokeWidth="5.5" />
                <path d="M27 38 Q39 27 50 32 M38 30 L48 52" fill="none" stroke="#0A0A0A" strokeWidth="5" strokeLinecap="round" />
                <path d="M78 24 C86 34 89 45 81 51 C74 56 69 47 73 36 C74 32 76 28 78 24 Z" fill="#0A0A0A" />
                <path d="M52 68 Q34 72 28 84 M53 79 Q40 84 36 94 M54 90 Q46 95 45 102" fill="none" stroke="#0A0A0A" strokeWidth="4.5" strokeLinecap="round" />
                <path d="M76 66 L67 82 L76 82 L70 99 L88 78 L78 78 Z" fill="#0A0A0A" />
              </svg>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  {isEn ? 'MINISTRY OF ESDM · OIL & GAS' : 'KEMENTERIAN ESDM · DITJEN MIGAS'}
                </span>
                <h4 className="text-base font-extrabold text-white tracking-tight leading-none mt-0.5">
                  LEMIGAS
                </h4>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  {isEn ? 'Oil and Gas Testing Center' : 'Balai Besar Pengujian Minyak dan Gas Bumi'}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              {isEn
                ? 'A government Public Service Agency (BLU) dedicated to quality testing, instrument calibration, product certification, and oil and gas technology research since June 11, 1965.'
                : 'Instansi pemerintah berstatus Badan Layanan Umum (BLU) yang bergerak di bidang pengujian mutu, kalibrasi instrumen, sertifikasi produk, dan penelitian teknologi sektor minyak dan gas bumi sejak 11 Juni 1965.'}
            </p>

            {/* Accreditation metadata */}
            <div className="pt-1 text-[11px] font-mono text-[#FFE100]">
              KAN LP-001-IDN · KAN LK-001-IDN · LSPro-031-IDN
            </div>
          </div>

          {/* Column 2: Layanan & Fitur Utama */}
          <div className="space-y-3">
            <h5 className="font-bold text-white text-xs uppercase tracking-wider border-b border-slate-800 pb-2">
              {isEn ? 'Core Services' : 'Layanan Utama'}
            </h5>
            <ul className="space-y-2 text-xs">
              <li>
                <button
                  onClick={() => goTab('layanan')}
                  className="hover:text-amber-300 transition-colors text-left"
                >
                  {isEn ? 'Fuel & Biofuel Testing (B35/B40)' : 'Pengujian BBM & Biofuel (B35/B40)'}
                </button>
              </li>
              <li>
                <button
                  onClick={() => goTab('layanan')}
                  className="hover:text-amber-300 transition-colors text-left"
                >
                  {isEn ? 'Lubricant Quality & NPT' : 'Uji Mutu Pelumas & NPT'}
                </button>
              </li>
              <li>
                <button
                  onClick={() => goTab('layanan')}
                  className="hover:text-amber-300 transition-colors text-left"
                >
                  {isEn ? 'Natural Gas & LPG Analysis' : 'Analisis Gas Bumi & LPG'}
                </button>
              </li>
              <li>
                <button
                  onClick={() => goTab('layanan')}
                  className="hover:text-amber-300 transition-colors text-left"
                >
                  {isEn ? 'Core Rock & PVT Fluid Analysis' : 'Analisis Batuan & Fluida PVT'}
                </button>
              </li>
              <li>
                <button
                  onClick={() => goTab('layanan')}
                  className="hover:text-amber-300 transition-colors text-left"
                >
                  {isEn ? 'Corrosion & Pipeline Integrity' : 'Mitigasi Korosi & Pipa'}
                </button>
              </li>
              <li>
                <button
                  onClick={onOpenTarifModal}
                  className="text-amber-400 hover:text-amber-300 font-semibold text-left flex items-center space-x-1"
                >
                  <span>{isEn ? 'PMK 171 Tariff Simulation' : 'Simulasi Tarif PMK 171'}</span>
                  <span>↗</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Navigasi Portal */}
          <div className="space-y-3">
            <h5 className="font-bold text-white text-xs uppercase tracking-wider border-b border-slate-800 pb-2">
              {isEn ? 'Portal Menu' : 'Menu Portal'}
            </h5>
            <ul className="space-y-2 text-xs">
              <li>
                <button onClick={() => goTab('profil')} className="hover:text-amber-300 transition-colors">
                  {isEn ? 'Profile & Heritage' : 'Profil Lembaga & Sejarah'}
                </button>
              </li>
              <li>
                <button onClick={() => goTab('laboratorium')} className="hover:text-amber-300 transition-colors">
                  {isEn ? 'Testing Laboratories' : 'Daftar Laboratorium Uji'}
                </button>
              </li>
              <li>
                <button onClick={onOpenSampleTracker} className="hover:text-amber-300 transition-colors font-semibold text-white">
                  {isEn ? 'Track PILT Samples Online' : 'Lacak Sampel PILT Online'}
                </button>
              </li>
              <li>
                <button onClick={() => goTab('publikasi')} className="hover:text-amber-300 transition-colors">
                  {isEn ? 'LPMGB & SCOG Journals' : 'Jurnal LPMGB & SCOG'}
                </button>
              </li>
              <li>
                <button onClick={() => goTab('berita')} className="hover:text-amber-300 transition-colors">
                  {isEn ? 'News & Press Releases' : 'Berita & Siaran Pers'}
                </button>
              </li>
              <li>
                <button onClick={() => goTab('ppid')} className="hover:text-amber-300 transition-colors">
                  {isEn ? 'PPID & Service Charter' : 'PPID & Maklumat Pelayanan'}
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Kontak PILT & Jam Operasional */}
          <div className="space-y-3">
            <h5 className="font-bold text-white text-xs uppercase tracking-wider border-b border-slate-800 pb-2">
              {isEn ? 'PILT & Contact' : 'PILT & Kontak'}
            </h5>
            <div className="space-y-2.5 text-xs text-slate-400">
              <div className="flex items-start space-x-2">
                <MapPin className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <span>
                  Jl. Ciledug Raya Kav. 109, Cipulir, Kebayoran Lama,{' '}
                  {isEn ? 'South Jakarta 12230' : 'Jakarta Selatan 12230'}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <Phone className="w-4 h-4 text-[#FFE100] flex-shrink-0" />
                <span>(021) 7394422 / 7246150</span>
              </div>
              <a
                href={LEMIGAS_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-2 text-[#FFE100] hover:text-amber-300 transition-colors font-semibold"
              >
                <MessageCircle className="w-4 h-4 text-[#FFE100] flex-shrink-0" />
                <span>WhatsApp PILT: {LEMIGAS_INFO.whatsapp}</span>
              </a>
              <div className="flex items-center space-x-2">
                <PhoneCall className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span>
                  {isEn ? 'ESDM Call Center:' : 'Call Center ESDM:'}{' '}
                  <strong className="text-white">136</strong>
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <Mail className="w-4 h-4 text-[#FFE100] flex-shrink-0" />
                <span className="truncate">{LEMIGAS_INFO.piltEmail}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tautan Lembaga Terkait ESDM */}
        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs">
          <span className="text-slate-400 font-semibold uppercase text-[11px]">
            {isEn ? 'Related Portals:' : 'Portal Terkait:'}
          </span>
          <div className="flex flex-wrap items-center gap-4 text-slate-400 text-xs">
            <a href="https://www.esdm.go.id" target="_blank" rel="noreferrer" className="hover:text-amber-300 flex items-center space-x-1">
              <span>{isEn ? 'Ministry of ESDM' : 'Kementerian ESDM'}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a href="https://migas.esdm.go.id" target="_blank" rel="noreferrer" className="hover:text-amber-300 flex items-center space-x-1">
              <span>{isEn ? 'DG Oil & Gas' : 'Ditjen Migas'}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a href="https://www.bphmigas.go.id" target="_blank" rel="noreferrer" className="hover:text-amber-300 flex items-center space-x-1">
              <span>BPH Migas</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a href="https://www.skkmigas.go.id" target="_blank" rel="noreferrer" className="hover:text-amber-300 flex items-center space-x-1">
              <span>SKK Migas</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a href="https://www.lapor.go.id" target="_blank" rel="noreferrer" className="hover:text-amber-300 flex items-center space-x-1">
              <span>SP4N LAPOR!</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>

      {/* Bottom Copyright Bar */}
      <div className="bg-[#0B0B0B] py-4 px-4 sm:px-8 border-t border-neutral-800 text-neutral-400 text-[11px]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <p>
            {isEn
              ? '© 2026 Oil and Gas Testing Center (LEMIGAS) · Directorate General of Oil and Gas, Ministry of ESDM RI. All Rights Reserved.'
              : '© 2026 Balai Besar Pengujian Minyak dan Gas Bumi (LEMIGAS) · Direktorat Jenderal Minyak dan Gas Bumi, Kementerian ESDM RI. Hak Cipta Dilindungi Undang-Undang.'}
          </p>
          <div className="flex items-center space-x-3 text-slate-400">
            <span>{isEn ? 'Public Service Standards' : 'Standar Pelayanan Publik'}</span>
            <span>&bull;</span>
            <span>{isEn ? 'Privacy Policy' : 'Kebijakan Privasi'}</span>
            <span>&bull;</span>
            <span>Sitemap</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
