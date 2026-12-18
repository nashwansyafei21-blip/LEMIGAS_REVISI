import React, { useState } from 'react';
import { 
  Activity, 
  ArrowRight, 
  Award, 
  CheckCircle, 
  Cog, 
  Droplet, 
  FileCheck2, 
  Flame, 
  FlaskConical, 
  Gauge, 
  Layers, 
  Microscope, 
  ShieldCheck, 
  Sliders 
} from 'lucide-react';

import { useLanguage } from '../context/LanguageContext';
import { LayananCategory } from '../types';

interface ServicesSectionProps {
  onOpenTarifModal: () => void;
  onOpenSampleTracker: () => void;
  onSelectLab?: (labId: string) => void;
  activeCategory?: LayananCategory;
  onChangeCategory?: (cat: LayananCategory) => void;
}

export const ServicesSection: React.FC<ServicesSectionProps> = ({
  onOpenTarifModal,
  onOpenSampleTracker,
  onSelectLab,
  activeCategory: controlledCategory,
  onChangeCategory
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'EN';

  const [localCategory, setLocalCategory] = useState<LayananCategory>('all');
  const activeCategory = controlledCategory ?? localCategory;
  const setActiveCategory = (cat: LayananCategory) => {
    setLocalCategory(cat);
    onChangeCategory?.(cat);
  };
  const [selectedServiceModal, setSelectedServiceModal] = useState<any | null>(null);

  const services = isEn
    ? [
        {
          id: 'srv-bbm',
          category: 'bbm',
          title: 'Fuel Oil (BBM) & Biofuel Testing',
          accreditation: 'KAN LP-001-IDN (ASTM / SNI)',
          icon: Droplet,
          iconColor: 'text-neutral-950 bg-[#FFE100]',
          description:
            'Quality and specification testing for gasoline (RON 90, 92, 95, 98), gasoil, B35 & B40 biodiesel, avtur, kerosene, and bioethanol in accordance with Directorate General of Oil and Gas regulations.',
          scope: [
            'Research Octane Number (RON) & Motor Octane Number (MON)',
            'CFR Engine Cetane Number & Cetane Index',
            'Biodiesel FAME Content B35/B40',
            'ASTM D86 Distillation & PMCC Flash Point',
            'Ultra-Low Sulfur Content Analysis'
          ],
          turnaround: '2 - 4 Working Days',
          labTarget: 'lab-bbm'
        },
        {
          id: 'srv-pelumas',
          category: 'pelumas',
          title: 'Lubricants Testing & LSPro Certification',
          accreditation: 'LSPro-031-IDN & LP-001-IDN',
          icon: Cog,
          iconColor: 'text-amber-800 bg-amber-100',
          description:
            'Comprehensive physical-chemical testing for automotive, diesel, transmission, hydraulic oils, and greases supporting Registered Lubricant Number (NPT) issuance and mandatory SNI certification.',
          scope: [
            'Kinematic Viscosity at 40°C & 100°C and VI',
            '22-Element Wear & Additive Metals (ICP-OES)',
            'Total Base Number (TBN) & TAN',
            'Foaming Tendency & Stability',
            'Noack Volatility & Cold Cranking Simulator'
          ],
          turnaround: '3 - 5 Working Days',
          labTarget: 'lab-pelumas'
        },
        {
          id: 'srv-gas',
          category: 'gas',
          title: 'Natural Gas, LNG & Commercial LPG Analysis',
          accreditation: 'GPA 2261 & ASTM D1945',
          icon: Flame,
          iconColor: 'text-neutral-950 bg-[#FFE100]',
          description:
            'Hydrocarbon composition determination from C1 to C6+, Gross Heating Value (GHV), sulfur and H2S impurities analysis for transmission pipeline custody transfer and commercial distribution.',
          scope: [
            'Gas Hydrocarbon Molar Composition C1 to C6+',
            'Gross Heating Value (GHV) & Wobbe Index',
            'H2S, Mercaptans & Total Sulfur Content',
            'Commercial LPG Propane & Butane Mix',
            'Hydrocarbon Dew Point & Moisture Content'
          ],
          turnaround: '2 - 3 Working Days',
          labTarget: 'lab-gas'
        },
        {
          id: 'srv-reservoir',
          category: 'hulu',
          title: 'Reservoir Core & PVT Fluid Analysis',
          accreditation: 'API RP 40 & RP 13B',
          icon: Layers,
          iconColor: 'text-amber-800 bg-amber-100',
          description:
            'Characterization of reservoir core rock properties (routine and special core analysis), crude oil PVT testing, EOR surfactant flooding evaluation, and drilling mud rheology testing.',
          scope: [
            'Routine Core Porosity & Permeability',
            'Crude Oil PVT Analysis (CCE, Flash, DLE)',
            'EOR Polymer & Surfactant Flooding Tests',
            'Thin-Section Petrography & Mineralogy',
            'Reservoir Rock Capillary Pressure Characterization'
          ],
          turnaround: '5 - 14 Working Days',
          labTarget: 'lab-eksploitasi'
        },
        {
          id: 'srv-korosi',
          category: 'hulu',
          title: 'Corrosion Testing, Metallurgy & Failure Analysis',
          accreditation: 'NACE / AMPP Standards',
          icon: Activity,
          iconColor: 'text-[#FFE100] bg-neutral-900',
          description:
            'Corrosion rate evaluation for oil, gas, and geothermal pipelines, dynamic flow simulation, high-temperature CO2/H2S corrosion inhibitor screening, and metallic failure analysis.',
          scope: [
            'Bubble Test & Corrosion Inhibitor Efficiency',
            'Rotating Cylinder Electrode (RCE) Flow Simulation',
            'Extreme Temperature & Pressure HPHT Autoclave Test',
            'Material Failure Analysis & Forensics',
            'Pipe Wall Thickness & Remaining Asset Life'
          ],
          turnaround: '5 - 10 Working Days',
          labTarget: 'lab-korosi'
        },
        {
          id: 'srv-kalibrasi',
          category: 'kalibrasi',
          title: 'Traceable Calibration & Metrology (LK-001)',
          accreditation: 'KAN LK-001-IDN (ISO/IEC 17025)',
          icon: Gauge,
          iconColor: 'text-amber-800 bg-amber-100',
          description:
            'Precision calibration services for pressure, temperature, mass, volume, and custody transfer oil-gas flow meters both in-house and on-site at customer facilities.',
          scope: [
            'Pressure Gauge & Standard DWT Calibration',
            'RTD & Thermocouple Temperature Sensor Calibration',
            'Analytical Balance & Standard Mass Calibration',
            'Volumetric Flask, Pipette & Burette Calibration',
            'Custody Metering Flow & Prover Tank Verification'
          ],
          turnaround: '3 - 5 Working Days',
          labTarget: 'lab-kalibrasi'
        }
      ]
    : [
        {
          id: 'srv-bbm',
          category: 'bbm',
          title: 'Pengujian Bahan Bakar Minyak (BBM) & Biofuel',
          accreditation: 'KAN LP-001-IDN (ASTM / SNI)',
          icon: Droplet,
          iconColor: 'text-neutral-950 bg-[#FFE100]',
          description: 'Layanan pengujian mutu dan spesifikasi bahan bakar bensin (RON 90, 92, 95, 98), minyak solar, biosolar B35 & B40, avtur, kerosene, dan bioetanol sesuai regulasi Kepdirjen Migas.',
          scope: ['Angka Oktan Riset (RON) & Motor (MON)', 'Angka Setana & Indeks Setana Mesin CFR', 'Kadar Biodiesel (FAME Content) B35/B40', 'Distilasi ASTM D86 & Titik Nyala PMCC', 'Kandungan Belerang Ultra Low Sulfur'],
          turnaround: '2 - 4 Hari Kerja',
          labTarget: 'lab-bbm'
        },
        {
          id: 'srv-pelumas',
          category: 'pelumas',
          title: 'Pengujian Pelumas & Sertifikasi LSPro',
          accreditation: 'LSPro-031-IDN & LP-001-IDN',
          icon: Cog,
          iconColor: 'text-amber-800 bg-amber-100',
          description: 'Pengujian fisika-kimia komprehensif untuk pelumas mesin bensin, diesel, transmisi, hidrolik, dan gemuk guna penerbitan Nomor Pelumas Terdaftar (NPT) dan sertifikasi SNI Wajib.',
          scope: ['Viskositas Kinematik 40°C & 100°C serta VI', 'Kandungan Logam Keausan ICP-OES 22 Unsur', 'Total Base Number (TBN) & TAN', 'Kecenderungan Berbusa (Foaming Tendency)', 'Penguapan Noack & Cold Cranking Simulator'],
          turnaround: '3 - 5 Hari Kerja',
          labTarget: 'lab-pelumas'
        },
        {
          id: 'srv-gas',
          category: 'gas',
          title: 'Analisis Gas Bumi, LNG & LPG Komersial',
          accreditation: 'GPA 2261 & ASTM D1945',
          icon: Flame,
          iconColor: 'text-neutral-950 bg-[#FFE100]',
          description: 'Penentuan komposisi hidrokarbon C1 sampai C6+, Gross Heating Value (GHV), impuritas sulfur dan H2S untuk keperluan custody transfer pipa transmisi dan distribusi komersial.',
          scope: ['Komposisi Mol Hidrokarbon Gas C1 s/d C6+', 'Gross Heating Value (GHV) & Wobbe Index', 'Kandungan H2S, Mercaptans & Total Sulfur', 'Komposisi Campuran LPG Propana & Butana', 'Titik Embun Hidrokarbon & Kadar Air'],
          turnaround: '2 - 3 Hari Kerja',
          labTarget: 'lab-gas'
        },
        {
          id: 'srv-reservoir',
          category: 'hulu',
          title: 'Analisis Batuan Reservoir & Fluida PVT',
          accreditation: 'API RP 40 & RP 13B',
          icon: Layers,
          iconColor: 'text-amber-800 bg-amber-100',
          description: 'Karakterisasi sifat fisik batuan inti bor (core plug routine & special), analisis PVT minyak mentah, uji injeksi surfaktan EOR, serta evaluasi reologi lumpur pemboran sumur migas.',
          scope: ['Porositas & Permeabilitas Rutin Batuan Inti', 'Analisis PVT Minyak Mentah (CCE, Flash, DLE)', 'Uji Injeksi Kimia Polimer & Surfaktan EOR', 'Petrografi Sayatan Tipis & Komposisi Mineral', 'Karakterisasi Tekanan Kapiler Batuan'],
          turnaround: '5 - 14 Hari Kerja',
          labTarget: 'lab-eksploitasi'
        },
        {
          id: 'srv-korosi',
          category: 'hulu',
          title: 'Uji Korosi, Metalurgi & Failure Analysis',
          accreditation: 'NACE / AMPP Standards',
          icon: Activity,
          iconColor: 'text-[#FFE100] bg-neutral-900',
          description: 'Evaluasi laju korosi fasilitas perpipaan migas dan panas bumi, simulasi aliran dinamis, pengujian efisiensi inhibitor korosi dalam lingkungan CO2/H2S suhu tinggi, dan analisis patahan logam.',
          scope: ['Uji Bubble Test & Efisiensi Inhibitor Korosi', 'Rotating Cylinder Electrode (RCE) Simulasi Aliran', 'Uji Autoclave HPHT Suhu & Tekanan Ekstrem', 'Analisis Kegagalan Material (Failure Analysis)', 'Pengukuran Ketebalan Pipa & Sisa Umur Aset'],
          turnaround: '5 - 10 Hari Kerja',
          labTarget: 'lab-korosi'
        },
        {
          id: 'srv-kalibrasi',
          category: 'kalibrasi',
          title: 'Jasa Kalibrasi & Metrologi Tertelusur (LK-001)',
          accreditation: 'KAN LK-001-IDN (ISO/IEC 17025)',
          icon: Gauge,
          iconColor: 'text-amber-800 bg-amber-100',
          description: 'Layanan kalibrasi presisi instrumen pengukuran tekanan, suhu, massa, volume, serta meter arus migas baik di laboratorium maupun di lokasi fasilitas operasional pelanggan (on-site).',
          scope: ['Kalibrasi Pressure Gauge & DWT Standar', 'Kalibrasi Sensor Suhu RTD & Thermocouple', 'Kalibrasi Timbangan Analitik & Massa Standar', 'Kalibrasi Labu Ukur, Pipet & Buret Volumetrik', 'Verifikasi Custody Metering Flow & Prover Tank'],
          turnaround: '3 - 5 Hari Kerja',
          labTarget: 'lab-kalibrasi'
        }
      ];

  const filteredServices = activeCategory === 'all' 
    ? services 
    : services.filter(s => s.category === activeCategory);

  const resolvedServiceModal = selectedServiceModal
    ? services.find(s => s.id === selectedServiceModal.id) || selectedServiceModal
    : null;

  return (
    <section id="layanan-section" className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-amber-900 bg-amber-50 px-3 py-1 rounded-full mb-3 border border-amber-200">
            <Award className="w-3.5 h-3.5 text-amber-600" />
            <span>
              {isEn
                ? 'BLU LEMIGAS Testing & Technical Services'
                : 'Layanan Pengujian & Jasa Teknis BLU LEMIGAS'}
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-neutral-900 tracking-tight">
            {isEn
              ? 'Comprehensive Oil & Gas Quality Testing Solutions'
              : 'Solusi Mutu & Pengujian Migas Terlengkap'}
          </h2>
          <p className="text-slate-600 text-sm sm:text-base mt-2">
            {isEn
              ? 'Supported by internationally accredited KAN LP-001-IDN & LK-001-IDN laboratories and experienced specialists across upstream and downstream energy sectors.'
              : 'Didukung puluhan laboratorium berstandar internasional, akreditasi KAN LP-001-IDN & LK-001-IDN, serta tenaga ahli berpengalaman di sektor hulu dan hilir minyak dan gas bumi.'}
          </p>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
            {(isEn
              ? [
                  { id: 'all', label: 'All Services' },
                  { id: 'bbm', label: 'Fuel & Biofuel' },
                  { id: 'pelumas', label: 'Lubricants & NPT' },
                  { id: 'gas', label: 'Natural Gas & LPG' },
                  { id: 'hulu', label: 'Reservoir & Corrosion' },
                  { id: 'kalibrasi', label: 'Calibration (LK-001)' }
                ]
              : [
                  { id: 'all', label: 'Semua Layanan' },
                  { id: 'bbm', label: 'BBM & Biofuel' },
                  { id: 'pelumas', label: 'Pelumas & NPT' },
                  { id: 'gas', label: 'Gas Bumi & LPG' },
                  { id: 'hulu', label: 'Reservoir & Korosi' },
                  { id: 'kalibrasi', label: 'Kalibrasi (LK-001)' }
                ]
            ).map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id as LayananCategory)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeCategory === cat.id
                    ? 'bg-[#FFE100] text-neutral-950 shadow-md scale-105'
                    : 'bg-slate-100 hover:bg-amber-50 text-slate-700'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Services Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredServices.map((srv) => {
            const Icon = srv.icon;
            return (
              <div
                key={srv.id}
                className="bg-slate-50/60 hover:bg-white rounded-2xl p-6 border border-slate-200 hover:border-amber-500 hover:shadow-xl transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  {/* Top Bar of Card */}
                  <div className="flex items-center justify-between mb-4">
                    <div className={`p-3 rounded-xl ${srv.iconColor} shadow-xs group-hover:scale-110 transition-transform`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900 bg-amber-100/80 px-2.5 py-1 rounded-full">
                      {srv.accreditation}
                    </span>
                  </div>

                  {/* Title & Description */}
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-amber-800 transition-colors">
                    {srv.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                    {srv.description}
                  </p>

                  {/* Scope bullets */}
                  <div className="mt-4 pt-4 border-t border-slate-200/60">
                    <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wide block mb-2">
                      {isEn ? 'Key Parameter Scope:' : 'Ruang Lingkup Parameter Utama:'}
                    </span>
                    <ul className="space-y-1.5 text-xs text-slate-600">
                      {srv.scope.map((item, idx) => (
                        <li key={idx} className="flex items-start space-x-1.5">
                          <CheckCircle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Footer of Card */}
                <div className="mt-6 pt-4 border-t border-slate-200/60 flex items-center justify-between">
                  <div className="text-[11px] text-slate-500">
                    {isEn ? 'Lead Time: ' : 'Waktu Uji: '}
                    <strong className="text-slate-800 font-semibold">{srv.turnaround}</strong>
                  </div>
                  <button
                    onClick={() => setSelectedServiceModal(srv)}
                    className="flex items-center space-x-1 text-xs font-bold text-amber-800 hover:text-amber-600 group-hover:translate-x-0.5 transition-transform"
                  >
                    <span>{isEn ? 'Details & Tariffs' : 'Detail & Tarif'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Banner: Simulasi Biaya & Ajukan Sampel */}
        <div className="mt-12 bg-gradient-to-r from-neutral-950 via-neutral-900 to-neutral-950 rounded-2xl p-6 sm:p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl border-b-4 border-[#FFE100]">
          <div className="space-y-1 text-center md:text-left">
            <span className="text-xs font-bold uppercase tracking-wider text-[#FFE100]">
              {isEn ? 'Public Service Agency (BLU) Tariff Transparency' : 'Transparansi Tarif Badan Layanan Umum (BLU)'}
            </span>
            <h3 className="text-xl sm:text-2xl font-extrabold text-white">
              {isEn
                ? 'Need an Official Laboratory Testing Cost Estimate?'
                : 'Ingin Mengetahui Estimasi Biaya Pengujian Resmi?'}
            </h3>
            <p className="text-xs sm:text-sm text-neutral-300 max-w-xl">
              {isEn
                ? 'Use LEMIGAS Interactive Tariff Calculator governed by Ministry of Finance Regulation (PMK) No. 171/PMK.05/2018.'
                : 'Gunakan Kalkulator Tarif Interaktif LEMIGAS berpedoman pada Peraturan Menteri Keuangan (PMK) No. 171/PMK.05/2018.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={onOpenTarifModal}
              className="px-5 py-3 rounded-xl bg-[#FFE100] hover:bg-amber-400 text-neutral-950 font-bold text-xs sm:text-sm transition-all shadow-md flex items-center space-x-2"
            >
              <Sliders className="w-4 h-4" />
              <span>{isEn ? 'Simulate PMK Tariffs Now' : 'Simulasi Tarif PMK Sekarang'}</span>
            </button>
            <button
              onClick={onOpenSampleTracker}
              className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs sm:text-sm transition-all border border-white/20"
            >
              {isEn ? 'Track PILT Sample' : 'Lacak Sampel PILT'}
            </button>
          </div>
        </div>

        {/* Modal: Detail Layanan */}
        {resolvedServiceModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto animate-in fade-in duration-200">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <div className="flex items-center space-x-3">
                  <div className={`p-2 rounded-lg ${resolvedServiceModal.iconColor}`}>
                    <resolvedServiceModal.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-neutral-900">
                      {resolvedServiceModal.title}
                    </h3>
                    <span className="text-xs font-semibold text-amber-900 bg-amber-100 px-2 py-0.5 rounded-full">
                      {resolvedServiceModal.accreditation}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedServiceModal(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4 py-4 text-xs text-slate-700 leading-relaxed">
                <div>
                  <h4 className="font-bold text-slate-900 uppercase tracking-wide mb-1">
                    {isEn ? 'Service Description & Reference Standards:' : 'Deskripsi Layanan & Standar Acuan:'}
                  </h4>
                  <p>{resolvedServiceModal.description}</p>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 uppercase tracking-wide mb-2">
                    {isEn ? 'Testing & Analytical Scope:' : 'Ruang Lingkup Pengujian & Analisis:'}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    {resolvedServiceModal.scope.map((item: string, idx: number) => (
                      <div key={idx} className="flex items-start space-x-1.5">
                        <CheckCircle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/80 text-amber-900">
                  <strong className="block font-bold mb-1">
                    {isEn ? 'PILT Sample Submission Guidelines:' : 'Ketentuan Pengiriman Sampel ke PILT:'}
                  </strong>
                  <p>
                    {isEn
                      ? 'Sample containers must be contamination-free, tightly sealed, and accompanied by a completed Testing Application Form (FPPU) and Safety Data Sheet (SDS).'
                      : 'Wadah sampel harus bebas kontaminasi, tersegel rapat, serta disertai Formulir Permohonan Pengujian Uji (FPPU) dan lembar Safety Data Sheet (SDS).'}
                  </p>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-200">
                <button
                  onClick={() => setSelectedServiceModal(null)}
                  className="px-4 py-2 rounded-lg font-semibold text-slate-600 hover:bg-slate-100"
                >
                  {isEn ? 'Close' : 'Tutup'}
                </button>
                <button
                  onClick={() => {
                    setSelectedServiceModal(null);
                    onOpenTarifModal();
                  }}
                  className="px-5 py-2 rounded-lg font-bold bg-[#FFE100] hover:bg-amber-400 text-neutral-950"
                >
                  {isEn ? 'Estimate Testing Cost' : 'Hitung Estimasi Biaya'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
