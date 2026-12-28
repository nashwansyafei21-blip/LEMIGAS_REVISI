import React, { useEffect, useState } from 'react';
import { 
  AlertCircle, 
  ArrowRight, 
  CheckCircle2, 
  Clock, 
  Download, 
  FileCheck, 
  FilePlus2, 
  FileSearch, 
  FileText, 
  Layers, 
  Plus, 
  QrCode, 
  Search, 
  ShieldCheck, 
  UserCheck 
} from 'lucide-react';
import { MOCK_SAMPLES } from '../data/lemigasData';
import { MOCK_SAMPLES_EN } from '../data/lemigasDataEn';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { SampleTracking } from '../types';
import {
  createSampleWithContact,
  fetchSampleByCode,
  fetchUserSamples,
  generateSampleCode,
} from '../utils/firestoreService';
import {
  createPhpSample,
  fetchPhpSampleByCode,
  isPhpApiEnabled,
} from '../utils/phpApiService';

interface PiltTrackingSectionProps {
  initialCode?: string;
  onOpenShuModal: (sample?: SampleTracking) => void;
}

export const PiltTrackingSection: React.FC<PiltTrackingSectionProps> = ({
  initialCode = 'LMG-2026-BBM-0492',
  onOpenShuModal
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'EN';
  const { user, authReady, isAdmin, signInWithGoogle, signingIn } = useAuth();

  const [savedSamples, setSavedSamples] = useState<SampleTracking[]>([]);
  const [customSamples, setCustomSamples] = useState<SampleTracking[]>([]);
  const [searchQuery, setSearchQuery] = useState(initialCode);
  const [selectedSampleCode, setSelectedSampleCode] = useState<string>(initialCode);
  const [showRequestForm, setShowRequestForm] = useState(false);

  const baseSamples = isEn ? MOCK_SAMPLES_EN : MOCK_SAMPLES;
  const samplesMap = new Map<string, SampleTracking>();
  // Prioritaskan data terbaru dari database agar edit di phpMyAdmin langsung menimpa data bawaan
  for (const item of [...savedSamples, ...customSamples, ...baseSamples]) {
    if (!samplesMap.has(item.sampleCode)) {
      samplesMap.set(item.sampleCode, item);
    }
  }
  const samplesList = Array.from(samplesMap.values());
  const selectedSample =
    samplesList.find((s) => s.sampleCode === selectedSampleCode) || samplesList[0];

  // New Sample Form State
  const [newCompany, setNewCompany] = useState('');
  const [newSampleName, setNewSampleName] = useState('');
  const [newCommodity, setNewCommodity] = useState(isEn ? 'Fuel Oil (BBM)' : 'Bahan Bakar Minyak (BBM)');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittingSample, setSubmittingSample] = useState(false);

  useEffect(() => {
    if (isPhpApiEnabled) {
      let active = true;
      const presetCodes = ['LMG-2026-BBM-0492', 'LMG-2026-LUB-1088', 'LMG-2026-GAS-0315'];
      Promise.all(presetCodes.map((code) => fetchPhpSampleByCode(code)))
        .then((results) => {
          if (!active) return;
          const live = results.filter((item): item is SampleTracking => item !== null);
          if (live.length > 0) {
            setSavedSamples((prev) => {
              const liveCodes = new Set(live.map((s) => s.sampleCode));
              return [...live, ...prev.filter((s) => !liveCodes.has(s.sampleCode))];
            });
          }
        })
        .catch((err) => {
          console.warn('Gagal memuat sampel dari PHP+MySQL:', err);
        });
      return () => {
        active = false;
      };
    }

    if (!authReady || !user) {
      setSavedSamples([]);
      return;
    }
    let active = true;
    fetchUserSamples(user.uid, isAdmin)
      .then((items) => {
        if (active) setSavedSamples(items);
      })
      .catch((err) => {
        console.error('Failed to load samples:', err);
      });
    return () => {
      active = false;
    };
  }, [authReady, user, isAdmin]);

  useEffect(() => {
    if (initialCode) {
      setSearchQuery(initialCode);
      setSelectedSampleCode(initialCode);
    }
  }, [initialCode]);

  const getSampleStatusLabel = (status: SampleTracking['status']) => {
    if (!isEn) return status;
    if (status === 'Selesai') return 'Completed';
    if (status === 'Pengujian') return 'Lab Testing';
    if (status === 'Kaji Ulang') return 'Under Review';
    if (status === 'Validasi SHU') return 'Validation';
    return 'Receiving';
  };

  const handleSearch = async (codeToSearch: string) => {
    const trimmed = codeToSearch.trim();

    if (isPhpApiEnabled && trimmed.toUpperCase().startsWith('LMG-')) {
      const fromPhp = await fetchPhpSampleByCode(trimmed);
      if (fromPhp) {
        setSavedSamples((prev) => [
          fromPhp,
          ...prev.filter((item) => item.sampleCode !== fromPhp.sampleCode),
        ]);
        setSelectedSampleCode(fromPhp.sampleCode);
        setSearchQuery(fromPhp.sampleCode);
        return;
      }
    }

    const found = samplesList.find(s => 
      s.sampleCode.toLowerCase().includes(trimmed.toLowerCase()) ||
      s.customerName.toLowerCase().includes(trimmed.toLowerCase())
    );

    if (found) {
      setSelectedSampleCode(found.sampleCode);
      setSearchQuery(found.sampleCode);
      return;
    }

    if (!isPhpApiEnabled && user && trimmed.toUpperCase().startsWith('LMG-')) {
      const fromDb = await fetchSampleByCode(trimmed);
      if (fromDb) {
        setSavedSamples(prev => [
          fromDb,
          ...prev.filter(item => item.sampleCode !== fromDb.sampleCode)
        ]);
        setSelectedSampleCode(fromDb.sampleCode);
        setSearchQuery(fromDb.sampleCode);
        return;
      }
    }

    const generatedSample: SampleTracking = {
      sampleCode: trimmed.toUpperCase().startsWith('LMG-') ? trimmed.toUpperCase() : `LMG-2026-GEN-${Math.floor(1000 + Math.random() * 9000)}`,
      customerName: 'PT Energi Mitra Mandiri Tbk',
      sampleType: isEn ? 'Routine Oil & Gas Quality Test Sample' : 'Sampel Uji Rutin Mutu Migas',
      submissionDate: isEn ? 'October 29, 2026' : '29 Oktober 2026',
      estimatedCompletionDate: isEn ? 'November 04, 2026' : '04 November 2026',
      currentStep: 3,
      status: 'Pengujian',
      progressPercent: 60,
      notes: isEn
        ? 'Sample received by PILT officer and currently undergoing ASTM standard laboratory testing.'
        : 'Sampel telah diterima petugas PILT dan sedang dalam pengujian parameter laboratorium berstandar ASTM.',
      parameters: isEn
        ? [
            { name: 'Density at 15°C', method: 'ASTM D4052', result: '842.1 kg/m³', spec: '815 - 860 kg/m³', status: 'Completed' },
            { name: 'Kinematic Viscosity at 40°C', method: 'ASTM D445', result: '3.12 cSt', spec: '2.0 - 4.5 cSt', status: 'Completed' },
            { name: 'Flash Point PMCC', method: 'ASTM D93', result: 'Testing in Progress', spec: 'Min. 52.0°C', status: 'In Progress' },
            { name: 'Sulfur Content', method: 'ASTM D4294', result: 'Instrument Queue', spec: 'Max. 50 ppm', status: 'Pending' }
          ]
        : [
            { name: 'Massa Jenis / Densitas 15°C', method: 'ASTM D4052', result: '842.1 kg/m³', spec: '815 - 860 kg/m³', status: 'Completed' },
            { name: 'Viskositas Kinematik 40°C', method: 'ASTM D445', result: '3.12 cSt', spec: '2.0 - 4.5 cSt', status: 'Completed' },
            { name: 'Titik Nyala Flash Point', method: 'ASTM D93', result: 'Sedang Berlangsung', spec: 'Min. 52.0°C', status: 'In Progress' },
            { name: 'Kandungan Sulfur', method: 'ASTM D4294', result: 'Antrean Instrument', spec: 'Maks. 50 ppm', status: 'Pending' }
          ]
    };
    setCustomSamples(prev => [generatedSample, ...prev]);
    setSelectedSampleCode(generatedSample.sampleCode);
    setSearchQuery(generatedSample.sampleCode);
  };

  const handleCreateNewSample = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompany.trim() || !newSampleName.trim()) return;

    if (isPhpApiEnabled) {
      if (!newEmail.trim()) {
        setFormError(
          isEn
            ? 'Technical PIC Email is required to register the sample in MySQL.'
            : 'Email PIC Teknis wajib diisi untuk menyimpan sampel ke MySQL.'
        );
        return;
      }
      setFormError(null);
      setSubmittingSample(true);
      try {
        const saved = await createPhpSample({
          companyName: newCompany.trim(),
          sampleType: `${newCommodity} - ${newSampleName.trim()}`,
          commodityLabel: newCommodity,
          contactEmail: newEmail.trim(),
          phoneNumber: newPhone.trim(),
        });
        setSavedSamples((prev) => [saved, ...prev]);
        setSelectedSampleCode(saved.sampleCode);
        setSearchQuery(saved.sampleCode);
        setFormSuccess(saved.sampleCode);
        setTimeout(() => {
          setShowRequestForm(false);
          setFormSuccess(null);
          setNewCompany('');
          setNewSampleName('');
          setNewEmail('');
          setNewPhone('');
        }, 2200);
      } catch (err) {
        setFormError(
          err instanceof Error
            ? err.message
            : isEn
              ? 'Failed to save sample to MySQL.'
              : 'Gagal menyimpan sampel ke MySQL.'
        );
      } finally {
        setSubmittingSample(false);
      }
      return;
    }

    if (!user) {
      setFormError(
        isEn
          ? 'Please sign in with Google to save your application to the database.'
          : 'Silakan masuk dengan Google terlebih dahulu agar permohonan tersimpan ke database.'
      );
      return;
    }

    setFormError(null);
    setSubmittingSample(true);

    const code = generateSampleCode();
    const newEntry: SampleTracking = {
      sampleCode: code,
      customerName: newCompany.trim(),
      sampleType: `${newCommodity} - ${newSampleName.trim()}`,
      submissionDate: new Date().toLocaleDateString(isEn ? 'en-US' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
      estimatedCompletionDate: isEn ? 'November 06, 2026' : '06 November 2026',
      currentStep: 2,
      status: 'Kaji Ulang',
      progressPercent: 30,
      notes: isEn
        ? 'Application successfully registered online in the PILT system. Awaiting physical sample verification at the receiving desk.'
        : 'Permohonan berhasil didaftarkan secara online di sistem PILT. Menunggu verifikasi fisik sampel di loket penerimaan.',
      parameters: isEn
        ? [
            { name: 'Physical & Seal Verification', method: 'PILT SOP', result: 'Fully Verified', spec: 'Compliant SNI/ASTM', status: 'Completed' },
            { name: 'Laboratory Instrument Scheduling', method: 'Lab Management', result: 'In Queue', spec: 'Technical Review', status: 'In Progress' }
          ]
        : [
            { name: 'Verifikasi Fisik & Segel Sampel', method: 'Prosedur PILT', result: 'Terverifikasi Lengkap', spec: 'Sesuai SNI/ASTM', status: 'Completed' },
            { name: 'Penjadwalan Alat Uji Laboratorium', method: 'Manajemen Lab', result: 'Dalam Antrean', spec: 'Kaji Ulang Teknis', status: 'In Progress' }
          ]
    };

    try {
      const saved = await createSampleWithContact(newEntry, {
        email: newEmail,
        phone: newPhone
      });
      setSavedSamples(prev => [saved, ...prev]);
      setSelectedSampleCode(saved.sampleCode);
      setSearchQuery(saved.sampleCode);
      setFormSuccess(saved.sampleCode);
      setTimeout(() => {
        setShowRequestForm(false);
        setFormSuccess(null);
        setNewCompany('');
        setNewSampleName('');
        setNewEmail('');
        setNewPhone('');
      }, 2200);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Failed to save application. Please try again.'
            : 'Gagal menyimpan permohonan. Silakan coba lagi.'
      );
    } finally {
      setSubmittingSample(false);
    }
  };

  const steps = isEn
    ? [
        { step: 1, title: 'Sample Receipt', desc: 'PILT Counter & Seal Verification' },
        { step: 2, title: 'Technical Review', desc: 'Method Validation & Work Order' },
        { step: 3, title: 'Laboratory Testing', desc: 'Accredited Instrument Analysis' },
        { step: 4, title: 'Validation & E-Sign', desc: 'Result QA & BSrE Digital Sign' },
        { step: 5, title: 'CoA Issuance', desc: 'Completed & Ready to Download' }
      ]
    : [
        { step: 1, title: 'Penerimaan Sampel', desc: 'Loket PILT & Verifikasi Segel' },
        { step: 2, title: 'Kaji Ulang Teknis', desc: 'Validasi Metode & SPK Lab' },
        { step: 3, title: 'Pengujian Laboratorium', desc: 'Analisis Instrumen Terakreditasi' },
        { step: 4, title: 'Validasi & Penandatanganan', desc: 'Kaji Hasil & E-Sign BSrE' },
        { step: 5, title: 'Penerbitan SHU', desc: 'Selesai & Siap Diunduh' }
      ];

  return (
    <section id="pilt-section" className="py-16 bg-gradient-to-b from-slate-50 to-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Header Title */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <div className="inline-flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-amber-900 bg-amber-100/80 px-3 py-1 rounded-full mb-2">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-800" />
              <span>
                {isEn
                  ? 'Integrated Service Information Center (PILT) LEMIGAS'
                  : 'Pusat Informasi Layanan Terpadu (PILT) LEMIGAS'}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-900 tracking-tight">
              {isEn ? 'Online Sample Testing Tracking System' : 'Sistem Pelacakan Sampel Pengujian Online'}
            </h2>
            <p className="text-slate-600 text-sm max-w-2xl mt-1">
              {isEn
                ? 'Monitor your laboratory sample testing progress in real time—from registration and instrument analysis to digital Certificate of Analysis (SHU) issuance.'
                : 'Pantau status pengujian sampel laboratorium Anda secara real-time dari registrasi, analisis instrumen, hingga penerbitan Sertifikat Hasil Uji (SHU) digital.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowRequestForm(true)}
              className="flex items-center space-x-2 bg-[#FFE100] hover:bg-amber-400 text-neutral-950 font-bold text-xs px-4 py-2.5 rounded-xl shadow-xs transition-colors"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>{isEn ? 'Submit New Test Request' : 'Daftar Permohonan Uji Baru'}</span>
            </button>
          </div>
        </div>

        {/* Search Bar & Sample Presets */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 mb-8">
          <form 
            onSubmit={(e) => { e.preventDefault(); void handleSearch(searchQuery); }}
            className="flex flex-col sm:flex-row items-center gap-3"
          >
            <div className="relative flex-1 w-full">
              <FileSearch className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isEn
                    ? 'Enter Sample Number (e.g., LMG-2026-BBM-0492) or Company Name...'
                    : 'Masukkan Nomor Sampel (Contoh: LMG-2026-BBM-0492) atau Nama Perusahaan...'
                }
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm text-slate-800 font-mono"
              />
            </div>
            <button
              type="submit"
              className="w-full sm:w-auto px-6 py-3 bg-[#FFE100] hover:bg-amber-400 text-neutral-950 font-bold text-sm rounded-xl transition-colors flex items-center justify-center space-x-2 shadow-xs"
            >
              <Search className="w-4 h-4" />
              <span>{isEn ? 'Track Sample' : 'Cari Status Sampel'}</span>
            </button>
          </form>

          {/* Quick Preset Buttons */}
          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">
              {isEn ? 'Active Sample Presets:' : 'Contoh Sampel Aktif:'}
            </span>
            {samplesList.slice(0, 3).map((item) => (
              <button
                key={item.sampleCode}
                onClick={() => {
                  setSelectedSampleCode(item.sampleCode);
                  setSearchQuery(item.sampleCode);
                }}
                className={`px-3 py-1.5 rounded-lg border font-mono transition-colors ${
                  selectedSample.sampleCode === item.sampleCode
                    ? 'bg-neutral-900 text-[#FFE100] border-neutral-900 font-bold'
                    : 'bg-slate-50 hover:bg-amber-50 text-slate-700 border-slate-200'
                }`}
              >
                {item.sampleCode}
                <span className={`ml-1.5 text-[10px] px-1.5 py-0.2 rounded ${
                  item.status === 'Selesai' ? 'bg-[#FFE100] text-neutral-950' : 'bg-amber-100 text-amber-900'
                }`}>
                  {getSampleStatusLabel(item.status)}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Tracking Detail Card */}
        {selectedSample && (
          <div className="bg-white rounded-2xl shadow-md border border-slate-200 overflow-hidden">
            {/* Card Header */}
            <div className="bg-gradient-to-r from-neutral-950 to-neutral-900 p-6 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 border-b-4 border-[#FFE100]">
              <div>
                <div className="flex items-center space-x-2 text-xs text-[#FFE100] font-mono mb-1">
                  <span>{isEn ? 'Sample Registration No.:' : 'Nomor Registrasi Sampel:'}</span>
                  <strong className="text-white bg-neutral-800 px-2.5 py-0.5 rounded border border-neutral-700">
                    {selectedSample.sampleCode}
                  </strong>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  {selectedSample.sampleType}
                </h3>
                <p className="text-sm text-neutral-200 mt-1 flex items-center gap-2">
                  <span>{isEn ? 'Client / Applicant:' : 'Pelanggan / Pemohon:'}</span>
                  <strong className="text-white underline decoration-[#FFE100] underline-offset-4">
                    {selectedSample.customerName}
                  </strong>
                </p>
              </div>

              {/* Status Badge & Action */}
              <div className="flex flex-col sm:flex-row md:flex-col items-start md:items-end gap-2">
                <div className="flex items-center space-x-2">
                  <span className={`px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                    selectedSample.status === 'Selesai'
                      ? 'bg-[#FFE100] text-neutral-950'
                      : 'bg-amber-300 text-neutral-950'
                  }`}>
                    {isEn ? 'Status:' : 'Status:'} {getSampleStatusLabel(selectedSample.status)} ({selectedSample.progressPercent}%)
                  </span>
                </div>

                {selectedSample.status === 'Selesai' && (
                  <button
                    onClick={() => onOpenShuModal(selectedSample)}
                    className="flex items-center space-x-2 bg-[#FFE100] hover:bg-amber-400 text-neutral-950 text-xs font-bold px-3.5 py-2 rounded-lg transition-colors shadow-xs"
                  >
                    <FileCheck className="w-4 h-4 text-neutral-950" />
                    <span>{isEn ? 'View / Print Digital CoA (SHU)' : 'Lihat / Cetak SHU Digital'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* 5-Step Visual Progress Bar */}
            <div className="p-6 sm:p-8 bg-slate-50/70 border-b border-slate-200">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-6">
                {isEn ? 'LEMIGAS PILT Testing Workflow Stages:' : 'Alur Tahapan Layanan Pengujian PILT LEMIGAS:'}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 relative">
                {steps.map((st) => {
                  const isDone = selectedSample.currentStep > st.step || (selectedSample.currentStep === 5 && st.step === 5);
                  const isCurrent = selectedSample.currentStep === st.step;

                  return (
                    <div key={st.step} className="flex flex-col items-start sm:items-center text-left sm:text-center relative group">
                      {/* Step Circle Indicator */}
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm mb-2 transition-all ${
                        isDone
                          ? 'bg-neutral-900 text-[#FFE100] shadow-md'
                          : isCurrent
                          ? 'bg-[#FFE100] text-neutral-950 ring-4 ring-amber-200 font-extrabold shadow-md'
                          : 'bg-slate-200 text-slate-500'
                      }`}>
                        {isDone ? <CheckCircle2 className="w-5 h-5" /> : st.step}
                      </div>

                      {/* Step Details */}
                      <span className={`text-xs font-bold ${
                        isCurrent ? 'text-amber-800 font-extrabold' : 'text-slate-800'
                      }`}>
                        {st.title}
                      </span>
                      <span className="text-[11px] text-slate-500 mt-0.5 leading-tight">
                        {st.desc}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Progress Line Bar */}
              <div className="w-full bg-slate-200 h-2 rounded-full mt-6 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-neutral-900 via-amber-500 to-[#FFE100] h-full transition-all duration-700"
                  style={{ width: `${selectedSample.progressPercent}%` }}
                ></div>
              </div>
            </div>

            {/* Metadata Summary Grid */}
            <div className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-4 border-b border-slate-200 bg-white">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-[11px] font-semibold text-slate-500 block">
                  {isEn ? 'PILT Registration Date:' : 'Tanggal Registrasi PILT:'}
                </span>
                <span className="font-bold text-slate-800 text-sm">{selectedSample.submissionDate}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-[11px] font-semibold text-slate-500 block">
                  {isEn ? 'Estimated CoA Completion:' : 'Estimasi Penerbitan SHU:'}
                </span>
                <span className="font-bold text-neutral-900 text-sm">{selectedSample.estimatedCompletionDate}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-[11px] font-semibold text-slate-500 block">
                  {isEn ? 'Certificate Number (SHU):' : 'Nomor Sertifikat (SHU):'}
                </span>
                <span className="font-mono font-bold text-amber-800 text-sm">
                  {selectedSample.shuNumber || (isEn ? 'Pending Test Completion' : 'Menunggu Selesai Pengujian')}
                </span>
              </div>
            </div>

            {/* Parameters Table */}
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-sm font-extrabold text-neutral-900 uppercase tracking-wide flex items-center gap-2">
                  <FileText className="w-4 h-4 text-amber-700" />
                  <span>
                    {isEn
                      ? 'Registered Test Parameters & Laboratory Results'
                      : 'Daftar Parameter Uji & Hasil Pengujian Laboratorium'}
                  </span>
                </h4>
                <span className="text-xs text-slate-500 font-medium">
                  {selectedSample.parameters.length} {isEn ? 'Registered Parameters' : 'Parameter Uji Terdaftar'}
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-neutral-900 text-[#FFE100] uppercase text-[11px] font-semibold tracking-wider">
                    <tr>
                      <th className="py-3 px-4">{isEn ? 'Test Parameter' : 'Parameter Uji'}</th>
                      <th className="py-3 px-4">{isEn ? 'Standard Method' : 'Metode Standar Acuan'}</th>
                      <th className="py-3 px-4">{isEn ? 'Migas Specification' : 'Spesifikasi Kepdirjen Migas'}</th>
                      <th className="py-3 px-4">{isEn ? 'Laboratory Result' : 'Hasil Uji Laboratorium'}</th>
                      <th className="py-3 px-4 text-right">{isEn ? 'Analysis Status' : 'Status Analisis'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedSample.parameters.map((param, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-4 font-semibold text-slate-900">{param.name}</td>
                        <td className="py-3 px-4 font-mono text-slate-600">{param.method}</td>
                        <td className="py-3 px-4 text-slate-600">{param.spec}</td>
                        <td className="py-3 px-4 font-bold text-amber-800 font-mono">
                          {param.result}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            param.status === 'Completed'
                              ? 'bg-[#FFE100] text-neutral-950'
                              : param.status === 'In Progress'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-slate-100 text-slate-600'
                          }`}>
                            {param.status === 'Completed'
                              ? isEn
                                ? 'Completed'
                                : 'Selesai'
                              : param.status === 'In Progress'
                              ? isEn
                                ? 'Lab Testing'
                                : 'Uji Lab'
                              : isEn
                              ? 'In Queue'
                              : 'Antrean'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {selectedSample.notes && (
                <div className="mt-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-900 text-xs flex items-start space-x-2">
                  <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
                  <p>
                    <strong className="font-semibold">
                      {isEn ? 'PILT Technical Manager Note: ' : 'Catatan Manajer Teknis PILT: '}
                    </strong>
                    {selectedSample.notes}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Modal: Permohonan Pengujian Uji Baru */}
        {showRequestForm && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full p-6 max-h-[90vh] overflow-y-auto animate-in fade-in duration-200">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <div>
                  <h3 className="text-lg font-bold text-neutral-900">
                    {isEn
                      ? 'Sample Testing Request Registration (FPPU)'
                      : 'Pendaftaran Permohonan Pengujian Sampel (FPPU)'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {isEn
                      ? 'Integrated Service Information Center (PILT) LEMIGAS'
                      : 'Pusat Informasi Layanan Terpadu (PILT) LEMIGAS'}
                  </p>
                </div>
                <button
                  onClick={() => setShowRequestForm(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                >
                  ✕
                </button>
              </div>

              {formSuccess ? (
                <div className="py-8 text-center space-y-3">
                  <CheckCircle2 className="w-12 h-12 text-amber-600 mx-auto" />
                  <h4 className="text-lg font-bold text-slate-800">
                    {isEn ? 'Request Successfully Registered!' : 'Permohonan Berhasil Terdaftar!'}
                  </h4>
                  <p className="text-xs text-slate-600">
                    {isEn ? (
                      <>
                        Your sample registration code is: <strong className="font-mono text-amber-800">{formSuccess}</strong>. Please deliver your sealed sample to the PILT Cipulir reception desk.
                      </>
                    ) : (
                      <>
                        Nomor registrasi sampel Anda adalah: <strong className="font-mono text-amber-800">{formSuccess}</strong>. Silakan serahkan fisik sampel ke loket PILT Cipulir.
                      </>
                    )}
                  </p>
                </div>
              ) : (
                <form onSubmit={(e) => void handleCreateNewSample(e)} className="space-y-4 pt-4">
                  {!isPhpApiEnabled && !user && (
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-700">
                        {isEn
                          ? 'Sign in with Google to save this request to your account.'
                          : 'Masuk dengan Google agar permohonan uji tersimpan ke akun Anda.'}
                      </span>
                      <button
                        type="button"
                        disabled={signingIn}
                        onClick={() => void signInWithGoogle()}
                        className="px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-[#FFE100] text-[11px] font-bold shrink-0 cursor-pointer"
                      >
                        {isEn ? 'Sign In with Google' : 'Masuk dengan Google'}
                      </button>
                    </div>
                  )}

                  {formError && (
                    <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-[11px]">
                      {formError}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isEn ? 'Applicant Institution / Company Name *' : 'Nama Instansi / Perusahaan Pemohon *'}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      placeholder={isEn ? 'e.g., PT Surya Migas Mandiri' : 'Contoh: PT Surya Migas Mandiri'}
                      value={newCompany}
                      onChange={(e) => setNewCompany(e.target.value)}
                      className="w-full text-xs px-3 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isEn ? 'Testing Commodity *' : 'Komoditas Pengujian *'}
                      </label>
                      <select
                        value={newCommodity}
                        onChange={(e) => setNewCommodity(e.target.value)}
                        className="w-full text-xs px-3 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      >
                        {(isEn
                          ? [
                              'Fuel Oil (BBM)',
                              'Biofuel / Biodiesel (B35 & B40)',
                              'Lubricants & Grease',
                              'Natural Gas & LPG',
                              'Reservoir Rock & Core Plug',
                              'Corrosion Inhibitor & Metallurgy',
                              'Instrument Calibration Services'
                            ]
                          : [
                              'Bahan Bakar Minyak (BBM)',
                              'Biofuel / Biodiesel (B35 & B40)',
                              'Minyak Pelumas & Gemuk',
                              'Gas Bumi & LPG',
                              'Batuan Reservoir & Core Plug',
                              'Inhibitor Korosi & Metalurgi',
                              'Jasa Kalibrasi Alat'
                            ]
                        ).map((opt) => (
                          <option key={opt}>{opt}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isEn ? 'Sample Identifier / Code *' : 'Identitas / Kode Sampel Pemohon *'}
                      </label>
                      <input
                        type="text"
                        required
                        placeholder={isEn ? 'e.g., Tank 04 - Gasoline' : 'Contoh: Tangki 04 - Pertalite'}
                        value={newSampleName}
                        onChange={(e) => setNewSampleName(e.target.value)}
                        className="w-full text-xs px-3 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isEn ? 'Technical PIC Email' : 'Email PIC Teknis'}
                      </label>
                      <input
                        type="email"
                        required={isPhpApiEnabled}
                        placeholder={isEn ? 'pic@company.co.id' : 'pic@perusahaan.co.id'}
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        className="w-full text-xs px-3 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isEn ? 'WhatsApp / Phone Number' : 'No. Kontak WhatsApp / Telepon'}
                      </label>
                      <input
                        type="tel"
                        placeholder="0812-XXXX-XXXX"
                        value={newPhone}
                        onChange={(e) => setNewPhone(e.target.value)}
                        className="w-full text-xs px-3 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>

                  <div className="bg-amber-50/70 p-3 rounded-lg text-[11px] text-amber-950 border border-amber-200">
                    <strong>{isEn ? 'Sample Packaging Guidelines:' : 'Ketentuan Sampel:'}</strong>{' '}
                    {isEn
                      ? 'Samples must be packaged in tightly sealed containers compliant with oil and gas occupational safety standards. An official tracking registration code will be issued immediately.'
                      : 'Sampel harus dikemas dalam wadah bersegel rapi sesuai standar keselamatan kerja migas. Kode registrasi resmi akan diterbitkan untuk pelacakan online.'}
                  </div>

                  <div className="flex justify-end space-x-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowRequestForm(false)}
                      className="px-4 py-2 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-100"
                    >
                      {isEn ? 'Cancel' : 'Batal'}
                    </button>
                    <button
                      type="submit"
                      disabled={submittingSample || (!isPhpApiEnabled && !user)}
                      className="px-5 py-2 rounded-lg text-xs font-bold bg-[#FFE100] hover:bg-amber-400 disabled:opacity-50 text-neutral-950 shadow-xs cursor-pointer"
                    >
                      {submittingSample
                        ? isEn ? 'Saving...' : 'Menyimpan...'
                        : isEn ? 'Submit Application' : 'Kirim Pendaftaran Permohonan'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
