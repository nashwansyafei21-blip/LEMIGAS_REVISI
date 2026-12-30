import {
  LabDivision,
  LayananCategory,
  NavigationTab,
  ProfilSubTab,
  PublicationJournal,
} from '../types';

export const TAB_TO_PATH: Record<NavigationTab, string> = {
  beranda: '/',
  profil: '/profil',
  layanan: '/layanan',
  laboratorium: '/laboratorium',
  tarif: '/tarif',
  pilt: '/pilt',
  publikasi: '/publikasi',
  berita: '/berita',
  ppid: '/ppid',
  kontak: '/kontak',
  admin: '/admin',
};

const PATH_TO_TAB: Record<string, NavigationTab> = {
  '/': 'beranda',
  '/beranda': 'beranda',
  '/home': 'beranda',
  '/profil': 'profil',
  '/profile': 'profil',
  '/layanan': 'layanan',
  '/services': 'layanan',
  '/laboratorium': 'laboratorium',
  '/labs': 'laboratorium',
  '/tarif': 'tarif',
  '/tariffs': 'tarif',
  '/pilt': 'pilt',
  '/publikasi': 'publikasi',
  '/publications': 'publikasi',
  '/berita': 'berita',
  '/news': 'berita',
  '/ppid': 'ppid',
  '/kontak': 'kontak',
  '/contact': 'kontak',
  '/admin': 'admin',
};

const ALLOWED_PROFIL_SUBTABS = new Set<ProfilSubTab>([
  'sejarah',
  'visimisi',
  'tusi',
  'struktur',
  'akreditasi',
  'maklumat',
]);
const ALLOWED_LAYANAN_CATEGORIES = new Set<LayananCategory>([
  'all',
  'bbm',
  'pelumas',
  'gas',
  'hulu',
  'kalibrasi',
]);
const ALLOWED_LAB_DIVISIONS = new Set<LabDivision>([
  'all',
  'hilir',
  'hulu',
  'penunjang',
]);
const ALLOWED_PUB_JOURNALS = new Set<PublicationJournal>(['all', 'LPMGB', 'SCOG']);

export interface ParsedRoute {
  tab: NavigationTab;
  profilSubTab?: ProfilSubTab;
  layananCategory?: LayananCategory;
  labDivision?: LabDivision;
  pubJournal?: PublicationJournal;
  sampleCode?: string;
}

function normalizePath(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/\/+$/, '');
  return cleaned === '' ? '/' : cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
}

export function parseRouteFromLocation(loc: Location = window.location): ParsedRoute {
  // Support hash routes like #/tarif?sub=... as a fallback too
  let rawPath = loc.pathname;
  let rawSearch = loc.search;

  if (loc.hash.startsWith('#/')) {
    const hashWithoutPrefix = loc.hash.slice(1);
    const qIdx = hashWithoutPrefix.indexOf('?');
    if (qIdx >= 0) {
      rawPath = hashWithoutPrefix.slice(0, qIdx);
      rawSearch = hashWithoutPrefix.slice(qIdx);
    } else {
      rawPath = hashWithoutPrefix;
      rawSearch = '';
    }
  }

  const normalized = normalizePath(rawPath);
  const tab: NavigationTab = PATH_TO_TAB[normalized] ?? 'beranda';
  const params = new URLSearchParams(rawSearch);
  const sub = params.get('sub')?.trim() || '';
  const kode = params.get('kode')?.trim() || '';

  const parsed: ParsedRoute = { tab };

  if (tab === 'profil' && ALLOWED_PROFIL_SUBTABS.has(sub as ProfilSubTab)) {
    parsed.profilSubTab = sub as ProfilSubTab;
  } else if (tab === 'layanan' && ALLOWED_LAYANAN_CATEGORIES.has(sub as LayananCategory)) {
    parsed.layananCategory = sub as LayananCategory;
  } else if (tab === 'laboratorium' && ALLOWED_LAB_DIVISIONS.has(sub as LabDivision)) {
    parsed.labDivision = sub as LabDivision;
  } else if (tab === 'publikasi' && ALLOWED_PUB_JOURNALS.has(sub as PublicationJournal)) {
    parsed.pubJournal = sub as PublicationJournal;
  }

  if (tab === 'pilt' && /^[A-Za-z0-9\-_]{3,40}$/.test(kode)) {
    parsed.sampleCode = kode;
  }

  return parsed;
}

export function buildRouteUrl(
  tab: NavigationTab,
  options?: { subTab?: string; sampleCode?: string }
): string {
  const path = TAB_TO_PATH[tab] || '/';
  const params = new URLSearchParams();

  if (options?.subTab && options.subTab !== 'all' && !(tab === 'profil' && options.subTab === 'sejarah')) {
    params.set('sub', options.subTab);
  }
  if (tab === 'pilt' && options?.sampleCode && /^[A-Za-z0-9\-_]{3,40}$/.test(options.sampleCode)) {
    params.set('kode', options.sampleCode);
  }

  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

export function getTabDocumentTitle(tab: NavigationTab, lang: 'ID' | 'EN'): string {
  const isEn = lang === 'EN';
  const labels: Record<NavigationTab, string> = isEn
    ? {
        beranda: 'Home',
        profil: 'Profile',
        layanan: 'Testing Services',
        laboratorium: 'Laboratories',
        tarif: 'BLU Tariff Calculator',
        pilt: 'PILT Online Tracking',
        publikasi: 'Scientific Publications',
        berita: 'News & Press Releases',
        ppid: 'PPID & Public Info',
        kontak: 'Contact',
        admin: 'Admin Dashboard',
      }
    : {
        beranda: 'Beranda',
        profil: 'Profil Lembaga',
        layanan: 'Layanan Pengujian',
        laboratorium: 'Laboratorium',
        tarif: 'Kalkulator Tarif BLU',
        pilt: 'PILT Online & Lacak Sampel',
        publikasi: 'Publikasi Ilmiah',
        berita: 'Berita & Siaran Pers',
        ppid: 'PPID & Informasi Publik',
        kontak: 'Kontak Layanan',
        admin: 'Dashboard Admin',
      };

  const base = isEn
    ? 'LEMIGAS — Oil and Gas Testing Center'
    : 'LEMIGAS — Balai Besar Pengujian Minyak dan Gas Bumi';

  return tab === 'beranda' ? base : `${labels[tab]} | ${base}`;
}
