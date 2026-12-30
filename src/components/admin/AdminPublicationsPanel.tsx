import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { PublicationItem } from '../../types';
import {
  createPhpPublicationAdmin,
  deletePhpPublicationAdmin,
  isPhpApiEnabled,
  updatePhpPublicationAdmin,
} from '../../utils/phpApiService';
import {
  exportPublicationsCsv,
  exportPublicationsPdf,
} from '../../utils/exportReports';
import { usePortalData } from '../../context/PortalDataContext';

interface AdminPublicationsPanelProps {
  lang: 'ID' | 'EN';
  activeAdminKey: string | null;
  publications: PublicationItem[];
  setPublications: React.Dispatch<React.SetStateAction<PublicationItem[]>>;
  loadingData: boolean;
  showNotice: (type: 'success' | 'error', text: string) => void;
}

const JOURNALS: PublicationItem['journal'][] = ['LPMGB', 'SCOG', 'Prosiding'];

const EMPTY_FORM = {
  id: '',
  title: '',
  journal: 'LPMGB' as PublicationItem['journal'],
  volume: '',
  year: String(new Date().getFullYear()),
  authorsText: '',
  doi: '',
  abstract: '',
};

export const AdminPublicationsPanel: React.FC<AdminPublicationsPanelProps> = ({
  lang,
  activeAdminKey,
  publications,
  setPublications,
  loadingData,
  showNotice,
}) => {
  const isEn = lang === 'EN';
  const { refreshPortalData } = usePortalData();
  const [search, setSearch] = useState('');
  const [journalFilter, setJournalFilter] = useState<'all' | PublicationItem['journal']>('all');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredPubs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return publications.filter((p) => {
      const matchJ = journalFilter === 'all' || p.journal === journalFilter;
      const matchQ =
        !q ||
        `${p.id} ${p.title} ${p.doi} ${p.volume} ${p.authors.join(' ')}`
          .toLowerCase()
          .includes(q);
      return matchJ && matchQ;
    });
  }, [publications, search, journalFilter]);

  const openCreateForm = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, year: String(new Date().getFullYear()) });
    setShowForm(true);
  };

  const openEditForm = (pub: PublicationItem) => {
    setEditingId(pub.id);
    setForm({
      id: pub.id,
      title: pub.title,
      journal: pub.journal,
      volume: pub.volume,
      year: String(pub.year),
      authorsText: pub.authors.join(', '),
      doi: pub.doi,
      abstract: pub.abstract,
    });
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPhpApiEnabled || !activeAdminKey) return;

    const numericYear = Math.floor(Number(form.year));
    const authors = form.authorsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (form.title.trim().length < 5) {
      showNotice(
        'error',
        isEn ? 'Paper title must be at least 5 characters.' : 'Judul publikasi minimal 5 karakter.'
      );
      return;
    }
    if (!form.volume.trim() || !form.doi.trim() || !form.abstract.trim()) {
      showNotice(
        'error',
        isEn
          ? 'Volume, DOI, and abstract are required.'
          : 'Volume, DOI, dan abstrak wajib diisi.'
      );
      return;
    }
    if (!Number.isFinite(numericYear) || numericYear < 1965 || numericYear > 2100) {
      showNotice(
        'error',
        isEn ? 'Publication year must be between 1965 and 2100.' : 'Tahun terbit tidak valid.'
      );
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const existing = publications.find((p) => p.id === editingId);
        const updated: PublicationItem = {
          id: editingId,
          title: form.title.trim(),
          journal: form.journal,
          volume: form.volume.trim(),
          year: numericYear,
          authors: authors.length > 0 ? authors : ['Tim Peneliti LEMIGAS'],
          doi: form.doi.trim(),
          abstract: form.abstract.trim(),
          downloadCount: existing?.downloadCount ?? 0,
        };
        await updatePhpPublicationAdmin(activeAdminKey, updated);
        setPublications((prev) => prev.map((p) => (p.id === editingId ? updated : p)));
        showNotice(
          'success',
          isEn ? 'Publication updated in MySQL.' : 'Publikasi ilmiah berhasil diperbarui di MySQL.'
        );
      } else {
        const created = await createPhpPublicationAdmin(activeAdminKey, {
          id: form.id.trim() || undefined,
          title: form.title.trim(),
          journal: form.journal,
          volume: form.volume.trim(),
          year: numericYear,
          authors: authors.length > 0 ? authors : ['Tim Peneliti LEMIGAS'],
          doi: form.doi.trim(),
          abstract: form.abstract.trim(),
        });
        setPublications((prev) => [created, ...prev]);
        showNotice(
          'success',
          isEn ? 'Publication added to MySQL.' : 'Publikasi ilmiah baru berhasil ditambahkan ke MySQL.'
        );
      }
      closeForm();
      void refreshPortalData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      showNotice(
        'error',
        isEn ? `Failed to save publication: ${msg}` : `Gagal menyimpan publikasi: ${msg}`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!isPhpApiEnabled || !activeAdminKey) return;
    setSaving(true);
    try {
      await deletePhpPublicationAdmin(activeAdminKey, id);
      setPublications((prev) => prev.filter((p) => p.id !== id));
      setConfirmDeleteId(null);
      showNotice(
        'success',
        isEn ? 'Publication deleted from MySQL.' : 'Publikasi ilmiah berhasil dihapus dari MySQL.'
      );
      void refreshPortalData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      showNotice(
        'error',
        isEn ? `Failed to delete publication: ${msg}` : `Gagal menghapus publikasi: ${msg}`
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-slate-200 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isEn
                  ? 'Search title, author, or DOI...'
                  : 'Cari judul naskah, penulis, atau DOI...'
              }
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => exportPublicationsCsv(filteredPubs)}
              className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={() => exportPublicationsPdf(filteredPubs, lang)}
              className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-rose-700" />
              <span>PDF</span>
            </button>
            {isPhpApiEnabled && (
              <button
                type="button"
                onClick={openCreateForm}
                className="px-3.5 py-2 rounded-lg bg-[#FFE100] hover:bg-amber-400 text-neutral-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isEn ? 'Add Paper' : 'Tambah Publikasi'}</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', ...JOURNALS] as const).map((j) => (
            <button
              key={j}
              type="button"
              onClick={() => setJournalFilter(j)}
              className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                journalFilter === j
                  ? 'bg-neutral-900 text-[#FFE100]'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {j === 'all' ? (isEn ? 'All' : 'Semua') : j}
            </button>
          ))}
        </div>

        {!isPhpApiEnabled && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            {isEn
              ? 'Read-only preview in Firebase mode. Creating, editing, and deleting publications runs directly against MySQL when VITE_PHP_API_URL is active.'
              : 'Mode baca-saja pada preview Firebase. Tambah, ubah, dan hapus publikasi ilmiah aktif langsung ke MySQL saat mode PHP lokal digunakan.'}
          </div>
        )}
      </div>

      {showForm && isPhpApiEnabled && (
        <form
          onSubmit={handleSubmit}
          className="p-5 bg-slate-50 border-b border-slate-200 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-amber-700" />
              <span>
                {editingId
                  ? isEn
                    ? `Edit Publication (${editingId})`
                    : `Ubah Publikasi (${editingId})`
                  : isEn
                  ? 'Add Scientific Publication'
                  : 'Tambah Publikasi Ilmiah Baru'}
              </span>
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {!editingId && (
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {isEn ? 'ID (Optional)' : 'ID Publikasi (Opsional)'}
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={form.id}
                  onChange={(e) => setForm({ ...form, id: e.target.value })}
                  placeholder="pub-05"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            )}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isEn ? 'Journal' : 'Jurnal'}
              </label>
              <select
                value={form.journal}
                onChange={(e) =>
                  setForm({ ...form, journal: e.target.value as PublicationItem['journal'] })
                }
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {JOURNALS.map((j) => (
                  <option key={j} value={j}>
                    {j}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isEn ? 'Volume / Issue' : 'Volume / Edisi'} *
              </label>
              <input
                type="text"
                required
                maxLength={40}
                value={form.volume}
                onChange={(e) => setForm({ ...form, volume: e.target.value })}
                placeholder="Vol. 59 No. 1 (2026)"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isEn ? 'Year' : 'Tahun'} *
              </label>
              <input
                type="number"
                required
                min={1965}
                max={2100}
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {isEn ? 'Paper Title' : 'Judul Naskah Ilmiah'} *
            </label>
            <input
              type="text"
              required
              maxLength={500}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isEn ? 'Authors (comma separated)' : 'Penulis (pisahkan dengan koma)'} *
              </label>
              <input
                type="text"
                required
                value={form.authorsText}
                onChange={(e) => setForm({ ...form, authorsText: e.target.value })}
                placeholder="Hendra Wardhana, Budi Santoso"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                DOI *
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={form.doi}
                onChange={(e) => setForm({ ...form, doi: e.target.value })}
                placeholder="10.29017/LPMGB.59.1.1501"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {isEn ? 'Abstract' : 'Abstrak'} *
            </label>
            <textarea
              rows={4}
              required
              maxLength={4000}
              value={form.abstract}
              onChange={(e) => setForm({ ...form, abstract: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-60 text-[#FFE100] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>
                {saving
                  ? isEn
                    ? 'Saving...'
                    : 'Menyimpan...'
                  : editingId
                  ? isEn
                    ? 'Update Paper'
                    : 'Simpan Perubahan'
                  : isEn
                  ? 'Save Publication'
                  : 'Simpan Publikasi'}
              </span>
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="px-4 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
            >
              {isEn ? 'Cancel' : 'Batal'}
            </button>
          </div>
        </form>
      )}

      {filteredPubs.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500">
          {loadingData
            ? isEn
              ? 'Loading publications...'
              : 'Memuat daftar publikasi...'
            : isEn
            ? 'No publications match your filter.'
            : 'Belum ada publikasi yang cocok dengan pencarian.'}
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {filteredPubs.map((pub) => {
            const isConfirming = confirmDeleteId === pub.id;
            return (
              <div
                key={pub.id}
                className="p-4 sm:p-5 hover:bg-slate-50/70 flex flex-wrap items-start justify-between gap-4"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-slate-500">
                      {pub.id}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                        pub.journal === 'LPMGB'
                          ? 'bg-[#FFE100] text-neutral-950'
                          : 'bg-neutral-900 text-[#FFE100]'
                      }`}
                    >
                      {pub.journal}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {pub.volume} • {pub.year}
                    </span>
                    <span className="font-mono text-[11px] text-amber-800">
                      DOI: {pub.doi}
                    </span>
                  </div>
                  <h4 className="text-sm font-extrabold text-slate-900 leading-snug">
                    {pub.title}
                  </h4>
                  <p className="text-xs text-slate-600 line-clamp-2">{pub.abstract}</p>
                  <p className="text-[11px] text-slate-400">
                    {isEn ? 'Authors' : 'Penulis'}: {pub.authors.join(', ')} •{' '}
                    {pub.downloadCount} {isEn ? 'downloads' : 'unduhan'}
                  </p>
                </div>

                {isPhpApiEnabled && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditForm(pub)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Edit' : 'Ubah'}</span>
                    </button>
                    {isConfirming ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleDelete(pub.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                        >
                          {isEn ? 'Confirm' : 'Ya, Hapus'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                        >
                          {isEn ? 'Cancel' : 'Batal'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(pub.id)}
                        aria-label={isEn ? 'Delete publication' : 'Hapus publikasi'}
                        className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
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
