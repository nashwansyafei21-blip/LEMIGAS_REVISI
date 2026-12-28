import React, { useEffect, useState } from 'react';
import { 
  Calculator, 
  Check, 
  Clock, 
  Download, 
  FileCheck, 
  FileSpreadsheet, 
  HelpCircle, 
  Info, 
  Minus, 
  Plus, 
  Printer, 
  RotateCcw, 
  Save,
  Search, 
  ShieldAlert, 
  Sliders, 
  Sparkles, 
  Trash2 
} from 'lucide-react';
import { TARIFF_PARAMETERS } from '../data/lemigasData';
import { TARIFF_PARAMETERS_EN } from '../data/lemigasDataEn';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { TestParameter } from '../types';
import { downloadQuotationPdf } from '../utils/pdfGenerator';
import {
  SavedQuotation,
  deleteQuotation,
  fetchUserQuotations,
  saveQuotation,
} from '../utils/firestoreService';
import {
  fetchPhpTariffs,
  isPhpApiEnabled,
  savePhpQuotation,
} from '../utils/phpApiService';

interface TarifCalculatorSectionProps {
  onOpenSampleTracker?: () => void;
  onOpenShuModal?: () => void;
}

export const TarifCalculatorSection: React.FC<TarifCalculatorSectionProps> = ({
  onOpenSampleTracker
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'EN';
  const [phpTariffs, setPhpTariffs] = useState<TestParameter[]>([]);
  const tariffsSource =
    isPhpApiEnabled && phpTariffs.length > 0
      ? phpTariffs
      : isEn
        ? TARIFF_PARAMETERS_EN
        : TARIFF_PARAMETERS;

  const { user, authReady, isAdmin, signInWithGoogle } = useAuth();

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchParam, setSearchParam] = useState('');
  const [selectedParams, setSelectedParams] = useState<string[]>(['bbm-01', 'bbm-04', 'bbm-05']);
  const [sampleQuantity, setSampleQuantity] = useState<number>(1);
  const [showQuotationModal, setShowQuotationModal] = useState(false);
  const [savedQuotations, setSavedQuotations] = useState<SavedQuotation[]>([]);
  const [savingQuote, setSavingQuote] = useState(false);
  const [quoteNotice, setQuoteNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isPhpApiEnabled) return;
    let active = true;
    fetchPhpTariffs()
      .then((rows) => {
        if (active && rows.length > 0) {
          setPhpTariffs(rows);
        }
      })
      .catch((err) => {
        console.warn('Gagal memuat tarif dari PHP+MySQL:', err);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (isPhpApiEnabled || !authReady || !user) {
      setSavedQuotations([]);
      return;
    }
    let active = true;
    fetchUserQuotations(user.uid, isAdmin)
      .then((list) => {
        if (active) setSavedQuotations(list);
      })
      .catch((err) => {
        console.error('Failed to load quotations:', err);
      });
    return () => {
      active = false;
    };
  }, [authReady, user, isAdmin]);

  const handleSaveQuotation = async () => {
    if (selectedObjects.length === 0) return;

    if (isPhpApiEnabled) {
      setSavingQuote(true);
      setQuoteNotice(null);
      try {
        const saved = await savePhpQuotation({
          parameterIds: selectedParams,
          sampleQuantity,
        });
        setSavedQuotations((prev) => [
          {
            quotationId: saved.id,
            ownerId: 'mysql',
            referenceCode: saved.quotationNumber,
            parameterIds: selectedParams,
            sampleQuantity,
            subtotalPerSample: baseSubtotal,
            totalAmount: saved.totalAmount,
            estimatedDays: saved.estimatedDays,
          },
          ...prev,
        ]);
        setQuoteNotice(
          isEn
            ? `Saved to MySQL: ${saved.quotationNumber}`
            : `Tersimpan di MySQL: ${saved.quotationNumber}`
        );
        setTimeout(() => setQuoteNotice(null), 3500);
      } catch (err) {
        console.error('Failed to save quotation to MySQL:', err);
        setQuoteNotice(
          isEn ? 'Failed to save to MySQL.' : 'Gagal menyimpan ke MySQL.'
        );
      } finally {
        setSavingQuote(false);
      }
      return;
    }

    if (!user) {
      await signInWithGoogle();
      return;
    }
    setSavingQuote(true);
    setQuoteNotice(null);
    try {
      const saved = await saveQuotation({
        parameterIds: selectedParams,
        sampleQuantity,
        subtotalPerSample: baseSubtotal,
        totalAmount,
        estimatedDays: maxDays,
      });
      setSavedQuotations((prev) => [saved, ...prev]);
      setQuoteNotice(
        isEn
          ? `Saved as ${saved.referenceCode}`
          : `Tersimpan: ${saved.referenceCode}`
      );
      setTimeout(() => setQuoteNotice(null), 3000);
    } catch (err) {
      console.error('Failed to save quotation:', err);
    } finally {
      setSavingQuote(false);
    }
  };

  const handleDeleteQuotation = async (quotationId: string) => {
    if (isPhpApiEnabled) {
      setSavedQuotations((prev) => prev.filter((q) => q.quotationId !== quotationId));
      return;
    }
    try {
      await deleteQuotation(quotationId);
      setSavedQuotations((prev) => prev.filter((q) => q.quotationId !== quotationId));
    } catch (err) {
      console.error('Failed to delete quotation:', err);
    }
  };

  const formatRupiah = (number: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(number);
  };

  const filteredTariffs = tariffsSource.filter((item) => {
    const matchesCat = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchParam.toLowerCase()) ||
      item.method.toLowerCase().includes(searchParam.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const toggleSelect = (id: string) => {
    if (selectedParams.includes(id)) {
      setSelectedParams(selectedParams.filter(item => item !== id));
    } else {
      setSelectedParams([...selectedParams, id]);
    }
  };

  const selectAllFiltered = () => {
    const idsToAdd = filteredTariffs.map(t => t.id);
    const combined = Array.from(new Set([...selectedParams, ...idsToAdd]));
    setSelectedParams(combined);
  };

  const clearSelection = () => {
    setSelectedParams([]);
  };

  // Calculations
  const selectedObjects = tariffsSource.filter(t => selectedParams.includes(t.id));
  const baseSubtotal = selectedObjects.reduce((acc, curr) => acc + curr.price, 0);
  const totalAmount = baseSubtotal * sampleQuantity;
  const maxDays = selectedObjects.length > 0 ? Math.max(...selectedObjects.map(o => o.durationDays)) : 0;

  return (
    <section id="tarif-section" className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-amber-900 bg-amber-50 px-3.5 py-1 rounded-full mb-3 border border-amber-200">
            <Calculator className="w-3.5 h-3.5 text-amber-600" />
            <span>{isEn ? 'BLU LEMIGAS Tariff Transparency' : 'Transparansi Tarif BLU LEMIGAS'}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-neutral-900 tracking-tight">
            {isEn ? 'Laboratory Testing Cost Simulator' : 'Kalkulator Simulasi Biaya Pengujian'}
          </h2>
          <p className="text-slate-600 text-xs sm:text-sm mt-2">
            {isEn
              ? 'Governed officially by Indonesian Minister of Finance Regulation No. 171/PMK.05/2018 on Public Service Agency Tariffs for LEMIGAS, Ministry of ESDM.'
              : 'Berpedoman resmi pada Peraturan Menteri Keuangan RI No. 171/PMK.05/2018 tentang Tarif Layanan Badan Layanan Umum LEMIGAS Kementerian ESDM.'}
          </p>
        </div>

        {/* Main Grid: Selector on left, Sticky Cart Summary on right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Parameter Selection (8 cols) */}
          <div className="lg:col-span-8 space-y-4">
            {/* Filter & Search Toolbar */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                {/* Search input */}
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder={
                      isEn
                        ? 'Search test parameter (e.g., RON, sulfur, oil)...'
                        : 'Cari parameter uji (misal: RON, sulfur, pelumas)...'
                    }
                    value={searchParam}
                    onChange={(e) => setSearchParam(e.target.value)}
                    className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {/* Bulk selection buttons */}
                <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
                  <button
                    onClick={selectAllFiltered}
                    className="text-xs px-3 py-1.5 rounded-lg bg-[#FFE100] hover:bg-amber-400 text-neutral-950 font-bold transition-colors"
                  >
                    {isEn ? `Select All (${filteredTariffs.length})` : `Pilih Semua (${filteredTariffs.length})`}
                  </button>
                  <button
                    onClick={clearSelection}
                    className="text-xs px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold transition-colors flex items-center space-x-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>

              {/* Category Pills */}
              <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-200/80 text-xs">
                {(isEn
                  ? [
                      { id: 'all', label: 'All Commodities' },
                      { id: 'bbm', label: 'Fuel & Biofuel' },
                      { id: 'pelumas', label: 'Lubricants' },
                      { id: 'gas', label: 'Natural Gas & LPG' },
                      { id: 'reservoir', label: 'Reservoir & Core' },
                      { id: 'korosi', label: 'Corrosion & Pipe' },
                      { id: 'kalibrasi', label: 'Calibration' }
                    ]
                  : [
                      { id: 'all', label: 'Semua Komoditas' },
                      { id: 'bbm', label: 'BBM & Biofuel' },
                      { id: 'pelumas', label: 'Minyak Pelumas' },
                      { id: 'gas', label: 'Gas Bumi & LPG' },
                      { id: 'reservoir', label: 'Batuan & Core' },
                      { id: 'korosi', label: 'Korosi & Pipa' },
                      { id: 'kalibrasi', label: 'Kalibrasi Alat' }
                    ]
                ).map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                      selectedCategory === cat.id
                        ? 'bg-[#FFE100] text-neutral-950 font-bold'
                        : 'bg-white hover:bg-amber-50 text-slate-600 border border-slate-200'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Parameters List Table / Cards */}
            <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
              {filteredTariffs.length === 0 ? (
                <div className="p-8 text-center text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
                  {isEn
                    ? 'No test parameters matched your search. Try another keyword.'
                    : 'Parameter uji tidak ditemukan. Coba gunakan kata kunci lain.'}
                </div>
              ) : (
                filteredTariffs.map((tariff) => {
                  const isChecked = selectedParams.includes(tariff.id);
                  return (
                    <div
                      key={tariff.id}
                      onClick={() => toggleSelect(tariff.id)}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isChecked
                          ? 'bg-amber-50/70 border-amber-500 ring-1 ring-amber-400/40'
                          : 'bg-white hover:bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        {/* Checkbox */}
                        <div className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors flex-shrink-0 ${
                          isChecked
                            ? 'bg-neutral-900 border-neutral-900 text-[#FFE100]'
                            : 'border-slate-300 bg-white'
                        }`}>
                          {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>

                        {/* Name & Method */}
                        <div className="truncate">
                          <h4 className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                            {tariff.name}
                          </h4>
                          <div className="flex items-center space-x-2 text-[11px] text-slate-500 mt-0.5">
                            <span className="font-mono bg-slate-100 px-1.5 py-0.2 rounded border border-slate-200">
                              {tariff.method}
                            </span>
                            <span>•</span>
                            <span className="flex items-center space-x-1">
                              <Clock className="w-3 h-3 text-slate-400" />
                              <span>
                                {tariff.durationDays} {isEn ? 'working days' : 'hari kerja'}
                              </span>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Price Tag */}
                      <div className="text-right flex-shrink-0">
                        <span className="font-extrabold text-amber-800 text-xs sm:text-sm font-mono block">
                          {formatRupiah(tariff.price)}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {isEn ? `per ${tariff.unit}` : `per ${tariff.unit}`}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Sticky Estimation Cart (4 cols) */}
          <div className="lg:col-span-4 sticky top-28 space-y-4">
            <div className="bg-neutral-900 text-white rounded-2xl shadow-xl p-6 border-2 border-[#FFE100]/40">
              <div className="flex items-center justify-between pb-4 border-b border-neutral-800">
                <span className="text-xs uppercase font-extrabold tracking-wider text-[#FFE100]">
                  {isEn ? 'Cost Estimate Summary' : 'Ringkasan Estimasi Biaya'}
                </span>
                <span className="bg-neutral-800 px-2.5 py-0.5 rounded text-[11px] font-mono text-[#FFE100] font-bold border border-neutral-700">
                  {selectedObjects.length} {isEn ? 'Selected' : 'Parameter Dipilih'}
                </span>
              </div>

              {/* Quantity Counter */}
              <div className="py-4 border-b border-neutral-800 flex items-center justify-between">
                <span className="text-xs text-neutral-300 font-medium">
                  {isEn ? 'Number of Samples:' : 'Jumlah Sampel Uji:'}
                </span>
                <div className="flex items-center space-x-2 bg-neutral-800 rounded-lg p-1 border border-neutral-700">
                  <button
                    onClick={() => setSampleQuantity(Math.max(1, sampleQuantity - 1))}
                    className="w-6 h-6 rounded bg-neutral-700 hover:bg-neutral-600 flex items-center justify-center text-xs font-bold transition-colors"
                  >
                    -
                  </button>
                  <span className="font-mono font-bold text-xs px-2 text-[#FFE100]">
                    {sampleQuantity}
                  </span>
                  <button
                    onClick={() => setSampleQuantity(sampleQuantity + 1)}
                    className="w-6 h-6 rounded bg-neutral-700 hover:bg-neutral-600 flex items-center justify-center text-xs font-bold transition-colors"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Items List Preview */}
              <div className="py-4 border-b border-neutral-800 space-y-2 max-h-44 overflow-y-auto text-xs">
                {selectedObjects.length === 0 ? (
                  <p className="text-neutral-400 text-center py-4 italic">
                    {isEn ? 'No test parameters selected yet.' : 'Belum ada parameter uji yang dipilih.'}
                  </p>
                ) : (
                  selectedObjects.map((item) => (
                    <div key={item.id} className="flex items-center justify-between text-neutral-300 gap-2">
                      <span className="truncate text-[11px]">{item.name}</span>
                      <span className="font-mono text-white text-[11px] font-semibold flex-shrink-0">
                        {formatRupiah(item.price)}
                      </span>
                    </div>
                  ))
                )}
              </div>

              {/* Lead Time & Total Price */}
              <div className="py-4 space-y-3">
                <div className="flex items-center justify-between text-xs text-neutral-300">
                  <span className="flex items-center space-x-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#FFE100]" />
                    <span>{isEn ? 'Estimated Turnaround:' : 'Estimasi Pengerjaan:'}</span>
                  </span>
                  <span className="font-bold text-white">
                    {maxDays > 0 ? `${maxDays} ${isEn ? 'Working Days' : 'Hari Kerja'}` : '-'}
                  </span>
                </div>

                <div className="pt-2 border-t border-neutral-800">
                  <span className="text-[11px] text-neutral-400 block">
                    {isEn ? 'Total Official Tariff Estimate:' : 'Total Estimasi Tarif Resmi:'}
                  </span>
                  <div className="text-2xl font-extrabold text-[#FFE100] font-mono tracking-tight mt-0.5">
                    {formatRupiah(totalAmount)}
                  </div>
                  <span className="text-[10px] text-neutral-400 block mt-0.5">
                    {isEn
                      ? '*Includes VAT & Ministry of Finance PNBP (SIMPONI)'
                      : '*Termasuk PPN & PNBP Kementerian Keuangan (SIMPONI)'}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-2 pt-2">
                <button
                  onClick={() =>
                    downloadQuotationPdf(selectedObjects, sampleQuantity, baseSubtotal, totalAmount, maxDays, lang)
                  }
                  disabled={selectedObjects.length === 0}
                  className="w-full py-3 bg-[#FFE100] hover:bg-amber-400 disabled:opacity-50 disabled:pointer-events-none text-neutral-950 font-bold text-xs rounded-xl transition-all shadow-md flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>{isEn ? 'Download Quotation Letter (PDF)' : 'Unduh Surat Penawaran (PDF)'}</span>
                </button>

                <button
                  onClick={() => setShowQuotationModal(true)}
                  disabled={selectedObjects.length === 0}
                  className="w-full py-2.5 bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 disabled:pointer-events-none text-[#FFE100] font-bold text-xs rounded-xl border border-neutral-700 transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>{isEn ? 'Preview / Print Quotation' : 'Pratinjau / Cetak Penawaran'}</span>
                </button>

                <button
                  onClick={() => void handleSaveQuotation()}
                  disabled={selectedObjects.length === 0 || savingQuote}
                  className="w-full py-2.5 bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 disabled:pointer-events-none text-white font-bold text-xs rounded-xl border border-neutral-700 transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4 text-[#FFE100]" />
                  <span>
                    {savingQuote
                      ? isEn ? 'Saving...' : 'Menyimpan...'
                      : isPhpApiEnabled
                        ? isEn ? 'Save Estimate to MySQL' : 'Simpan Estimasi ke MySQL'
                        : user
                          ? isEn ? 'Save Estimate to Account' : 'Simpan Estimasi'
                          : isEn ? 'Sign In to Save Estimate' : 'Masuk untuk Simpan Estimasi'}
                  </span>
                </button>

                {quoteNotice && (
                  <p className="text-[11px] text-[#FFE100] text-center font-semibold">
                    {quoteNotice}
                  </p>
                )}

                {onOpenSampleTracker && (
                  <button
                    onClick={onOpenSampleTracker}
                    className="w-full py-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white font-semibold text-xs rounded-xl border border-neutral-700 transition-colors"
                  >
                    {isEn ? 'Open PILT Online Tracker' : 'Buka PILT Online Tracker'}
                  </button>
                )}
              </div>
            </div>

            {savedQuotations.length > 0 && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <h4 className="text-xs font-extrabold text-neutral-900 uppercase tracking-wide">
                  {isEn ? 'Saved Estimates' : 'Estimasi Tersimpan'} ({savedQuotations.length})
                </h4>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {savedQuotations.map((q) => (
                    <div
                      key={q.quotationId}
                      className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2 text-[11px]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedParams(q.parameterIds);
                          setSampleQuantity(q.sampleQuantity);
                        }}
                        className="text-left min-w-0 flex-1 hover:text-amber-800 cursor-pointer"
                      >
                        <div className="font-mono font-bold text-slate-900 truncate">
                          {q.referenceCode}
                        </div>
                        <div className="text-slate-500">
                          {formatRupiah(q.totalAmount)} • {q.sampleQuantity} {isEn ? 'sample(s)' : 'sampel'}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteQuotation(q.quotationId)}
                        aria-label={isEn ? 'Delete saved estimate' : 'Hapus estimasi'}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Note box */}
            <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200 text-[11px] text-slate-700 space-y-1">
              <div className="font-bold text-amber-900 flex items-center space-x-1">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-700" />
                <span>{isEn ? 'PNBP Payment Procedure:' : 'Tata Cara Pembayaran PNBP:'}</span>
              </div>
              <p>
                {isEn
                  ? 'Payments use Official Non-Tax State Revenue billing codes (SIMPONI) via designated banks. Free from brokers and unauthorized fees.'
                  : 'Pembayaran menggunakan Surat Setoran Bukan Pajak (SIMPONI) melalui kode billing Bank Persepsi. Bebas biaya calo dan pungutan liar.'}
              </p>
            </div>
          </div>
        </div>

        {/* Modal: Simulasi Surat Penawaran Resmi */}
        {showQuotationModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto animate-in fade-in duration-200">
              {/* Header Surat */}
              <div className="border-b-2 border-slate-900 pb-4 mb-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold tracking-widest text-slate-500 uppercase">
                    {isEn
                      ? 'MINISTRY OF ENERGY AND MINERAL RESOURCES OF THE REPUBLIC OF INDONESIA'
                      : 'KEMENTERIAN ENERGI DAN SUMBER DAYA MINERAL REPUBLIK INDONESIA'}
                  </span>
                  <h3 className="text-base sm:text-lg font-extrabold text-neutral-900">
                    {isEn
                      ? 'OIL AND GAS TESTING CENTER "LEMIGAS"'
                      : 'BALAI BESAR PENGUJIAN MINYAK DAN GAS BUMI "LEMIGAS"'}
                  </h3>
                  <p className="text-[10px] text-slate-600">
                    Jl. Ciledug Raya Kav. 109, Cipulir, Jakarta Selatan 12230 | Tel: (021) 7394422 | Email: info.lemigas@esdm.go.id
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <span className="text-xs font-mono font-bold bg-amber-100 text-neutral-900 px-2 py-1 rounded border border-amber-300">
                    BLU-SIM/2026/088
                  </span>
                </div>
              </div>

              {/* Title Surat */}
              <div className="text-center my-4">
                <h4 className="font-bold text-sm text-slate-900 uppercase underline underline-offset-4">
                  {isEn
                    ? 'LABORATORY TESTING COST ESTIMATE BREAKDOWN'
                    : 'RINCIAN ESTIMASI BIAYA PENGUJIAN LABORATORIUM'}
                </h4>
                <p className="text-[11px] text-slate-500 mt-1">
                  {isEn
                    ? 'Based on PMK No. 171/PMK.05/2018 on BLU LEMIGAS Service Tariffs'
                    : 'Berdasarkan PMK No. 171/PMK.05/2018 tentang Tarif Layanan BLU LEMIGAS'}
                </p>
              </div>

              {/* Table of parameters */}
              <div className="overflow-x-auto my-4 border border-slate-200 rounded-lg">
                <table className="w-full text-left text-xs text-slate-800">
                  <thead className="bg-neutral-900 text-[#FFE100] text-[11px] font-bold uppercase">
                    <tr>
                      <th className="p-2.5">{isEn ? 'No' : 'No'}</th>
                      <th className="p-2.5">{isEn ? 'Test Parameter' : 'Parameter Pengujian'}</th>
                      <th className="p-2.5">{isEn ? 'Method' : 'Metode Uji'}</th>
                      <th className="p-2.5 text-right">{isEn ? 'Unit Tariff' : 'Tarif Satuan'}</th>
                      <th className="p-2.5 text-right">{isEn ? 'Duration' : 'Waktu'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedObjects.map((item, idx) => (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="p-2.5 text-slate-500">{idx + 1}</td>
                        <td className="p-2.5 font-semibold text-slate-900">{item.name}</td>
                        <td className="p-2.5 font-mono text-slate-600">{item.method}</td>
                        <td className="p-2.5 text-right font-mono font-bold">{formatRupiah(item.price)}</td>
                        <td className="p-2.5 text-right">
                          {item.durationDays} {isEn ? 'Days' : 'Hari'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-50 font-bold border-t border-slate-200">
                    <tr>
                      <td colSpan={3} className="p-2.5 text-slate-700">
                        {isEn ? 'Subtotal Per Sample' : 'Subtotal Per Sampel'}
                      </td>
                      <td className="p-2.5 text-right font-mono text-neutral-900">{formatRupiah(baseSubtotal)}</td>
                      <td></td>
                    </tr>
                    <tr>
                      <td colSpan={3} className="p-2.5 text-slate-700">
                        {isEn
                          ? `Total Estimate (${sampleQuantity} Sample${sampleQuantity > 1 ? 's' : ''})`
                          : `Total Estimasi (${sampleQuantity} Sampel)`}
                      </td>
                      <td className="p-2.5 text-right font-mono text-amber-800 text-sm">
                        {formatRupiah(totalAmount)}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Signature simulation */}
              <div className="grid grid-cols-2 gap-4 pt-4 text-xs text-slate-700 border-t border-slate-200">
                <div>
                  <p className="font-semibold text-slate-600">
                    {isEn ? 'Administrative Notes:' : 'Catatan Administratif:'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {isEn
                      ? 'This official estimate may be used as reference for Purchase Order (PO) or Work Order (SPK) submissions.'
                      : 'Estimasi ini dapat digunakan sebagai dasar pengajuan Purchase Order (PO) atau Surat Perintah Kerja (SPK).'}
                  </p>
                </div>
                <div className="text-right space-y-1">
                  <p className="text-[11px] text-slate-500">
                    Jakarta, {new Date().toLocaleDateString(isEn ? 'en-US' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </p>
                  <p className="font-bold text-slate-900">
                    {isEn
                      ? 'Integrated Service Information Center (PILT)'
                      : 'Pusat Informasi Layanan Terpadu (PILT)'}
                  </p>
                  <div className="h-10"></div>
                  <p className="font-semibold text-amber-800 text-xs">[E-Verified BLU LEMIGAS]</p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap justify-end gap-2 pt-6 border-t border-slate-200">
                <button
                  onClick={() => setShowQuotationModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  {isEn ? 'Close' : 'Tutup'}
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-neutral-900 hover:bg-neutral-800 text-white flex items-center space-x-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>{isEn ? 'Print' : 'Cetak'}</span>
                </button>
                <button
                  onClick={() =>
                    downloadQuotationPdf(selectedObjects, sampleQuantity, baseSubtotal, totalAmount, maxDays, lang)
                  }
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-[#FFE100] hover:bg-amber-400 text-neutral-950 flex items-center space-x-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>{isEn ? 'Download PDF' : 'Unduh PDF'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
