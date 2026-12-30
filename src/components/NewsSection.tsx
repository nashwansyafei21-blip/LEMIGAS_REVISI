import React, { useState } from 'react';
import { 
  ArrowRight, 
  Calendar, 
  Newspaper, 
  Search, 
  X 
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { usePortalData } from '../context/PortalDataContext';
import { NewsItem } from '../types';

export const NewsSection: React.FC = () => {
  const { lang } = useLanguage();
  const isEn = lang === 'EN';
  const { news: newsSource } = usePortalData();

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [readingArticle, setReadingArticle] = useState<NewsItem | null>(null);

  const getCategoryLabel = (cat: string) => {
    if (!isEn) return cat === 'all' ? 'Semua Kategori' : cat;
    if (cat === 'all') return 'All Categories';
    if (cat === 'Siaran Pers') return 'Press Release';
    if (cat === 'Berita') return 'News';
    if (cat === 'Kegiatan') return 'Events';
    if (cat === 'Pengumuman') return 'Announcement';
    return cat;
  };

  const filteredNews = newsSource.filter((item) => {
    const matchesCat = selectedCategory === 'all' || item.category === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      `${item.title} ${item.summary} ${item.author} ${item.category}`
        .toLowerCase()
        .includes(q);
    return matchesCat && matchesQuery;
  });

  const resolvedArticle = readingArticle
    ? newsSource.find((n) => n.id === readingArticle.id) || readingArticle
    : null;

  return (
    <section id="berita-section" className="py-16 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <div className="inline-flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-amber-900 bg-amber-100/80 px-3 py-1 rounded-full mb-2">
              <Newspaper className="w-3.5 h-3.5 text-amber-800" />
              <span>{isEn ? 'Latest Updates & ESDM Press Releases' : 'Kabar Terkini & Siaran Pers ESDM'}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-900 tracking-tight">
              {isEn ? 'LEMIGAS Information & News Center' : 'Informasi & Berita Seputar LEMIGAS'}
            </h2>
            <p className="text-slate-600 text-xs sm:text-sm mt-1 max-w-xl">
              {isEn
                ? 'Follow technology research developments, energy commodity testing, fuel quality regulations, and scientific events across the oil and gas sector.'
                : 'Ikuti perkembangan riset teknologi, uji komoditas energi, regulasi mutu bahan bakar, dan kegiatan ilmiah sektor minyak dan gas bumi.'}
            </p>
          </div>

          {/* Category Filters */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {['all', 'Siaran Pers', 'Berita', 'Kegiatan', 'Pengumuman'].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#FFE100] text-neutral-950 font-bold'
                    : 'bg-white hover:bg-amber-50 text-slate-700 border border-slate-200'
                }`}
              >
                {getCategoryLabel(cat)}
              </button>
            ))}
          </div>
        </div>

        {/* Search Toolbar */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isEn
                  ? 'Search headlines, summary, or author...'
                  : 'Cari judul berita, ringkasan, atau penulis...'
              }
              aria-label={isEn ? 'Search news articles' : 'Cari artikel berita'}
              className="w-full pl-10 pr-9 py-2.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl shadow-xs focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={isEn ? 'Clear search' : 'Hapus pencarian'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <p className="text-xs text-slate-500">
            {isEn
              ? `Showing ${filteredNews.length} of ${newsSource.length} articles`
              : `Menampilkan ${filteredNews.length} dari ${newsSource.length} artikel`}
          </p>
        </div>

        {/* News Grid */}
        {filteredNews.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
            <Newspaper className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">
              {isEn
                ? 'No news articles match your search or category.'
                : 'Tidak ada berita yang sesuai dengan pencarian atau kategori.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="px-4 py-2 rounded-lg text-xs font-bold bg-[#FFE100] hover:bg-amber-400 text-neutral-950 cursor-pointer"
            >
              {isEn ? 'Reset Filters' : 'Reset Filter'}
            </button>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredNews.map((news) => (
            <div
              key={news.id}
              onClick={() => setReadingArticle(news)}
              className="bg-white rounded-2xl overflow-hidden border border-slate-200 hover:border-amber-500 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between cursor-pointer group"
            >
              <div>
                {/* News Thumbnail */}
                <div className="relative h-44 w-full overflow-hidden bg-slate-900">
                  <img
                    src={news.image}
                    alt={news.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-2.5 left-2.5 bg-neutral-900/90 text-[#FFE100] text-[10px] font-bold px-2 py-0.5 rounded-full backdrop-blur-xs">
                    {getCategoryLabel(news.category)}
                  </div>
                </div>

                {/* News Content */}
                <div className="p-4 sm:p-5">
                  <div className="flex items-center space-x-2 text-[11px] text-slate-400 mb-2">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>{news.date}</span>
                    <span>•</span>
                    <span>{news.readTime}</span>
                  </div>

                  <h3 className="font-bold text-slate-900 text-sm leading-snug group-hover:text-amber-800 transition-colors line-clamp-2">
                    {news.title}
                  </h3>

                  <p className="text-xs text-slate-600 mt-2 line-clamp-3 leading-relaxed">
                    {news.summary}
                  </p>
                </div>
              </div>

              {/* Card Footer */}
              <div className="p-4 sm:p-5 pt-0">
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-amber-800">
                  <span>{isEn ? 'Read More' : 'Baca Selengkapnya'}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </div>
          ))}
        </div>
        )}

        {/* Article Reader Modal */}
        {resolvedArticle && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-in fade-in duration-200">
              <div className="relative h-60 w-full bg-slate-950">
                <img
                  src={resolvedArticle.image}
                  alt={resolvedArticle.title}
                  decoding="async"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent"></div>
                <button
                  onClick={() => setReadingArticle(null)}
                  className="absolute top-4 right-4 bg-black/40 text-white hover:bg-black/70 p-2 rounded-full transition-colors"
                >
                  ✕
                </button>
                <div className="absolute bottom-4 left-6 right-6 text-white">
                  <span className="text-xs font-bold text-amber-300 uppercase">
                    {getCategoryLabel(resolvedArticle.category)} &bull; {resolvedArticle.date}
                  </span>
                  <h3 className="text-lg sm:text-xl font-bold leading-snug mt-1">
                    {resolvedArticle.title}
                  </h3>
                </div>
              </div>

              <div className="p-6 space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 text-xs text-slate-500">
                  <span>
                    {isEn ? 'Author:' : 'Penulis:'} <strong className="text-slate-800">{resolvedArticle.author}</strong>
                  </span>
                  <span>
                    {isEn ? 'Read Time:' : 'Waktu Baca:'} {resolvedArticle.readTime}
                  </span>
                </div>

                <div className="font-medium text-slate-800 italic bg-slate-50 p-3 rounded-xl border border-slate-200">
                  "{resolvedArticle.summary}"
                </div>

                <p>{resolvedArticle.content}</p>

                <p>
                  {isEn
                    ? 'By strengthening laboratory infrastructure and internationally certified human resources, LEMIGAS remains committed to supporting the government and energy industry throughout the energy transition and safeguarding national energy supply security.'
                    : 'Melalui penguatan sarana dan prasarana laboratorium serta kapabilitas sumber daya manusia berstandar internasional, LEMIGAS berkomitmen terus mendampingi pemerintah dan pelaku industri dalam menghadapi dinamika transisi energi serta menjaga ketahanan pasokan energi nasional.'}
                </p>
              </div>

              <div className="flex justify-between items-center p-4 bg-slate-50 border-t border-slate-200 rounded-b-2xl text-xs">
                <span className="text-slate-500">
                  {isEn
                    ? 'Ministry of ESDM • Directorate General of Oil & Gas'
                    : 'Kementerian ESDM • Ditjen Migas'}
                </span>
                <button
                  onClick={() => setReadingArticle(null)}
                  className="px-4 py-2 rounded-lg font-bold bg-[#FFE100] hover:bg-amber-400 text-neutral-950"
                >
                  {isEn ? 'Close Article' : 'Tutup Berita'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
