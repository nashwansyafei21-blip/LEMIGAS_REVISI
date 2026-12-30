import React from 'react';
import { Download, FileSpreadsheet, Save, Search, Trash2 } from 'lucide-react';
import { SampleTracking } from '../../types';
import { exportSamplesCsv, exportSamplesPdf } from '../../utils/exportReports';
import {
  DEFAULT_PROGRESS_BY_STATUS,
  SAMPLE_STATUS_OPTIONS,
  SampleDraft,
  SampleStatus,
  sampleStatusBadge,
} from './adminTypes';

interface AdminSamplesPanelProps {
  lang: 'ID' | 'EN';
  isEn: boolean;
  loadingData: boolean;
  sampleSearch: string;
  setSampleSearch: (value: string) => void;
  filteredSamples: SampleTracking[];
  editingSampleCode: string | null;
  sampleDraft: SampleDraft | null;
  setSampleDraft: (draft: SampleDraft) => void;
  savingSampleCode: string | null;
  confirmDeleteSample: string | null;
  setConfirmDeleteSample: (code: string | null) => void;
  onStartEdit: (sample: SampleTracking) => void;
  onCancelEdit: () => void;
  onSaveSample: (sampleCode: string) => void;
  onDeleteSample: (sampleCode: string) => void;
}

export const AdminSamplesPanel: React.FC<AdminSamplesPanelProps> = ({
  lang,
  isEn,
  loadingData,
  sampleSearch,
  setSampleSearch,
  filteredSamples,
  editingSampleCode,
  sampleDraft,
  setSampleDraft,
  savingSampleCode,
  confirmDeleteSample,
  setConfirmDeleteSample,
  onStartEdit,
  onCancelEdit,
  onSaveSample,
  onDeleteSample,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={sampleSearch}
            onChange={(e) => setSampleSearch(e.target.value)}
            placeholder={
              isEn
                ? 'Search sample code, company, type, or status...'
                : 'Cari kode sampel, perusahaan, jenis, atau status...'
            }
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportSamplesCsv(filteredSamples)}
            className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => exportSamplesPdf(filteredSamples, lang)}
            className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-700" />
            <span>PDF</span>
          </button>
          <span className="text-xs text-slate-500 font-medium pl-1">
            {isEn ? `${filteredSamples.length} records` : `${filteredSamples.length} data`}
          </span>
        </div>
      </div>

      {filteredSamples.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500">
          {loadingData
            ? isEn
              ? 'Loading sample records...'
              : 'Memuat data sampel...'
            : isEn
            ? 'No sample records found.'
            : 'Belum ada data permohonan sampel yang cocok.'}
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {filteredSamples.map((sample) => {
            const isEditing = editingSampleCode === sample.sampleCode && sampleDraft;
            const isSaving = savingSampleCode === sample.sampleCode;
            const isConfirmingDelete = confirmDeleteSample === sample.sampleCode;

            return (
              <div key={sample.sampleCode} className="p-4 sm:p-5 hover:bg-slate-50/70">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-black text-slate-900 font-mono">
                        {sample.sampleCode}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded border ${sampleStatusBadge(
                          sample.status
                        )}`}
                      >
                        {sample.status}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                        {isEn ? `Step ${sample.currentStep}/5` : `Tahap ${sample.currentStep}/5`} •{' '}
                        {sample.progressPercent}%
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-slate-800">
                      {sample.customerName || '-'} — {sample.sampleType || '-'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {isEn ? 'Submitted' : 'Masuk'}: {sample.submissionDate || '-'} •{' '}
                      {isEn ? 'Est. Done' : 'Estimasi'}: {sample.estimatedCompletionDate || '-'}
                      {sample.shuNumber ? ` • SHU: ${sample.shuNumber}` : ''}
                    </p>
                    {sample.notes && !isEditing && (
                      <p className="text-xs text-slate-600 bg-amber-50/70 border border-amber-100 rounded-lg px-2.5 py-1.5 mt-1">
                        {sample.notes}
                      </p>
                    )}
                  </div>

                  {!isEditing && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onStartEdit(sample)}
                        className="px-3 py-1.5 rounded-lg bg-[#FFE100] hover:bg-amber-400 text-neutral-950 text-xs font-bold transition-colors cursor-pointer"
                      >
                        {isEn ? 'Edit Status' : 'Ubah Status'}
                      </button>
                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => onDeleteSample(sample.sampleCode)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                          >
                            {isEn ? 'Confirm' : 'Ya, Hapus'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSample(null)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold cursor-pointer"
                          >
                            {isEn ? 'Cancel' : 'Batal'}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSample(sample.sampleCode)}
                          aria-label={isEn ? 'Delete sample' : 'Hapus sampel'}
                          className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {isEditing && sampleDraft && (
                  <div className="mt-4 pt-4 border-t border-slate-200 space-y-3 bg-slate-50 rounded-xl p-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          {isEn ? 'Workflow Status' : 'Status Pengujian'}
                        </label>
                        <select
                          value={sampleDraft.status}
                          onChange={(e) => {
                            const next = e.target.value as SampleStatus;
                            const preset = DEFAULT_PROGRESS_BY_STATUS[next];
                            setSampleDraft({
                              ...sampleDraft,
                              status: next,
                              currentStep: preset.step,
                              progressPercent: preset.progress,
                            });
                          }}
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                        >
                          {SAMPLE_STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          {isEn ? 'Step (1 - 5)' : 'Tahap (1 - 5)'}
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={5}
                          value={sampleDraft.currentStep}
                          onChange={(e) =>
                            setSampleDraft({
                              ...sampleDraft,
                              currentStep: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          {isEn ? 'Progress (%)' : 'Progres (%)'}
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={sampleDraft.progressPercent}
                          onChange={(e) =>
                            setSampleDraft({
                              ...sampleDraft,
                              progressPercent: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          {isEn ? 'SHU Number (Optional)' : 'Nomor SHU (Opsional)'}
                        </label>
                        <input
                          type="text"
                          maxLength={60}
                          value={sampleDraft.shuNumber}
                          onChange={(e) =>
                            setSampleDraft({
                              ...sampleDraft,
                              shuNumber: e.target.value,
                            })
                          }
                          placeholder="SHU/LMG/2026/..."
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        {isEn ? 'Admin Notes' : 'Catatan Admin / Laboratorium'}
                      </label>
                      <textarea
                        rows={2}
                        maxLength={500}
                        value={sampleDraft.notes}
                        onChange={(e) =>
                          setSampleDraft({
                            ...sampleDraft,
                            notes: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => onSaveSample(sample.sampleCode)}
                        className="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-60 text-[#FFE100] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>
                          {isSaving
                            ? isEn
                              ? 'Saving...'
                              : 'Menyimpan...'
                            : isEn
                            ? 'Save Changes'
                            : 'Simpan Perubahan'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={onCancelEdit}
                        className="px-4 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                      >
                        {isEn ? 'Cancel' : 'Batal'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
