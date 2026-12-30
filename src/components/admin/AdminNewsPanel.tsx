import React, { useMemo, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Newspaper,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { NewsItem } from '../../types';
import {
  createPhpNewsAdmin,
  deletePhpNewsAdmin,
  isPhpApiEnabled,
  updatePhpNewsAdmin,
  uploadPhpNewsImage,
} from '../../utils/phpApiService';
import { exportNewsCsv, exportNewsPdf } from '../../utils/exportReports';
import { usePortalData } from '../../context/PortalDataContext';

interface AdminNewsPanelProps {
  lang: 'ID' | 'EN';
  activeAdminKey: string | null;
  newsItems: NewsItem[];
  setNewsItems: React.Dispatch<React.SetStateAction<NewsItem[]>>;
  loadingData: boolean;
  showNotice: (type: 'success' | 'error', text: string) => void;
}

const NEWS_CATEGORIES: NewsItem['category'][] = [
  'Berita',
  'Siaran Pers',
  'Kegiatan',
  'Pengumuman',
];

const DEFAULT_IMAGE_URL = '/images/news_biofuel_b40_1797583352912.webp';

const EMPTY_FORM: Omit<NewsItem, 'id'> & { id: string } = {
  id: '',
  title: '',
  category: 'Berita',
  date: new Date().toISOString().slice(0, 10),
  summary: '',
  content: '',
  author: 'Tim Humas LEMIGAS',
  image: DEFAULT_IMAGE_URL,
  readTime: '3 menit baca',
};

export const AdminNewsPanel: React.FC<AdminNewsPanelProps> = ({
  lang,
  activeAdminKey,
  newsItems,
  setNewsItems,
  loadingData,
  showNotice,
}) => {
  const isEn = lang === 'EN';
  const { refreshPortalData } = usePortalData();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | NewsItem['category']>('all');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredNews = useMemo(() => {
    const q = search.trim().toLowerCase();
    return newsItems.filter((item) => {
      const matchCat = categoryFilter === 'all' || item.category === categoryFilter;
      const matchQ =
        !q ||
        `${item.id} ${item.title} ${item.summary} ${item.author} ${item.category}`
          .toLowerCase()
          .includes(q);
      return matchCat && matchQ;
    });
  }, [newsItems, search, categoryFilter]);

  const openCreateForm = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      date: new Date().toISOString().slice(0, 10),
    });
    setShowForm(true);
  };

  const openEditForm = (item: NewsItem) => {
    setEditingId(item.id);
    setForm({
      id: item.id,
      title: item.title,
      category: item.category,
      date: item.date || new Date().toISOString().slice(0, 10),
      summary: item.summary,
      content: item.content,
      author: item.author,
      image: item.image || DEFAULT_IMAGE_URL,
      readTime: item.readTime || '3 menit baca',
    });
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
  };

  const handleUploadImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !isPhpApiEnabled || !activeAdminKey) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showNotice(
        'error',
        isEn
          ? 'Only JPG, PNG, or WebP images are supported.'
          : 'Hanya gambar format JPG, PNG, atau WebP yang didukung.'
      );
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showNotice(
        'error',
        isEn
          ? 'Maximum image file size is 2 MB.'
          : 'Ukuran file gambar maksimal 2 MB.'
      );
      return;
    }

    setUploadingImage(true);
    try {
      const uploaded = await uploadPhpNewsImage(activeAdminKey, file);
      setForm((prev) => ({ ...prev, image: uploaded.url }));
      showNotice(
        'success',
        isEn
          ? 'Image uploaded successfully.'
          : 'Gambar berita berhasil diunggah ke server.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      showNotice(
        'error',
        isEn ? `Failed to upload image: ${msg}` : `Gagal mengunggah gambar: ${msg}`
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPhpApiEnabled || !activeAdminKey) return;

    if (form.title.trim().length < 5) {
      showNotice(
        'error',
        isEn ? 'Title must be at least 5 characters.' : 'Judul berita minimal 5 karakter.'
      );
      return;
    }
    if (!form.summary.trim() || !form.content.trim()) {
      showNotice(
        'error',
        isEn
          ? 'Summary and article content are required.'
          : 'Ringkasan dan isi lengkap berita wajib diisi.'
      );
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const updated: NewsItem = {
          id: editingId,
          title: form.title.trim(),
          category: form.category,
          date: form.date,
          summary: form.summary.trim(),
          content: form.content.trim(),
          author: form.author.trim() || 'Tim Humas LEMIGAS',
          image: form.image.trim() || DEFAULT_IMAGE_URL,
          readTime: form.readTime.trim() || '3 menit baca',
        };
        await updatePhpNewsAdmin(activeAdminKey, updated);
        setNewsItems((prev) => prev.map((n) => (n.id === editingId ? updated : n)));
        showNotice(
          'success',
          isEn ? 'News article updated in MySQL.' : 'Berita berhasil diperbarui di MySQL.'
        );
      } else {
        const created = await createPhpNewsAdmin(activeAdminKey, {
          id: form.id.trim() || undefined,
          title: form.title.trim(),
          category: form.category,
          date: form.date,
          summary: form.summary.trim(),
          content: form.content.trim(),
          author: form.author.trim() || 'Tim Humas LEMIGAS',
          image: form.image.trim() || DEFAULT_IMAGE_URL,
          readTime: form.readTime.trim() || '3 menit baca',
        });
        setNewsItems((prev) => [created, ...prev]);
        showNotice(
          'success',
          isEn ? 'New article added to MySQL.' : 'Artikel berita baru berhasil ditambahkan ke MySQL.'
        );
      }
      closeForm();
      void refreshPortalData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      showNotice(
        'error',
        isEn ? `Failed to save news: ${msg}` : `Gagal menyimpan berita: ${msg}`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!isPhpApiEnabled || !activeAdminKey) return;
    setSaving(true);
    try {
      await deletePhpNewsAdmin(activeAdminKey, id);
      setNewsItems((prev) => prev.filter((n) => n.id !== id));
      setConfirmDeleteId(null);
      showNotice(
        'success',
        isEn ? 'News article deleted from MySQL.' : 'Artikel berita berhasil dihapus dari MySQL.'
      );
      void refreshPortalData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      showNotice(
        'error',
        isEn ? `Failed to delete news: ${msg}` : `Gagal menghapus berita: ${msg}`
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
                  ? 'Search article title, author, or category...'
                  : 'Cari judul berita, penulis, atau kategori...'
              }
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => exportNewsCsv(filteredNews)}
              className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={() => exportNewsPdf(filteredNews, lang)}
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
                <span>{isEn ? 'Add Article' : 'Tambah Berita'}</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', ...NEWS_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-neutral-900 text-[#FFE100]'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat === 'all' ? (isEn ? 'All' : 'Semua') : cat}
            </button>
          ))}
        </div>

        {!isPhpApiEnabled && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            {isEn
              ? 'Read-only preview in Firebase mode. Creating, editing, and deleting news runs directly against MySQL when VITE_PHP_API_URL is active.'
              : 'Mode baca-saja pada preview Firebase. Tambah, ubah, dan hapus berita aktif langsung ke MySQL saat mode PHP lokal digunakan.'}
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
              <Newspaper className="w-4 h-4 text-amber-700" />
              <span>
                {editingId
                  ? isEn
                    ? `Edit Article (${editingId})`
                    : `Ubah Berita (${editingId})`
                  : isEn
                  ? 'Create News Article'
                  : 'Tambah Artikel Berita Baru'}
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
                  {isEn ? 'ID (Optional)' : 'ID Berita (Opsional)'}
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={form.id}
                  onChange={(e) => setForm({ ...form, id: e.target.value })}
                  placeholder="news-05"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            )}
            <div className={editingId ? 'md:col-span-2' : 'md:col-span-1'}>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isEn ? 'Category' : 'Kategori'}
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as NewsItem['category'] })
                }
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {NEWS_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isEn ? 'Publish Date' : 'Tanggal Terbit'}
              </label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isEn ? 'Read Time' : 'Estimasi Baca'}
              </label>
              <input
                type="text"
                maxLength={30}
                value={form.readTime}
                onChange={(e) => setForm({ ...form, readTime: e.target.value })}
                placeholder="3 menit baca"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isEn ? 'Headline Title' : 'Judul Berita'} *
              </label>
              <input
                type="text"
                required
                maxLength={220}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isEn ? 'Author / Unit' : 'Penulis / Unit'}
              </label>
              <input
                type="text"
                maxLength={120}
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-[11px] font-bold text-slate-600">
              {isEn ? 'Thumbnail Image (URL or Upload)' : 'Gambar Thumbnail (URL atau Unggah)'}
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                maxLength={255}
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
                placeholder="/images/... atau https://..."
                className="flex-1 min-w-[200px] px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <label
                className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 border cursor-pointer shrink-0 ${
                  uploadingImage
                    ? 'bg-slate-200 border-slate-300 text-slate-500 pointer-events-none'
                    : 'bg-white border-amber-300 hover:bg-amber-50 text-amber-900'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {uploadingImage
                    ? isEn
                      ? 'Uploading...'
                      : 'Mengunggah...'
                    : isEn
                    ? 'Upload JPG/PNG/WebP'
                    : 'Unggah Gambar'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void handleUploadImageFile(e)}
                  disabled={uploadingImage}
                  className="hidden"
                />
              </label>
            </div>
            <div className="flex items-center gap-3 pt-1">
              {form.image && /^(\/|https?:\/\/)/i.test(form.image.trim()) && (
                <img
                  src={form.image.trim()}
                  alt={isEn ? 'News thumbnail preview' : 'Pratinjau gambar berita'}
                  className="w-24 h-14 object-cover rounded-lg border border-slate-200 bg-slate-100"
                />
              )}
              <span className="text-[11px] text-slate-500">
                {isEn
                  ? 'Max 2 MB • JPG, PNG, or WebP'
                  : 'Maksimal 2 MB • Format JPG, PNG, atau WebP'}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {isEn ? 'Summary' : 'Ringkasan Berita'} *
            </label>
            <textarea
              rows={2}
              required
              maxLength={1200}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {isEn ? 'Full Article Content' : 'Isi Lengkap Berita'} *
            </label>
            <textarea
              rows={4}
              required
              maxLength={6000}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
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
                    ? 'Update Article'
                    : 'Simpan Perubahan'
                  : isEn
                  ? 'Publish Article'
                  : 'Terbitkan Berita'}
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

      {filteredNews.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500">
          {loadingData
            ? isEn
              ? 'Loading news articles...'
              : 'Memuat daftar berita...'
            : isEn
            ? 'No news articles match your filter.'
            : 'Belum ada berita yang cocok dengan pencarian.'}
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {filteredNews.map((item) => {
            const isConfirming = confirmDeleteId === item.id;
            return (
              <div
                key={item.id}
                className="p-4 sm:p-5 hover:bg-slate-50/70 flex flex-wrap items-start justify-between gap-4"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-slate-500">
                      {item.id}
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">
                      {item.category}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {item.date} • {item.readTime}
                    </span>
                  </div>
                  <h4 className="text-sm font-extrabold text-slate-900 leading-snug">
                    {item.title}
                  </h4>
                  <p className="text-xs text-slate-600 line-clamp-2">{item.summary}</p>
                  <p className="text-[11px] text-slate-400">
                    {isEn ? 'Author' : 'Penulis'}: {item.author}
                  </p>
                </div>

                {isPhpApiEnabled && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditForm(item)}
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
                          onClick={() => void handleDelete(item.id)}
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
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={isEn ? 'Delete article' : 'Hapus berita'}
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
