import React, { useState } from 'react';
import { 
  Award, 
  BookOpen, 
  Building2, 
  CheckCircle, 
  Clock, 
  FileCheck, 
  HeartHandshake, 
  Milestone, 
  ShieldCheck, 
  Sparkles, 
  Target, 
  Users 
} from 'lucide-react';
import { LEMIGAS_INFO, PROFILE_HISTORY } from '../data/lemigasData';
import { LEMIGAS_INFO_EN, PROFILE_HISTORY_EN } from '../data/lemigasDataEn';
import { useLanguage } from '../context/LanguageContext';
import { ProfilSubTab } from '../types';

interface ProfilSectionProps {
  activeSubTab?: ProfilSubTab;
  onChangeSubTab?: (tab: ProfilSubTab) => void;
}

export const ProfilSection: React.FC<ProfilSectionProps> = ({
  activeSubTab,
  onChangeSubTab
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'EN';
  const infoData = isEn ? LEMIGAS_INFO_EN : LEMIGAS_INFO;
  const historyData = isEn ? PROFILE_HISTORY_EN : PROFILE_HISTORY;

  const [localTab, setLocalTab] = useState<ProfilSubTab>('sejarah');
  const activeTab = activeSubTab ?? localTab;
  const setActiveTab = (tab: ProfilSubTab) => {
    setLocalTab(tab);
    onChangeSubTab?.(tab);
  };

  return (
    <section id="profil-section" className="py-16 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Section Title */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-amber-900 bg-amber-100/80 px-3.5 py-1 rounded-full mb-3 border border-amber-200">
            <Building2 className="w-3.5 h-3.5 text-amber-800" />
            <span>{isEn ? 'About LEMIGAS' : 'Mengenal LEMIGAS'}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-neutral-900 tracking-tight">
            {isEn
              ? 'Profile of the Oil and Gas Testing Center (LEMIGAS)'
              : 'Profil Balai Besar Pengujian Minyak dan Gas Bumi'}
          </h2>
          <p className="text-slate-600 text-xs sm:text-sm mt-2">
            {isEn
              ? "Indonesia's oldest and most comprehensive oil and gas testing and scientific service institution, dedicated to national energy sovereignty and quality since 1965."
              : 'Lembaga pengujian dan layanan ilmiah minyak dan gas bumi tertua dan terlengkap di Indonesia, berdedikasi menjaga kedaulatan dan kualitas energi nasional sejak 1965.'}
          </p>

          {/* Profil Navigation Pills */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 mt-6 text-xs">
            {(isEn
              ? [
                  { id: 'sejarah', label: 'History & Milestones' },
                  { id: 'visimisi', label: 'Vision, Mission & Values' },
                  { id: 'tusi', label: 'Mandate & Functions' },
                  { id: 'struktur', label: 'Organizational Structure' },
                  { id: 'akreditasi', label: 'KAN Accreditations' },
                  { id: 'maklumat', label: 'Service Charter' }
                ]
              : [
                  { id: 'sejarah', label: 'Sejarah & Kilas Balik' },
                  { id: 'visimisi', label: 'Visi, Misi & BerAKHLAK' },
                  { id: 'tusi', label: 'Tugas & Fungsi (TUSI)' },
                  { id: 'struktur', label: 'Struktur Organisasi' },
                  { id: 'akreditasi', label: 'Akreditasi KAN' },
                  { id: 'maklumat', label: 'Maklumat Pelayanan' }
                ]
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as ProfilSubTab)}
                className={`px-3.5 py-2 rounded-xl font-bold transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#FFE100] text-neutral-950 shadow-md scale-105'
                    : 'bg-white hover:bg-amber-50 text-slate-700 border border-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic Content Body */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-10">
          {/* 1. SEJARAH */}
          {activeTab === 'sejarah' && (
            <div className="space-y-8 animate-in fade-in duration-200">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <h3 className="text-2xl font-bold text-neutral-900">
                    {isEn
                      ? 'Six Decades Serving the Nation & Safeguarding Energy Quality'
                      : '6 Dekade Melayani Negeri Menjaga Mutu Energi Nasional'}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {isEn ? (
                      <>
                        The Oil and Gas Testing Center (LEMIGAS) was established on <strong>June 11, 1965</strong> at the initiative of Indonesian petroleum pioneer Dr. Ibnu Sutowo. Originally founded as the Indonesian Petroleum Institute (Lembaga Minyak dan Gas Bumi), it pioneered domestic capability in hydrocarbon testing and research.
                      </>
                    ) : (
                      <>
                        Balai Besar Pengujian Minyak dan Gas Bumi (LEMIGAS) didirikan pada tanggal <strong>11 Juni 1965</strong> atas prakarsa tokoh migas nasional Dr. Ibnu Sutowo. Awalnya didirikan sebagai Lembaga Minyak dan Gas Bumi yang bertugas merintis kemampuan bangsa dalam teknologi pengujian serta riset hidrokarbon.
                      </>
                    )}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {isEn
                      ? 'Over more than six decades, LEMIGAS has served as the benchmark for petroleum laboratory standardization across Indonesia—from formulating the nation’s earliest fuel specifications and supporting field discoveries to industrial failure investigations and quality oversight for B35/B40 biofuels and Sustainable Aviation Fuel (SAF).'
                      : 'Dalam perjalanannya selama lebih dari enam dasawarsa, LEMIGAS telah menjadi kiblat standarisasi laboratorium perminyakan di Indonesia. Mulai dari perumusan spesifikasi bahan bakar pertama di tanah air, penemuan lapangan migas, investigasi kegagalan fasilitas industri, hingga pengawalan program transisi energi seperti pemanfaatan B35/B40 dan Sustainable Aviation Fuel (SAF).'}
                  </p>
                </div>
                <div className="lg:col-span-5">
                  <div className="p-6 rounded-2xl bg-gradient-to-br from-neutral-950 to-neutral-900 text-white space-y-4 shadow-lg border-2 border-[#FFE100]/50">
                    <div className="flex items-center space-x-2 text-[#FFE100] text-xs font-bold uppercase tracking-wider">
                      <Sparkles className="w-4 h-4" />
                      <span>{isEn ? 'Historic Milestone' : 'Fakta Bersejarah'}</span>
                    </div>
                    <div className="text-3xl font-extrabold text-[#FFE100] font-mono">
                      {infoData.foundedDate}
                    </div>
                    <p className="text-xs text-neutral-200 leading-relaxed">
                      {isEn ? (
                        <>
                          The first testing institution in Indonesia accredited by the National Accreditation Committee (KAN) under registration codes <strong>LP-001-IDN</strong> (Testing Laboratory) and <strong>LK-001-IDN</strong> (Calibration Laboratory).
                        </>
                      ) : (
                        <>
                          Lembaga pengujian pertama di Indonesia yang diakreditasi oleh Komite Akreditasi Nasional (KAN) dengan nomor registrasi <strong>LP-001-IDN</strong> (Laboratorium Pengujian) dan <strong>LK-001-IDN</strong> (Laboratorium Kalibrasi).
                        </>
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* Timeline Milestones */}
              <div className="pt-6 border-t border-slate-100">
                <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-6 flex items-center space-x-2">
                  <Milestone className="w-4 h-4 text-amber-700" />
                  <span>{isEn ? 'LEMIGAS Transformation Timeline:' : 'Kilas Balik Transformasi LEMIGAS:'}</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {historyData.milestones.map((m, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 hover:border-amber-500 transition-colors">
                      <div className="text-lg font-extrabold text-amber-700 font-mono">
                        {m.year}
                      </div>
                      <h5 className="font-bold text-slate-900 text-xs mt-1">
                        {m.title}
                      </h5>
                      <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                        {m.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 2. VISI & MISI */}
          {activeTab === 'visimisi' && (
            <div className="space-y-8 animate-in fade-in duration-200">
              <div className="bg-gradient-to-r from-neutral-900 to-neutral-950 text-white p-6 sm:p-8 rounded-2xl shadow-md border-b-4 border-[#FFE100]">
                <span className="text-xs font-bold uppercase tracking-wider text-[#FFE100]">
                  {isEn ? 'LEMIGAS Vision' : 'Visi LEMIGAS'}
                </span>
                <h3 className="text-xl sm:text-2xl font-bold mt-2 leading-relaxed">
                  "{historyData.vision}"
                </h3>
              </div>

              <div>
                <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-4 flex items-center space-x-2">
                  <Target className="w-4 h-4 text-amber-700" />
                  <span>{isEn ? 'LEMIGAS Missions:' : 'Misi LEMIGAS:'}</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {historyData.mission.map((misi, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start space-x-3">
                      <span className="w-6 h-6 rounded-full bg-[#FFE100] text-neutral-950 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <p className="text-xs text-slate-700 leading-relaxed font-medium">
                        {misi}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tata Nilai BerAKHLAK */}
              <div className="pt-6 border-t border-slate-200">
                <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-4 flex items-center space-x-2">
                  <HeartHandshake className="w-4 h-4 text-amber-700" />
                  <span>
                    {isEn
                      ? 'Ministry of ESDM Core Cultural Values: BerAKHLAK'
                      : 'Tata Nilai Budaya Kerja ASN Kementerian ESDM: BerAKHLAK'}
                  </span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {historyData.values.map((val, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-amber-500 font-extrabold text-sm font-mono block">
                        {val.letter}
                      </span>
                      <h5 className="font-bold text-slate-900 text-xs mt-0.5">{val.word}</h5>
                      <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{val.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 3. TUSI */}
          {activeTab === 'tusi' && (
            <div className="space-y-6 text-xs sm:text-sm text-slate-700 leading-relaxed animate-in fade-in duration-200">
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 font-medium">
                <strong>{isEn ? 'Legal Basis: ' : 'Dasar Regulasi: '}</strong>
                {isEn
                  ? 'Minister of Energy and Mineral Resources Regulation No. 6 of 2021 concerning Organization and Governance of the Ministry of Energy and Mineral Resources.'
                  : 'Peraturan Menteri Energi dan Sumber Daya Mineral No. 6 Tahun 2021 tentang Organisasi dan Tata Kerja Kementerian Energi dan Sumber Daya Mineral.'}
              </div>

              <div>
                <h4 className="font-bold text-slate-900 text-sm uppercase mb-2">
                  {isEn
                    ? 'Primary Mandate of Oil and Gas Testing Center (LEMIGAS):'
                    : 'Tugas Pokok Balai Besar Pengujian Minyak dan Gas Bumi:'}
                </h4>
                <p>
                  {isEn
                    ? 'Conducting laboratory testing, calibration, technical inspection, and product certification in the oil and gas sector, while delivering technical public services and Public Service Agency (BLU) financial governance.'
                    : 'Melaksanakan pengujian, kalibrasi, inspeksi teknis, dan sertifikasi produk di bidang minyak dan gas bumi serta menyelenggarakan pelayanan teknis dan pengelolaan keuangan Badan Layanan Umum (BLU).'}
                </p>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 text-sm uppercase mb-3">
                  {isEn ? 'Core Organizational Functions:' : 'Fungsi Utama Organisasi:'}
                </h4>
                <ul className="space-y-2">
                  {(isEn
                    ? [
                        'Preparation of work plans, programs, budgets, and reporting in oil and gas testing;',
                        'Execution of laboratory testing for fuel quality, lubricants, gas, reservoir core rocks, fluids, corrosion, and environmental parameters;',
                        'Execution of metrology calibration and oil and gas custody metering facility verification;',
                        'Implementation of lubricant product certification (LSPro) and laboratory proficiency testing programs;',
                        'Execution of applied technical studies, technology evaluation, and oil and gas engineering consultancy;',
                        'Management of laboratory infrastructure, occupational safety, quality management, and environmental protection;',
                        'Management of administration, human resources, BLU finance, and integrated public service & complaints (PILT).'
                      ]
                    : [
                        'Penyusunan rencana kerja, program, anggaran, dan pelaporan di bidang pengujian migas;',
                        'Pelaksanaan pengujian laboratorium kualitas bahan bakar, pelumas, gas, batuan, fluida reservoir, korosi, dan lingkungan migas;',
                        'Pelaksanaan kalibrasi instrumen metrologi dan fasilitas metering migas;',
                        'Pelaksanaan sertifikasi produk pelumas (LSPro) dan penyelenggaraan uji profisiensi laboratorium;',
                        'Pelaksanaan studi kaji tindak, pengkajian teknologi, dan konsultansi teknis migas;',
                        'Pengelolaan sarana laboratorium, keselamatan kerja, mutu, dan perlindungan lingkungan;',
                        'Pengelolaan urusan tata usaha, kepegawaian, keuangan BLU, serta pelayanan informasi dan pengaduan masyarakat (PILT).'
                      ]
                  ).map((item, i) => (
                    <li key={i} className="flex items-start space-x-2">
                      <CheckCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* 4. STRUKTUR */}
          {activeTab === 'struktur' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="text-center max-w-xl mx-auto">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {isEn
                    ? 'Head of Oil and Gas Testing Center (LEMIGAS)'
                    : 'Kepala Balai Besar Pengujian Minyak dan Gas Bumi'}
                </span>
                <h3 className="text-xl font-extrabold text-neutral-900 mt-1">
                  {infoData.headOfLemigas}
                </h3>
                <p className="text-xs text-slate-500">
                  {isEn
                    ? 'Directorate General of Oil and Gas - Ministry of Energy and Mineral Resources'
                    : 'Direktorat Jenderal Minyak dan Gas Bumi - Kementerian ESDM'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-4 text-xs">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <h5 className="font-bold text-amber-800 uppercase text-xs mb-1">
                    {isEn ? 'General Administration Division' : 'Bagian Tata Usaha'}
                  </h5>
                  <p className="text-slate-600 text-[11px]">
                    {isEn
                      ? 'Manages human resources, BLU finance, procurement, legal affairs, and the Integrated Service Information Center (PILT).'
                      : 'Mengelola urusan kepegawaian, keuangan BLU, perlengkapan, hukum, serta Pusat Informasi Layanan Terpadu (PILT).'}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <h5 className="font-bold text-amber-800 uppercase text-xs mb-1">
                    {isEn ? 'Exploration & Exploitation Testing Coordinator' : 'Koordinator Pengujian Eksplorasi & Eksploitasi'}
                  </h5>
                  <p className="text-slate-600 text-[11px]">
                    {isEn
                      ? 'Oversees Sedimentology, Geochemistry, Biostratigraphy, Core Analysis, PVT, and Drilling Fluid EOR Laboratories.'
                      : 'Membawahi Laboratorium Sedimentologi, Geokimia, Biostratigrafi, Core Analysis, PVT, dan EOR Lumpur Pemboran.'}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <h5 className="font-bold text-amber-800 uppercase text-xs mb-1">
                    {isEn ? 'Product Application & Gas Testing Coordinator' : 'Koordinator Pengujian Aplikasi Produk & Gas'}
                  </h5>
                  <p className="text-slate-600 text-[11px]">
                    {isEn
                      ? 'Oversees Fuel Oil, Biofuel, Lubricant, CFR Engine Testing, Natural Gas, and Petrochemical Laboratories.'
                      : 'Membawahi Laboratorium BBM, Biofuel, Minyak Pelumas, Uji Mesin CFR, Gas Bumi, dan Petrokimia.'}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <h5 className="font-bold text-amber-800 uppercase text-xs mb-1">
                    {isEn ? 'Technical Support & Calibration Coordinator' : 'Koordinator Penunjang Teknis & Kalibrasi'}
                  </h5>
                  <p className="text-slate-600 text-[11px]">
                    {isEn
                      ? 'Oversees Corrosion, Metallurgy, Calibration Laboratory (LK-001), and Oil & Gas Environmental Laboratories.'
                      : 'Membawahi Laboratorium Korosi, Metalurgi, Laboratorium Kalibrasi (LK-001), dan Uji Lingkungan Migas.'}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <h5 className="font-bold text-amber-800 uppercase text-xs mb-1">
                    {isEn ? 'Product Certification Body (LSPro-031)' : 'Lembaga Sertifikasi Produk (LSPro-031)'}
                  </h5>
                  <p className="text-slate-600 text-[11px]">
                    {isEn
                      ? 'Conformity certification of lubricant products against Mandatory SNI standards and SPPT SNI issuance.'
                      : 'Sertifikasi kesesuaian produk pelumas terhadap standar SNI Wajib serta penerbitan SPPT SNI.'}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <h5 className="font-bold text-amber-800 uppercase text-xs mb-1">
                    {isEn ? 'Functional Expert Groups' : 'Kelompok Jabatan Fungsional'}
                  </h5>
                  <p className="text-slate-600 text-[11px]">
                    {isEn
                      ? 'Supported by hundreds of certified Researchers, Engineers, Quality Testers, and Laboratory Analysts.'
                      : 'Didukung ratusan Peneliti, Perekayasa, Penguji Mutu Barang (PMB), dan Pranata Laboratorium tersertifikasi.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 5. AKREDITASI */}
          {activeTab === 'akreditasi' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                {isEn
                  ? 'International Quality Standards & Official KAN Accreditations:'
                  : 'Pengakuan Standar Mutu Internasional & Akreditasi Resmi KAN:'}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {infoData.accreditations.map((acc, idx) => (
                  <div key={idx} className="p-5 rounded-xl bg-slate-50 border border-slate-200 flex items-start space-x-3">
                    <ShieldCheck className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-mono font-bold text-neutral-900 text-sm">{acc.code}</span>
                        <span className="text-[10px] bg-[#FFE100] text-neutral-950 px-2 py-0.2 rounded font-bold uppercase">
                          {acc.org}
                        </span>
                      </div>
                      <h5 className="font-bold text-slate-900 text-xs mt-1">{acc.standard}</h5>
                      <p className="text-xs text-slate-600 mt-0.5">{acc.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. MAKLUMAT */}
          {activeTab === 'maklumat' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="bg-amber-50 border-2 border-[#FFE100] p-6 sm:p-8 rounded-2xl text-center space-y-3">
                <span className="text-xs font-extrabold uppercase tracking-widest text-amber-800">
                  {isEn ? 'LEMIGAS PUBLIC SERVICE CHARTER' : 'MAKLUMAT PELAYANAN PUBLIK LEMIGAS'}
                </span>
                <h3 className="text-lg sm:text-xl font-extrabold text-neutral-900 max-w-xl mx-auto leading-relaxed">
                  {isEn
                    ? '"We, the leadership and entire staff of the Oil and Gas Testing Center LEMIGAS, hereby pledge to deliver testing and calibration services in accordance with established standards—providing high-quality, timely, transparent, corruption-free, and gratification-free services, and should we fail to uphold this commitment, we accept accountability under prevailing laws and regulations."'
                    : '"Dengan ini, kami pimpinan dan segenap pegawai Balai Besar Pengujian Minyak dan Gas Bumi LEMIGAS menyatakan sanggup menyelenggarakan pelayanan pengujian dan kalibrasi sesuai standar pelayanan yang telah ditetapkan, memberikan pelayanan yang berkualitas, cepat, transparan, bebas dari korupsi dan gratifikasi, serta apabila tidak menepati janji layanan ini, kami siap menerima sanksi sesuai ketentuan peraturan perundang-undangan yang berlaku."'}
                </h3>
                <div className="pt-2 text-xs font-semibold text-slate-600">
                  {isEn
                    ? 'Jakarta, Signed by the Head of the Oil and Gas Testing Center LEMIGAS'
                    : 'Jakarta, Ditandatangani oleh Kepala Balai Besar Pengujian Minyak dan Gas Bumi LEMIGAS'}
                </div>
              </div>

              {/* Nilai IKM */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-xs text-slate-500 font-semibold">
                    {isEn ? 'Public Satisfaction Index' : 'Indeks Kepuasan Masyarakat'}
                  </span>
                  <div className="text-2xl font-extrabold text-amber-800 font-mono mt-1">
                    {infoData.stats.customerSatisfactionIndex}
                  </div>
                  <span className="text-[10px] text-amber-700 font-bold">
                    {isEn ? 'Category: EXCELLENT' : 'Kategori: SANGAT BAIK'}
                  </span>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-xs text-slate-500 font-semibold">
                    {isEn ? 'On-Time Service Delivery' : 'Ketepatan Waktu Layanan'}
                  </span>
                  <div className="text-2xl font-extrabold text-amber-800 font-mono mt-1">
                    {infoData.stats.onTimeRate}
                  </div>
                  <span className="text-[10px] text-slate-500">
                    {isEn ? 'Compliant with Service Level Agreement' : 'Sesuai Service Level Agreement'}
                  </span>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-xs text-slate-500 font-semibold">
                    {isEn ? 'Integrity Zone' : 'Zona Integritas'}
                  </span>
                  <div className="text-lg font-extrabold text-amber-700 mt-1">
                    WBK / WBBM
                  </div>
                  <span className="text-[10px] text-slate-500">
                    {isEn ? 'Corruption-Free Public Service Area' : 'Wilayah Bebas dari Korupsi'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
