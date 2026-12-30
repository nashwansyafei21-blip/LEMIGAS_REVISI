import React from 'react';
import {
  Download,
  FileSpreadsheet,
  Plus,
  Save,
  Search,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import { TestParameter } from '../../types';
import { exportTariffsCsv, exportTariffsPdf } from '../../utils/exportReports';
import { DEFAULT_LAB_BY_CATEGORY, TariffDraft, formatCurrency } from './adminTypes';

export interface NewTariffFormState {
  id: string;
  category: TestParameter['category'];
  labId: string;
  name: string;
  method: string;
  unit: string;
  price: string;
  durationDays: string;
}

interface AdminTariffsPanelProps {
  lang: 'ID' | 'EN';
  isEn: boolean;
  isPhpApiEnabled: boolean;
  tariffSearch: string;
  setTariffSearch: (val: string) => void;
  filteredTariffs: TestParameter[];
  tariffDrafts: Record<string, TariffDraft>;
  setTariffDrafts: React.Dispatch<React.SetStateAction<Record<string, TariffDraft>>>;
  savingTariffId: string | null;
  confirmDeleteTariff: string | null;
  setConfirmDeleteTariff: (id: string | null) => void;
  showAddTariff: boolean;
  setShowAddTariff: React.Dispatch<React.SetStateAction<boolean>>;
  creatingTariff: boolean;
  newTariffForm: NewTariffFormState;
  setNewTariffForm: (form: NewTariffFormState) => void;
  onCreateTariff: (e: React.FormEvent) => void;
  onSaveTariff: (item: TestParameter) => void;
  onDeleteTariff: (parameterId: string) => void;
}

export const AdminTariffsPanel: React.FC<AdminTariffsPanelProps> = ({
  lang,
  isEn,
  isPhpApiEnabled,
  tariffSearch,
  setTariffSearch,
  filteredTariffs,
  tariffDrafts,
  setTariffDrafts,
  savingTariffId,
  confirmDeleteTariff,
  setConfirmDeleteTariff,
  showAddTariff,
  setShowAddTariff,
  creatingTariff,
  newTariffForm,
  setNewTariffForm,
  onCreateTariff,
  onSaveTariff,
  onDeleteTariff,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-slate-200 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={tariffSearch}
              onChange={(e) => setTariffSearch(e.target.value)}
              placeholder={
                isEn
                  ? 'Search parameter, method, or category...'
                  : 'Cari parameter uji, metode ASTM/SNI, atau kategori...'
              }
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => exportTariffsCsv(filteredTariffs)}
              className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={() => exportTariffsPdf(filteredTariffs, lang)}
              className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-rose-700" />
              <span>PDF</span>
            </button>
            {isPhpApiEnabled && (
              <button
                type="button"
                onClick={() => setShowAddTariff((prev) => !prev)}
                className="px-3.5 py-2 rounded-lg bg-[#FFE100] hover:bg-amber-400 text-neutral-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isEn ? 'Add Parameter' : 'Tambah Parameter'}</span>
              </button>
            )}
          </div>
        </div>

        {!isPhpApiEnabled && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            {isEn
              ? 'Read-only preview in Firebase mode. Adding, editing, and deleting BLU tariffs runs directly against MySQL when VITE_PHP_API_URL is enabled.'
              : 'Tampilan baca-saja pada mode Firebase. Tambah, ubah, dan hapus parameter tarif BLU aktif langsung ke MySQL pada mode PHP lokal.'}
          </div>
        )}
      </div>

      {showAddTariff && isPhpApiEnabled && (
        <form onSubmit={onCreateTariff} className="p-5 bg-slate-50 border-b border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-amber-700" />
              <span>
                {isEn ? 'Add New BLU Tariff Parameter' : 'Tambah Parameter Tarif BLU Baru'}
              </span>
            </h3>
            <button
              type="button"
              onClick={() => setShowAddTariff(false)}
              className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                ID Parameter *
              </label>
              <input
                type="text"
                required
                maxLength={16}
                value={newTariffForm.id}
                onChange={(e) => setNewTariffForm({ ...newTariffForm, id: e.target.value })}
                placeholder="bbm-09"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isEn ? 'Category' : 'Kategori'}
              </label>
              <select
                value={newTariffForm.category}
                onChange={(e) => {
                  const cat = e.target.value as TestParameter['category'];
                  setNewTariffForm({
                    ...newTariffForm,
                    category: cat,
                    labId: DEFAULT_LAB_BY_CATEGORY[cat],
                  });
                }}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="bbm">BBM</option>
                <option value="pelumas">Pelumas</option>
                <option value="gas">Gas</option>
                <option value="reservoir">Reservoir</option>
                <option value="korosi">Korosi</option>
                <option value="lingkungan">Lingkungan</option>
                <option value="kalibrasi">Kalibrasi</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isEn ? 'Unit' : 'Satuan'}
              </label>
              <input
                type="text"
                maxLength={40}
                value={newTariffForm.unit}
                onChange={(e) => setNewTariffForm({ ...newTariffForm, unit: e.target.value })}
                placeholder="Sampel"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isEn ? 'Method' : 'Metode Uji'} *
              </label>
              <input
                type="text"
                required
                maxLength={60}
                value={newTariffForm.method}
                onChange={(e) => setNewTariffForm({ ...newTariffForm, method: e.target.value })}
                placeholder="ASTM D..."
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isEn ? 'Parameter Name' : 'Nama Parameter Uji'} *
              </label>
              <input
                type="text"
                required
                maxLength={180}
                value={newTariffForm.name}
                onChange={(e) => setNewTariffForm({ ...newTariffForm, name: e.target.value })}
                placeholder={
                  isEn
                    ? 'e.g., Biodiesel Oxidation Stability'
                    : 'Contoh: Stabilitas Oksidasi Biodiesel (Rancimat)'
                }
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isEn ? 'Price (IDR)' : 'Tarif (Rp)'} *
              </label>
              <input
                type="number"
                required
                min={0}
                max={1000000000}
                value={newTariffForm.price}
                onChange={(e) => setNewTariffForm({ ...newTariffForm, price: e.target.value })}
                placeholder="850000"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isEn ? 'Duration (Days)' : 'Estimasi (Hari)'} *
              </label>
              <input
                type="number"
                required
                min={1}
                max={180}
                value={newTariffForm.durationDays}
                onChange={(e) =>
                  setNewTariffForm({ ...newTariffForm, durationDays: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={creatingTariff}
              className="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-60 text-[#FFE100] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>
                {creatingTariff
                  ? isEn
                    ? 'Saving...'
                    : 'Menyimpan...'
                  : isEn
                  ? 'Save Parameter'
                  : 'Simpan Parameter'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddTariff(false)}
              className="px-4 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
            >
              {isEn ? 'Cancel' : 'Batal'}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[720px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-600 uppercase tracking-wide">
              <th className="py-3 px-4">{isEn ? 'ID / Category' : 'ID / Kategori'}</th>
              <th className="py-3 px-4">{isEn ? 'Parameter & Method' : 'Parameter & Metode'}</th>
              <th className="py-3 px-4">{isEn ? 'Price (IDR)' : 'Tarif (Rp)'}</th>
              <th className="py-3 px-4">{isEn ? 'Duration (Days)' : 'Estimasi (Hari)'}</th>
              {isPhpApiEnabled && (
                <th className="py-3 px-4 text-right">{isEn ? 'Action' : 'Aksi'}</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
            {filteredTariffs.map((item) => {
              const draft = tariffDrafts[item.id] || {
                price: String(item.price),
                durationDays: String(item.durationDays),
              };
              const isDirty =
                Number(draft.price) !== item.price ||
                Number(draft.durationDays) !== item.durationDays;
              const isSaving = savingTariffId === item.id;

              return (
                <tr key={item.id} className="hover:bg-slate-50/60">
                  <td className="py-3 px-4 align-middle whitespace-nowrap">
                    <div className="font-mono text-xs font-bold text-slate-800">{item.id}</div>
                    <span className="inline-block mt-0.5 text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                      {item.category}
                    </span>
                  </td>
                  <td className="py-3 px-4 align-middle">
                    <div className="font-bold text-slate-900">{item.name}</div>
                    <div className="text-xs text-slate-500">
                      {item.method} • / {item.unit}
                    </div>
                  </td>
                  <td className="py-3 px-4 align-middle whitespace-nowrap">
                    {isPhpApiEnabled ? (
                      <input
                        type="number"
                        min={0}
                        max={1000000000}
                        step={1000}
                        value={draft.price}
                        onChange={(e) =>
                          setTariffDrafts((prev) => ({
                            ...prev,
                            [item.id]: { ...draft, price: e.target.value },
                          }))
                        }
                        className="w-36 px-2.5 py-1.5 text-xs font-bold border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    ) : (
                      <span className="font-bold text-slate-900">
                        {formatCurrency(item.price)}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 align-middle whitespace-nowrap">
                    {isPhpApiEnabled ? (
                      <input
                        type="number"
                        min={1}
                        max={180}
                        value={draft.durationDays}
                        onChange={(e) =>
                          setTariffDrafts((prev) => ({
                            ...prev,
                            [item.id]: { ...draft, durationDays: e.target.value },
                          }))
                        }
                        className="w-20 px-2.5 py-1.5 text-xs font-bold border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    ) : (
                      <span className="text-slate-700 font-semibold">
                        {item.durationDays} {isEn ? 'days' : 'hari'}
                      </span>
                    )}
                  </td>
                  {isPhpApiEnabled && (
                    <td className="py-3 px-4 align-middle text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5 justify-end">
                        <button
                          type="button"
                          disabled={!isDirty || isSaving}
                          onClick={() => onSaveTariff(item)}
                          className="px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:bg-slate-200 disabled:text-slate-500 text-[#FFE100] text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>
                            {isSaving
                              ? isEn
                                ? 'Saving...'
                                : 'Menyimpan...'
                              : isEn
                              ? 'Save'
                              : 'Simpan'}
                          </span>
                        </button>
                        {confirmDeleteTariff === item.id ? (
                          <>
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => onDeleteTariff(item.id)}
                              className="px-2 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                            >
                              {isEn ? 'Yes' : 'Ya'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteTariff(null)}
                              className="px-2 py-1.5 rounded-lg bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                            >
                              {isEn ? 'No' : 'Batal'}
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteTariff(item.id)}
                            aria-label={isEn ? 'Delete parameter' : 'Hapus parameter'}
                            className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
