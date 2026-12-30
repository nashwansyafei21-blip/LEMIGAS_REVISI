import React, { useState } from 'react';
import { 
  CheckCircle2, 
  ChevronRight, 
  Cpu, 
  FlaskConical, 
  Info, 
  Layers, 
  Microscope, 
  Search, 
  ShieldCheck, 
  UserCheck 
} from 'lucide-react';
import { LABORATORIES_DATA } from '../data/lemigasData';
import { LABORATORIES_DATA_EN } from '../data/lemigasDataEn';
import { useLanguage } from '../context/LanguageContext';
import { LabDivision, Laboratory } from '../types';

interface LaboratoriesSectionProps {
  onOpenTarifModal: () => void;
  onOpenSampleTracker: () => void;
  selectedDivision?: LabDivision;
  onChangeDivision?: (div: LabDivision) => void;
}

export const LaboratoriesSection: React.FC<LaboratoriesSectionProps> = ({
  onOpenTarifModal,
  onOpenSampleTracker,
  selectedDivision: controlledDivision,
  onChangeDivision
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'EN';
  const labsSource = isEn ? LABORATORIES_DATA_EN : LABORATORIES_DATA;

  const [localDivision, setLocalDivision] = useState<LabDivision>('all');
  const selectedDivision = controlledDivision ?? localDivision;
  const setSelectedDivision = (div: LabDivision) => {
    setLocalDivision(div);
    onChangeDivision?.(div);
  };
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLabModal, setSelectedLabModal] = useState<Laboratory | null>(null);

  const filteredLabs = labsSource.filter((lab) => {
    const matchesDiv = selectedDivision === 'all' || lab.division === selectedDivision;
    const matchesQuery = lab.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lab.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lab.instruments.some(inst => inst.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesDiv && matchesQuery;
  });

  const resolvedLabModal = selectedLabModal
    ? labsSource.find((l) => l.id === selectedLabModal.id) || selectedLabModal
    : null;

  return (
    <section id="laboratorium-section" className="py-16 bg-slate-100/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-amber-900 bg-amber-50 px-3 py-1 rounded-full mb-3 border border-amber-200">
            <Microscope className="w-3.5 h-3.5 text-amber-700" />
            <span>{isEn ? 'World-Class Testing Facilities' : 'Fasilitas Pengujian Berstandar Dunia'}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-neutral-900 tracking-tight">
            {isEn
              ? 'LEMIGAS Testing & Calibration Laboratories'
              : 'Laboratorium Pengujian & Kalibrasi LEMIGAS'}
          </h2>
          <p className="text-slate-600 text-sm sm:text-base mt-2">
            {isEn
              ? 'Operating accredited KAN LP-001-IDN & LK-001-IDN laboratory units equipped with high-precision instrumentation to safeguard national oil and gas data accuracy.'
              : 'Mengoperasikan puluhan unit laboratorium terakreditasi KAN LP-001-IDN & LK-001-IDN, dilengkapi instrumen berteknologi tinggi untuk menjamin akurasi data uji sektor migas nasional.'}
          </p>

          {/* Division Filters & Search */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-8">
            <div className="flex flex-wrap items-center justify-center gap-2">
              {(isEn
                ? [
                    { id: 'all', label: 'All Laboratories' },
                    { id: 'hilir', label: 'Downstream Division' },
                    { id: 'hulu', label: 'Upstream Division' },
                    { id: 'penunjang', label: 'Corrosion, Calibration & Environment' }
                  ]
                : [
                    { id: 'all', label: 'Semua Laboratorium' },
                    { id: 'hilir', label: 'Divisi Hilir Migas' },
                    { id: 'hulu', label: 'Divisi Hulu (Eksplorasi/Eksploitasi)' },
                    { id: 'penunjang', label: 'Korosi, Kalibrasi & Lingkungan' }
                  ]
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setSelectedDivision(tab.id as LabDivision)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    selectedDivision === tab.id
                      ? 'bg-[#FFE100] text-neutral-950 shadow-md scale-105'
                      : 'bg-white hover:bg-amber-50 text-slate-700 border border-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Quick search input */}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder={isEn ? 'Search instrument or lab...' : 'Cari alat atau nama lab...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>
        </div>

        {/* Labs Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredLabs.map((lab) => (
            <div
              key={lab.id}
              className="bg-white rounded-2xl overflow-hidden border border-slate-200 hover:border-amber-500 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between group"
            >
              <div>
                {/* Lab Image & Badge */}
                <div className="relative h-48 w-full overflow-hidden bg-slate-900">
                  <img
                    src={lab.image}
                    alt={lab.name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/85 via-transparent to-transparent"></div>
                  
                  <div className="absolute top-3 left-3 bg-neutral-900/90 text-[#FFE100] backdrop-blur-xs text-[10px] font-bold px-2.5 py-1 rounded-full border border-[#FFE100]/40">
                    {lab.kanAccreditation}
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <span className="text-[10px] uppercase font-bold text-[#FFE100] block">
                      {lab.division === 'hilir'
                        ? isEn
                          ? 'Downstream Oil & Gas Division'
                          : 'Divisi Hilir Migas'
                        : lab.division === 'hulu'
                        ? isEn
                          ? 'Upstream Oil & Gas Division'
                          : 'Divisi Hulu Migas'
                        : isEn
                        ? 'Technical Support Division'
                        : 'Divisi Penunjang Teknis'}
                    </span>
                    <h3 className="font-extrabold text-base leading-snug drop-shadow-sm">
                      {lab.name}
                    </h3>
                  </div>
                </div>

                {/* Lab Content */}
                <div className="p-5">
                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {lab.description}
                  </p>

                  {/* Highlights: Instruments */}
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <span className="text-[11px] font-bold text-slate-800 flex items-center space-x-1.5 mb-2">
                      <Cpu className="w-3.5 h-3.5 text-amber-700" />
                      <span>{isEn ? 'Key Instruments & Equipment:' : 'Instrumen & Peralatan Utama:'}</span>
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {lab.instruments.slice(0, 3).map((inst, i) => (
                        <span
                          key={i}
                          className="text-[10px] bg-slate-100 text-slate-700 px-2 py-1 rounded-md font-medium border border-slate-200"
                        >
                          {inst}
                        </span>
                      ))}
                      {lab.instruments.length > 3 && (
                        <span className="text-[10px] bg-amber-100 text-amber-900 px-2 py-1 rounded-md font-bold">
                          +{lab.instruments.length - 3} {isEn ? 'more' : 'lainnya'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Lab Footer Card */}
              <div className="p-5 pt-0">
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <div className="text-[11px] text-slate-500 truncate max-w-[170px]">
                    {isEn ? 'Lab Head: ' : 'Kepala Lab: '}
                    <strong className="text-slate-700 font-semibold">{lab.head}</strong>
                  </div>
                  <button
                    onClick={() => setSelectedLabModal(lab)}
                    className="flex items-center space-x-1 text-xs font-bold text-amber-800 hover:text-amber-600 group-hover:translate-x-0.5 transition-transform"
                  >
                    <span>{isEn ? 'Explore Lab' : 'Eksplorasi Lab'}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Modal: Detail Laboratorium */}
        {resolvedLabModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-in fade-in duration-200">
              {/* Modal Banner */}
              <div className="relative h-48 w-full bg-slate-900">
                <img
                  src={resolvedLabModal.image}
                  alt={resolvedLabModal.name}
                  decoding="async"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent"></div>
                <button
                  onClick={() => setSelectedLabModal(null)}
                  className="absolute top-4 right-4 bg-black/40 text-white hover:bg-black/70 p-2 rounded-full transition-colors"
                >
                  ✕
                </button>
                <div className="absolute bottom-4 left-6 right-6 text-white">
                  <span className="text-xs font-bold text-amber-300 uppercase">
                    {resolvedLabModal.kanAccreditation}
                  </span>
                  <h3 className="text-xl sm:text-2xl font-bold">{resolvedLabModal.name}</h3>
                </div>
              </div>

              <div className="p-6 space-y-5 text-xs text-slate-700">
                <div>
                  <h4 className="font-bold text-slate-900 uppercase tracking-wide text-xs mb-1">
                    {isEn ? 'Laboratory Description:' : 'Deskripsi Laboratorium:'}
                  </h4>
                  <p className="leading-relaxed">{resolvedLabModal.description}</p>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 uppercase tracking-wide text-xs mb-2">
                    {isEn
                      ? 'High-Precision Instruments & Equipment:'
                      : 'Daftar Peralatan & Instrumen Berteknologi Tinggi:'}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {resolvedLabModal.instruments.map((item, idx) => (
                      <div key={idx} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 font-mono text-[11px] flex items-center space-x-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0"></span>
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 uppercase tracking-wide text-xs mb-2">
                    {isEn ? 'Analytical Scope & Capabilities:' : 'Kapabilitas & Ruang Lingkup Analisis:'}
                  </h4>
                  <ul className="space-y-1.5">
                    {resolvedLabModal.capabilities.map((cap, idx) => (
                      <li key={idx} className="flex items-start space-x-2">
                        <CheckCircle2 className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                        <span>{cap}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-amber-900 font-semibold block">
                      {isEn ? 'Technical Manager:' : 'Penanggung Jawab Teknis:'}
                    </span>
                    <strong className="text-sm text-slate-900">{resolvedLabModal.head}</strong>
                  </div>
                  <span className="text-xs px-2.5 py-1 bg-neutral-900 text-[#FFE100] font-bold rounded-lg">
                    {isEn ? 'ASTM / ISO / SNI Standards' : 'Standar ASTM / ISO / SNI'}
                  </span>
                </div>
              </div>

              <div className="flex justify-end space-x-2 p-4 bg-slate-50 border-t border-slate-200 rounded-b-2xl">
                <button
                  onClick={() => setSelectedLabModal(null)}
                  className="px-4 py-2 rounded-lg font-semibold text-slate-600 hover:bg-slate-200"
                >
                  {isEn ? 'Close' : 'Tutup'}
                </button>
                <button
                  onClick={() => {
                    setSelectedLabModal(null);
                    onOpenTarifModal();
                  }}
                  className="px-5 py-2 rounded-lg font-bold bg-[#FFE100] hover:bg-amber-400 text-neutral-950"
                >
                  {isEn ? 'Simulate Testing Tariffs' : 'Simulasi Tarif Uji Lab Ini'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
