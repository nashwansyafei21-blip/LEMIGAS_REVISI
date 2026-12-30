import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MessageSquare,
  Newspaper,
  Plus,
  RefreshCw,
  Reply,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { usePortalData } from '../context/PortalDataContext';
import { NEWS_DATA, PUBLICATIONS_DATA, TARIFF_PARAMETERS } from '../data/lemigasData';
import { NEWS_DATA_EN, PUBLICATIONS_DATA_EN, TARIFF_PARAMETERS_EN } from '../data/lemigasDataEn';
import { NewsItem, PublicationItem, SampleTracking, TestParameter } from '../types';
import {
  SavedConsultationMessage,
  deleteMessageAdmin,
  deleteSampleAdmin,
  fetchUserMessages,
  fetchUserSamples,
  updateMessageStatusAdmin,
  updateSampleAdmin,
} from '../utils/firestoreService';
import {
  COOKIE_SESSION_SENTINEL,
  PhpAdminMessage,
  PhpAdminUser,
  PhpAuthStatus,
  createPhpTariffAdmin,
  deletePhpMessageAdmin,
  deletePhpSampleAdmin,
  deletePhpTariffAdmin,
  fetchPhpAdminMessages,
  fetchPhpAdminSamples,
  fetchPhpAuthStatus,
  fetchPhpNews,
  fetchPhpPublications,
  fetchPhpTariffs,
  isPhpApiEnabled,
  loginPhpAdmin,
  logoutPhpAdmin,
  setupPhpFirstAdmin,
  updatePhpMessageAdmin,
  updatePhpSampleAdmin,
  updatePhpTariffAdmin,
} from '../utils/phpApiService';
import {
  exportMessagesCsv,
  exportMessagesPdf,
  exportSamplesCsv,
  exportSamplesPdf,
  exportTariffsCsv,
  exportTariffsPdf,
} from '../utils/exportReports';
import { AdminNewsPanel } from './admin/AdminNewsPanel';
import { AdminPublicationsPanel } from './admin/AdminPublicationsPanel';

type AdminTab = 'samples' | 'messages' | 'tariffs' | 'news' | 'publications';
type MessageStatus = 'Baru' | 'Diproses' | 'Selesai';
type SampleStatus = SampleTracking['status'];

interface UnifiedMessage {
  id: string;
  ticketCode?: string;
  senderName: string;
  senderEmail: string;
  messageBody: string;
  channel: string;
  status: MessageStatus;
  adminReply?: string;
  repliedAt?: string;
  repliedBy?: string;
  submittedAt: string;
}

interface SampleDraft {
  status: SampleStatus;
  currentStep: number;
  progressPercent: number;
  notes: string;
  shuNumber: string;
}

interface TariffDraft {
  price: string;
  durationDays: string;
}

const SAMPLE_STATUS_OPTIONS: SampleStatus[] = [
  'Penerimaan',
  'Kaji Ulang',
  'Pengujian',
  'Validasi SHU',
  'Selesai',
];

const MESSAGE_STATUS_OPTIONS: MessageStatus[] = ['Baru', 'Diproses', 'Selesai'];

const DEFAULT_PROGRESS_BY_STATUS: Record<SampleStatus, { step: number; progress: number }> = {
  Penerimaan: { step: 1, progress: 15 },
  'Kaji Ulang': { step: 2, progress: 30 },
  Pengujian: { step: 3, progress: 60 },
  'Validasi SHU': { step: 4, progress: 85 },
  Selesai: { step: 5, progress: 100 },
};

function formatCurrency(amount: number): string {
  return `Rp ${Number(amount || 0).toLocaleString('id-ID')}`;
}

function sampleStatusBadge(status: SampleStatus): string {
  switch (status) {
    case 'Selesai':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'Validasi SHU':
      return 'bg-sky-100 text-sky-800 border-sky-200';
    case 'Pengujian':
      return 'bg-amber-100 text-amber-900 border-amber-200';
    case 'Kaji Ulang':
      return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

function messageStatusBadge(status: MessageStatus): string {
  switch (status) {
    case 'Selesai':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'Diproses':
      return 'bg-amber-100 text-amber-900 border-amber-200';
    default:
      return 'bg-rose-100 text-rose-800 border-rose-200';
  }
}

function formatFirestoreDate(ts?: { seconds: number }): string {
  if (!ts || typeof ts.seconds !== 'number') return '-';
  try {
    return new Date(ts.seconds * 1000).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '-';
  }
}

function mapFirestoreMessages(rows: SavedConsultationMessage[]): UnifiedMessage[] {
  return rows.map((row) => ({
    id: row.messageId,
    senderName: row.name,
    senderEmail: row.email,
    messageBody: row.message,
    channel: 'Firestore Web Form',
    status: row.status,
    submittedAt: formatFirestoreDate(row.createdAt),
  }));
}

function mapPhpMessages(rows: PhpAdminMessage[]): UnifiedMessage[] {
  return rows.map((row) => ({
    id: row.id,
    ticketCode: row.ticketCode || undefined,
    senderName: row.senderName,
    senderEmail: row.senderEmail,
    messageBody: row.messageBody,
    channel: row.channel,
    status: row.status,
    adminReply: row.adminReply || undefined,
    repliedAt: row.repliedAt || undefined,
    repliedBy: row.repliedBy || undefined,
    submittedAt: row.submittedAt || '-',
  }));
}

function buildMailtoReplyHref(msgItem: UnifiedMessage, isEn: boolean): string | null {
  const email = (msgItem.senderEmail || '').trim();
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) return null;

  const ticketTag = msgItem.ticketCode ? `[${msgItem.ticketCode}] ` : '';
  const subject = isEn
    ? `Re: ${ticketTag}LEMIGAS PILT / PPID Consultation`
    : `Balasan: ${ticketTag}Konsultasi PILT / PPID LEMIGAS`;
  const greeting = isEn
    ? `Dear ${msgItem.senderName},`
    : `Yth. Bapak/Ibu ${msgItem.senderName},`;
  const intro = isEn
    ? 'Thank you for contacting LEMIGAS Public Information & Testing Services (PILT / PPID).'
    : 'Terima kasih telah menghubungi Layanan Informasi Publik & Pengujian (PILT / PPID) LEMIGAS.';
  const replyBlock = msgItem.adminReply ? `\n\n${msgItem.adminReply}\n` : '\n\n';
  const quoted = (msgItem.messageBody || '')
    .split('\n')
    .map((line) => `> ${line}`)
    .join('\n');
  const footer = isEn
    ? `\n\nOriginal message:\n${quoted}\n\nBest regards,\nPILT / PPID Team\nBBPMGB LEMIGAS`
    : `\n\nPesan asli Anda:\n${quoted}\n\nHormat kami,\nTim PILT / PPID\nBBPMGB LEMIGAS`;

  const body = `${greeting}\n\n${intro}${replyBlock}${footer}`;
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export const AdminDashboardSection: React.FC = () => {
  const { lang } = useLanguage();
  const { refreshPortalData } = usePortalData();
  const isEn = lang === 'EN';
  const { user, authReady, isAdmin, signInWithGoogle, signingIn, signOutUser } = useAuth();

  // In-memory ONLY session token or legacy admin key (never persisted to browser storage)
  const [adminKeyInput, setAdminKeyInput] = useState('');
  const [activeAdminKey, setActiveAdminKey] = useState<string | null>(null);
  const [currentPhpUser, setCurrentPhpUser] = useState<PhpAdminUser | null>(null);
  const [phpAuthStatus, setPhpAuthStatus] = useState<PhpAuthStatus | null>(null);
  const [checkingPhpStatus, setCheckingPhpStatus] = useState<boolean>(isPhpApiEnabled);
  const [phpLoginMode, setPhpLoginMode] = useState<'account' | 'key'>('account');
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [setupFullName, setSetupFullName] = useState('');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupConfirmPassword, setSetupConfirmPassword] = useState('');
  const [setupServerKey, setSetupServerKey] = useState('');
  const [verifyingKey, setVerifyingKey] = useState(false);
  const [authGateError, setAuthGateError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('samples');
  const [loadingData, setLoadingData] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [samples, setSamples] = useState<SampleTracking[]>([]);
  const [messages, setMessages] = useState<UnifiedMessage[]>([]);
  const [tariffs, setTariffs] = useState<TestParameter[]>(
    isEn ? TARIFF_PARAMETERS_EN : TARIFF_PARAMETERS
  );
  const [newsItems, setNewsItems] = useState<NewsItem[]>(isEn ? NEWS_DATA_EN : NEWS_DATA);
  const [publications, setPublications] = useState<PublicationItem[]>(
    isEn ? PUBLICATIONS_DATA_EN : PUBLICATIONS_DATA
  );

  const [sampleSearch, setSampleSearch] = useState('');
  const [messageFilter, setMessageFilter] = useState<'all' | MessageStatus>('all');
  const [replyingMessageId, setReplyingMessageId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [replyStatusDraft, setReplyStatusDraft] = useState<MessageStatus>('Selesai');
  const [tariffSearch, setTariffSearch] = useState('');

  const [editingSampleCode, setEditingSampleCode] = useState<string | null>(null);
  const [sampleDraft, setSampleDraft] = useState<SampleDraft | null>(null);
  const [savingSampleCode, setSavingSampleCode] = useState<string | null>(null);
  const [confirmDeleteSample, setConfirmDeleteSample] = useState<string | null>(null);

  const [savingMessageId, setSavingMessageId] = useState<string | null>(null);
  const [confirmDeleteMessage, setConfirmDeleteMessage] = useState<string | null>(null);

  const [tariffDrafts, setTariffDrafts] = useState<Record<string, TariffDraft>>({});
  const [savingTariffId, setSavingTariffId] = useState<string | null>(null);
  const [confirmDeleteTariff, setConfirmDeleteTariff] = useState<string | null>(null);
  const [showAddTariff, setShowAddTariff] = useState(false);
  const [creatingTariff, setCreatingTariff] = useState(false);
  const [newTariffForm, setNewTariffForm] = useState<{
    id: string;
    category: TestParameter['category'];
    labId: string;
    name: string;
    method: string;
    unit: string;
    price: string;
    durationDays: string;
  }>({
    id: '',
    category: 'bbm',
    labId: 'lab-bbm',
    name: '',
    method: '',
    unit: 'Sampel',
    price: '',
    durationDays: '2',
  });

  const isUnlocked = isPhpApiEnabled ? Boolean(activeAdminKey) : Boolean(user && isAdmin);

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((prev) => (prev && prev.text === text ? null : prev));
    }, 4500);
  }, []);

  const loadAllAdminData = useCallback(
    async (overridePhpKey?: string) => {
      setLoadingData(true);
      try {
        if (isPhpApiEnabled) {
          const key = overridePhpKey ?? activeAdminKey;
          if (!key) return;
          const [sampleRows, msgRows, tariffRows, newsRows, pubRows] = await Promise.all([
            fetchPhpAdminSamples(key),
            fetchPhpAdminMessages(key),
            fetchPhpTariffs(),
            fetchPhpNews().catch(() => NEWS_DATA),
            fetchPhpPublications().catch(() => PUBLICATIONS_DATA),
          ]);
          setSamples(sampleRows);
          setMessages(mapPhpMessages(msgRows));
          setTariffs(tariffRows);
          setNewsItems(newsRows);
          setPublications(pubRows);
          setTariffDrafts(
            tariffRows.reduce<Record<string, TariffDraft>>((acc, item) => {
              acc[item.id] = {
                price: String(item.price),
                durationDays: String(item.durationDays),
              };
              return acc;
            }, {})
          );
        } else {
          if (!user || !isAdmin) return;
          const [sampleRows, msgRows] = await Promise.all([
            fetchUserSamples(user.uid, true),
            fetchUserMessages(user.uid, true),
          ]);
          setSamples(sampleRows);
          setMessages(mapFirestoreMessages(msgRows));
          setTariffs(isEn ? TARIFF_PARAMETERS_EN : TARIFF_PARAMETERS);
          setNewsItems(isEn ? NEWS_DATA_EN : NEWS_DATA);
          setPublications(isEn ? PUBLICATIONS_DATA_EN : PUBLICATIONS_DATA);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        showNotice(
          'error',
          isEn ? `Failed to load admin data: ${msg}` : `Gagal memuat data admin: ${msg}`
        );
      } finally {
        setLoadingData(false);
      }
    },
    [activeAdminKey, isAdmin, isEn, showNotice, user]
  );

  useEffect(() => {
    if (!isPhpApiEnabled && isUnlocked) {
      void loadAllAdminData();
    }
  }, [isUnlocked, loadAllAdminData]);

  useEffect(() => {
    if (!isPhpApiEnabled) {
      setTariffs(isEn ? TARIFF_PARAMETERS_EN : TARIFF_PARAMETERS);
      setNewsItems(isEn ? NEWS_DATA_EN : NEWS_DATA);
      setPublications(isEn ? PUBLICATIONS_DATA_EN : PUBLICATIONS_DATA);
    }
  }, [isEn]);

  useEffect(() => {
    if (!isPhpApiEnabled) return;
    let active = true;
    setCheckingPhpStatus(true);
    fetchPhpAuthStatus()
      .then(async (status) => {
        if (!active) return;
        setPhpAuthStatus(status);
        if (status.authenticated && status.user) {
          setLoadingData(true);
          try {
            const [sampleRows, msgRows, tariffRows, newsRows, pubRows] = await Promise.all([
              fetchPhpAdminSamples(COOKIE_SESSION_SENTINEL),
              fetchPhpAdminMessages(COOKIE_SESSION_SENTINEL),
              fetchPhpTariffs(),
              fetchPhpNews().catch(() => NEWS_DATA),
              fetchPhpPublications().catch(() => PUBLICATIONS_DATA),
            ]);
            if (!active) return;
            setSamples(sampleRows);
            setMessages(mapPhpMessages(msgRows));
            setTariffs(tariffRows);
            setNewsItems(newsRows);
            setPublications(pubRows);
            setTariffDrafts(
              tariffRows.reduce<Record<string, TariffDraft>>((acc, item) => {
                acc[item.id] = {
                  price: String(item.price),
                  durationDays: String(item.durationDays),
                };
                return acc;
              }, {})
            );
            setCurrentPhpUser(status.user);
            setActiveAdminKey(COOKIE_SESSION_SENTINEL);
          } catch {
            if (!active) return;
            setCurrentPhpUser(null);
            setActiveAdminKey(null);
          } finally {
            if (active) setLoadingData(false);
          }
        }
      })
      .catch(() => {
        if (!active) return;
        // Fallback smoothly to key tab if auth.php has not been copied to XAMPP yet
        setPhpAuthStatus(null);
      })
      .finally(() => {
        if (active) setCheckingPhpStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const hydratePhpAdminWorkspace = async (credential: string) => {
    const [sampleRows, msgRows, tariffRows, newsRows, pubRows] = await Promise.all([
      fetchPhpAdminSamples(credential),
      fetchPhpAdminMessages(credential),
      fetchPhpTariffs(),
      fetchPhpNews().catch(() => NEWS_DATA),
      fetchPhpPublications().catch(() => PUBLICATIONS_DATA),
    ]);
    setSamples(sampleRows);
    setMessages(mapPhpMessages(msgRows));
    setTariffs(tariffRows);
    setNewsItems(newsRows);
    setPublications(pubRows);
    setTariffDrafts(
      tariffRows.reduce<Record<string, TariffDraft>>((acc, item) => {
        acc[item.id] = {
          price: String(item.price),
          durationDays: String(item.durationDays),
        };
        return acc;
      }, {})
    );
  };

  const handlePhpAccountLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginUsername.trim() || !loginPassword) {
      setAuthGateError(
        isEn
          ? 'Username and password are required.'
          : 'Username dan password wajib diisi.'
      );
      return;
    }

    setVerifyingKey(true);
    setAuthGateError(null);
    try {
      const result = await loginPhpAdmin(loginUsername.trim(), loginPassword);
      setActiveAdminKey(result.token);
      setCurrentPhpUser(result.user);
      setLoginPassword('');
      await hydratePhpAdminWorkspace(result.token);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setAuthGateError(msg);
    } finally {
      setVerifyingKey(false);
    }
  };

  const handlePhpFirstAdminSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginUsername.trim().length < 3 || setupFullName.trim().length < 2) {
      setAuthGateError(
        isEn
          ? 'Enter a valid username (min 3 chars) and full name.'
          : 'Masukkan username (min. 3 karakter) dan nama lengkap.'
      );
      return;
    }
    if (loginPassword.length < 10) {
      setAuthGateError(
        isEn
          ? 'Admin password must be at least 10 characters.'
          : 'Password admin minimal 10 karakter.'
      );
      return;
    }
    if (loginPassword !== setupConfirmPassword) {
      setAuthGateError(
        isEn
          ? 'Password confirmation does not match.'
          : 'Konfirmasi password tidak cocok.'
      );
      return;
    }

    setVerifyingKey(true);
    setAuthGateError(null);
    try {
      const result = await setupPhpFirstAdmin({
        username: loginUsername.trim(),
        fullName: setupFullName.trim(),
        email: setupEmail.trim(),
        password: loginPassword,
        adminKey: setupServerKey.trim() || undefined,
      });
      setActiveAdminKey(result.token);
      setCurrentPhpUser(result.user);
      setPhpAuthStatus((prev) =>
        prev
          ? { ...prev, hasAdminUsers: true, authenticated: true, user: result.user }
          : {
              hasAdminUsers: true,
              adminKeyConfigured: false,
              authenticated: true,
              user: result.user,
            }
      );
      setLoginPassword('');
      setSetupConfirmPassword('');
      setSetupServerKey('');
      await hydratePhpAdminWorkspace(result.token);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setAuthGateError(msg);
    } finally {
      setVerifyingKey(false);
    }
  };

  const handleUnlockPhpAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = adminKeyInput.trim();
    if (trimmed.length < 16) {
      setAuthGateError(
        isEn
          ? 'Admin key must be at least 16 characters (matching API_ADMIN_KEY in server .env).'
          : 'Kunci admin minimal 16 karakter (sesuai API_ADMIN_KEY di file .env server).'
      );
      return;
    }

    setVerifyingKey(true);
    setAuthGateError(null);
    try {
      await hydratePhpAdminWorkspace(trimmed);
      setActiveAdminKey(trimmed);
      setCurrentPhpUser(null);
      setAdminKeyInput('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setAuthGateError(
        msg.includes('503') || msg.toLowerCase().includes('belum dikonfigurasi')
          ? isEn
            ? 'API_ADMIN_KEY is not configured yet (min. 16 chars) in /Applications/XAMPP/xamppfiles/htdocs/lemigas-api/.env.'
            : 'API_ADMIN_KEY belum diisi (minimal 16 karakter) pada file .env di server PHP lokal.'
          : msg.includes('401') || msg.toLowerCase().includes('ditolak')
          ? isEn
            ? 'Invalid admin key. Please match API_ADMIN_KEY in your server .env file.'
            : 'Kunci admin tidak cocok. Pastikan sama persis dengan API_ADMIN_KEY di file .env server.'
          : isEn
          ? `Unable to verify key against PHP API: ${msg}`
          : `Tidak dapat memverifikasi kunci ke API PHP: ${msg}`
      );
    } finally {
      setVerifyingKey(false);
    }
  };

  const handleLockSession = () => {
    if (isPhpApiEnabled) {
      if (activeAdminKey) {
        void logoutPhpAdmin(activeAdminKey);
      }
      setActiveAdminKey(null);
      setCurrentPhpUser(null);
      setSamples([]);
      setMessages([]);
      setNotice(null);
      setEditingSampleCode(null);
      setSampleDraft(null);
      setTariffDrafts({});
    } else {
      void signOutUser();
    }
  };

  const startEditSample = (sample: SampleTracking) => {
    setEditingSampleCode(sample.sampleCode);
    setConfirmDeleteSample(null);
    setSampleDraft({
      status: sample.status,
      currentStep: sample.currentStep,
      progressPercent: sample.progressPercent,
      notes: sample.notes || '',
      shuNumber: sample.shuNumber || '',
    });
  };

  const cancelEditSample = () => {
    setEditingSampleCode(null);
    setSampleDraft(null);
  };

  const handleSaveSample = async (sampleCode: string) => {
    if (!sampleDraft) return;
    setSavingSampleCode(sampleCode);
    try {
      const cleanStep = Math.max(1, Math.min(5, Math.floor(sampleDraft.currentStep)));
      const cleanProgress = Math.max(0, Math.min(100, Math.floor(sampleDraft.progressPercent)));
      if (isPhpApiEnabled) {
        if (!activeAdminKey) return;
        await updatePhpSampleAdmin(activeAdminKey, {
          sampleCode,
          status: sampleDraft.status,
          currentStep: cleanStep,
          progressPercent: cleanProgress,
          notes: sampleDraft.notes.trim(),
          shuNumber: sampleDraft.shuNumber.trim(),
        });
      } else {
        await updateSampleAdmin({
          sampleCode,
          status: sampleDraft.status,
          currentStep: cleanStep,
          progressPercent: cleanProgress,
          notes: sampleDraft.notes.trim(),
          shuNumber: sampleDraft.shuNumber.trim(),
        });
      }

      setSamples((prev) =>
        prev.map((item) =>
          item.sampleCode === sampleCode
            ? {
                ...item,
                status: sampleDraft.status,
                currentStep: cleanStep,
                progressPercent: cleanProgress,
                notes: sampleDraft.notes.trim() || item.notes,
                shuNumber: sampleDraft.shuNumber.trim() || item.shuNumber,
              }
            : item
        )
      );
      setEditingSampleCode(null);
      setSampleDraft(null);
      showNotice(
        'success',
        isEn
          ? `Sample ${sampleCode} updated successfully.`
          : `Status sampel ${sampleCode} berhasil diperbarui.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      showNotice(
        'error',
        isEn ? `Failed to update sample: ${msg}` : `Gagal memperbarui sampel: ${msg}`
      );
    } finally {
      setSavingSampleCode(null);
    }
  };

  const handleDeleteSample = async (sampleCode: string) => {
    setSavingSampleCode(sampleCode);
    try {
      if (isPhpApiEnabled) {
        if (!activeAdminKey) return;
        await deletePhpSampleAdmin(activeAdminKey, sampleCode);
      } else {
        await deleteSampleAdmin(sampleCode);
      }
      setSamples((prev) => prev.filter((item) => item.sampleCode !== sampleCode));
      setConfirmDeleteSample(null);
      showNotice(
        'success',
        isEn ? `Sample ${sampleCode} deleted.` : `Sampel ${sampleCode} berhasil dihapus.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      showNotice(
        'error',
        isEn ? `Failed to delete sample: ${msg}` : `Gagal menghapus sampel: ${msg}`
      );
    } finally {
      setSavingSampleCode(null);
    }
  };

  const handleUpdateMessageStatus = async (msgItem: UnifiedMessage, nextStatus: MessageStatus) => {
    if (msgItem.status === nextStatus) return;
    if (!isPhpApiEnabled && msgItem.status === 'Selesai') {
      return;
    }
    setSavingMessageId(msgItem.id);
    try {
      if (isPhpApiEnabled) {
        if (!activeAdminKey) return;
        await updatePhpMessageAdmin(activeAdminKey, msgItem.id, nextStatus);
      } else {
        await updateMessageStatusAdmin(msgItem.id, nextStatus);
      }
      setMessages((prev) =>
        prev.map((m) => (m.id === msgItem.id ? { ...m, status: nextStatus } : m))
      );
      showNotice(
        'success',
        isEn
          ? `Message status changed to ${nextStatus}.`
          : `Status pesan berhasil diubah menjadi ${nextStatus}.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      showNotice(
        'error',
        isEn ? `Failed to update message: ${msg}` : `Gagal memperbarui status pesan: ${msg}`
      );
    } finally {
      setSavingMessageId(null);
    }
  };

  const openReplyEditor = (msgItem: UnifiedMessage) => {
    setReplyingMessageId(msgItem.id);
    setReplyDraft(msgItem.adminReply || '');
    setReplyStatusDraft(msgItem.status === 'Baru' ? 'Selesai' : msgItem.status);
  };

  const handleSaveMessageReply = async (msgItem: UnifiedMessage) => {
    if (!isPhpApiEnabled || !activeAdminKey) return;
    if (replyDraft.trim().length < 2) {
      showNotice(
        'error',
        isEn
          ? 'Please enter a reply message before saving.'
          : 'Silakan tulis isi balasan terlebih dahulu.'
      );
      return;
    }

    setSavingMessageId(msgItem.id);
    try {
      const updated = await updatePhpMessageAdmin(
        activeAdminKey,
        msgItem.id,
        replyStatusDraft,
        replyDraft.trim()
      );
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgItem.id
            ? {
                ...m,
                status: updated.status,
                adminReply: updated.adminReply ?? undefined,
                repliedAt: updated.repliedAt ?? undefined,
                repliedBy: updated.repliedBy ?? undefined,
              }
            : m
        )
      );
      setReplyingMessageId(null);
      setReplyDraft('');
      showNotice(
        'success',
        isEn
          ? 'Reply saved to MySQL.'
          : 'Balasan admin berhasil disimpan ke MySQL.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      showNotice(
        'error',
        isEn ? `Failed to save reply: ${msg}` : `Gagal menyimpan balasan: ${msg}`
      );
    } finally {
      setSavingMessageId(null);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    setSavingMessageId(messageId);
    try {
      if (isPhpApiEnabled) {
        if (!activeAdminKey) return;
        await deletePhpMessageAdmin(activeAdminKey, messageId);
      } else {
        await deleteMessageAdmin(messageId);
      }
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
      setConfirmDeleteMessage(null);
      showNotice(
        'success',
        isEn ? 'Consultation message deleted.' : 'Pesan konsultasi berhasil dihapus.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      showNotice(
        'error',
        isEn ? `Failed to delete message: ${msg}` : `Gagal menghapus pesan: ${msg}`
      );
    } finally {
      setSavingMessageId(null);
    }
  };

  const handleSaveTariff = async (item: TestParameter) => {
    if (!isPhpApiEnabled || !activeAdminKey) return;
    const draft = tariffDrafts[item.id];
    if (!draft) return;

    const numericPrice = Number(draft.price);
    const numericDays = Math.floor(Number(draft.durationDays));

    if (!Number.isFinite(numericPrice) || numericPrice < 0 || numericPrice > 1_000_000_000) {
      showNotice(
        'error',
        isEn
          ? 'Price must be a valid number between 0 and 1,000,000,000.'
          : 'Harga harus berupa angka valid antara 0 hingga 1.000.000.000.'
      );
      return;
    }
    if (!Number.isFinite(numericDays) || numericDays < 1 || numericDays > 180) {
      showNotice(
        'error',
        isEn
          ? 'Estimated duration must be between 1 and 180 working days.'
          : 'Estimasi durasi harus antara 1 sampai 180 hari kerja.'
      );
      return;
    }

    setSavingTariffId(item.id);
    try {
      await updatePhpTariffAdmin(activeAdminKey, {
        parameterId: item.id,
        price: Math.round(numericPrice),
        durationDays: numericDays,
      });
      setTariffs((prev) =>
        prev.map((row) =>
          row.id === item.id
            ? { ...row, price: Math.round(numericPrice), durationDays: numericDays }
            : row
        )
      );
      setTariffDrafts((prev) => ({
        ...prev,
        [item.id]: {
          price: String(Math.round(numericPrice)),
          durationDays: String(numericDays),
        },
      }));
      showNotice(
        'success',
        isEn
          ? `Tariff "${item.name}" saved to MySQL.`
          : `Tarif "${item.name}" berhasil disimpan ke MySQL.`
      );
      void refreshPortalData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      showNotice(
        'error',
        isEn ? `Failed to update tariff: ${msg}` : `Gagal memperbarui tarif: ${msg}`
      );
    } finally {
      setSavingTariffId(null);
    }
  };

  const DEFAULT_LAB_BY_CATEGORY: Record<TestParameter['category'], string> = {
    bbm: 'lab-bbm',
    pelumas: 'lab-pelumas',
    gas: 'lab-gas',
    reservoir: 'lab-eksploitasi',
    korosi: 'lab-korosi',
    lingkungan: 'lab-lingkungan',
    kalibrasi: 'lab-kalibrasi',
  };

  const handleCreateTariff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPhpApiEnabled || !activeAdminKey) return;

    const cleanId = newTariffForm.id.trim().toLowerCase();
    const numericPrice = Number(newTariffForm.price);
    const numericDays = Math.floor(Number(newTariffForm.durationDays));

    if (!/^[a-z0-9-]{2,16}$/.test(cleanId)) {
      showNotice(
        'error',
        isEn
          ? 'ID must be lowercase letters, numbers, or dashes (2-16 chars), e.g., bbm-09.'
          : 'ID harus huruf kecil, angka, atau strip (2-16 karakter), contoh: bbm-09.'
      );
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice < 0 || numericPrice > 1_000_000_000) {
      showNotice(
        'error',
        isEn ? 'Enter a valid tariff price.' : 'Masukkan nominal harga tarif yang valid.'
      );
      return;
    }
    if (!Number.isFinite(numericDays) || numericDays < 1 || numericDays > 180) {
      showNotice(
        'error',
        isEn ? 'Duration must be 1 to 180 days.' : 'Durasi harus antara 1 sampai 180 hari.'
      );
      return;
    }

    setCreatingTariff(true);
    try {
      const created = await createPhpTariffAdmin(activeAdminKey, {
        id: cleanId,
        labId: newTariffForm.labId || DEFAULT_LAB_BY_CATEGORY[newTariffForm.category],
        name: newTariffForm.name.trim(),
        method: newTariffForm.method.trim(),
        unit: newTariffForm.unit.trim() || 'Sampel',
        price: Math.round(numericPrice),
        durationDays: numericDays,
        category: newTariffForm.category,
      });
      setTariffs((prev) => [...prev, created]);
      setTariffDrafts((prev) => ({
        ...prev,
        [created.id]: {
          price: String(created.price),
          durationDays: String(created.durationDays),
        },
      }));
      setNewTariffForm({
        id: '',
        category: 'bbm',
        labId: 'lab-bbm',
        name: '',
        method: '',
        unit: 'Sampel',
        price: '',
        durationDays: '2',
      });
      setShowAddTariff(false);
      showNotice(
        'success',
        isEn
          ? `Tariff parameter "${created.id}" added to MySQL.`
          : `Parameter tarif "${created.id}" berhasil ditambahkan ke MySQL.`
      );
      void refreshPortalData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      showNotice(
        'error',
        isEn ? `Failed to add tariff: ${msg}` : `Gagal menambah parameter tarif: ${msg}`
      );
    } finally {
      setCreatingTariff(false);
    }
  };

  const handleDeleteTariff = async (parameterId: string) => {
    if (!isPhpApiEnabled || !activeAdminKey) return;
    setSavingTariffId(parameterId);
    try {
      await deletePhpTariffAdmin(activeAdminKey, parameterId);
      setTariffs((prev) => prev.filter((t) => t.id !== parameterId));
      setTariffDrafts((prev) => {
        const next = { ...prev };
        delete next[parameterId];
        return next;
      });
      setConfirmDeleteTariff(null);
      showNotice(
        'success',
        isEn
          ? `Tariff "${parameterId}" deleted from MySQL.`
          : `Parameter tarif "${parameterId}" berhasil dihapus dari MySQL.`
      );
      void refreshPortalData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      showNotice(
        'error',
        isEn ? `Failed to delete tariff: ${msg}` : `Gagal menghapus parameter tarif: ${msg}`
      );
    } finally {
      setSavingTariffId(null);
    }
  };

  const filteredSamples = useMemo(() => {
    const q = sampleSearch.trim().toLowerCase();
    if (!q) return samples;
    return samples.filter((s) =>
      `${s.sampleCode} ${s.customerName} ${s.sampleType} ${s.status} ${s.shuNumber || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [samples, sampleSearch]);

  const filteredMessages = useMemo(() => {
    return messageFilter === 'all'
      ? messages
      : messages.filter((m) => m.status === messageFilter);
  }, [messages, messageFilter]);

  const filteredTariffs = useMemo(() => {
    const q = tariffSearch.trim().toLowerCase();
    if (!q) return tariffs;
    return tariffs.filter((t) =>
      `${t.id} ${t.name} ${t.method} ${t.category}`.toLowerCase().includes(q)
    );
  }, [tariffs, tariffSearch]);

  const kpiStats = useMemo(() => {
    const inProgressCount = samples.filter((s) => s.status !== 'Selesai').length;
    const newMsgCount = messages.filter((m) => m.status === 'Baru').length;
    return {
      totalSamples: samples.length,
      inProgressSamples: inProgressCount,
      newMessages: newMsgCount,
      totalTariffs: tariffs.length,
    };
  }, [samples, messages, tariffs]);

  // 1. Auth Gate for PHP + MySQL Mode (Account Login / First-Run Setup / Legacy Server Key)
  if (isPhpApiEnabled && !activeAdminKey) {
    const isFirstRunSetup = Boolean(phpAuthStatus && !phpAuthStatus.hasAdminUsers);
    const activeMode: 'account' | 'key' = phpAuthStatus ? phpLoginMode : 'key';

    return (
      <section className="py-12 px-4 sm:px-8 bg-slate-50 min-h-[60vh]">
        <div className="max-w-lg mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-neutral-900 px-6 py-5 border-b-4 border-[#FFE100] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFE100] text-neutral-950 flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-white">
                {isEn ? 'MySQL + PHP Admin Access' : 'Akses Admin MySQL + PHP'}
              </h2>
              <p className="text-xs text-slate-300">
                {isEn
                  ? 'Authenticated via server-verified Bearer session in memory only.'
                  : 'Terlindungi sesi terverifikasi di server dan hanya disimpan sementara di memori.'}
              </p>
            </div>
          </div>

          {checkingPhpStatus ? (
            <div className="p-8 text-center text-xs sm:text-sm text-slate-500">
              {isEn ? 'Checking authentication mode...' : 'Memeriksa status keamanan server...'}
            </div>
          ) : (
            <div className="p-6 space-y-5">
              {phpAuthStatus && (
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setPhpLoginMode('account');
                      setAuthGateError(null);
                    }}
                    className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      activeMode === 'account'
                        ? 'bg-neutral-900 text-[#FFE100] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {isFirstRunSetup
                      ? isEn
                        ? 'Create First Admin'
                        : 'Buat Akun Admin'
                      : isEn
                      ? 'Admin Account'
                      : 'Akun Admin'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPhpLoginMode('key');
                      setAuthGateError(null);
                    }}
                    className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      activeMode === 'key'
                        ? 'bg-neutral-900 text-[#FFE100] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {isEn ? 'Server Key' : 'Kunci Server'}
                  </button>
                </div>
              )}

              {activeMode === 'account' && isFirstRunSetup ? (
                <form onSubmit={handlePhpFirstAdminSetup} className="space-y-3.5">
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    {isEn
                      ? 'No admin account exists yet. Create the first administrator account now—this setup form locks automatically afterwards.'
                      : 'Belum ada akun admin di database. Buat akun administrator pertama Anda sekarang; form ini akan otomatis terkunci setelah selesai.'}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1 uppercase">
                        Username *
                      </label>
                      <input
                        type="text"
                        required
                        minLength={3}
                        maxLength={50}
                        autoComplete="username"
                        value={loginUsername}
                        onChange={(e) => {
                          setLoginUsername(e.target.value);
                          setAuthGateError(null);
                        }}
                        placeholder="admin.lemigas"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1 uppercase">
                        {isEn ? 'Full Name *' : 'Nama Lengkap *'}
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={120}
                        value={setupFullName}
                        onChange={(e) => setSetupFullName(e.target.value)}
                        placeholder="Administrator PILT"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1 uppercase">
                      Email ({isEn ? 'Optional' : 'Opsional'})
                    </label>
                    <input
                      type="email"
                      maxLength={120}
                      value={setupEmail}
                      onChange={(e) => setSetupEmail(e.target.value)}
                      placeholder="admin@lemigas.esdm.go.id"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1 uppercase">
                        Password (min. 10) *
                      </label>
                      <input
                        type="password"
                        required
                        minLength={10}
                        autoComplete="new-password"
                        value={loginPassword}
                        onChange={(e) => {
                          setLoginPassword(e.target.value);
                          setAuthGateError(null);
                        }}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1 uppercase">
                        {isEn ? 'Confirm Password *' : 'Konfirmasi Password *'}
                      </label>
                      <input
                        type="password"
                        required
                        minLength={10}
                        autoComplete="new-password"
                        value={setupConfirmPassword}
                        onChange={(e) => setSetupConfirmPassword(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>
                  {phpAuthStatus?.adminKeyConfigured && (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1 uppercase">
                        {isEn
                          ? 'Server Verification Key (API_ADMIN_KEY) *'
                          : 'Kunci Verifikasi Server (API_ADMIN_KEY) *'}
                      </label>
                      <input
                        type="password"
                        required
                        autoComplete="off"
                        value={setupServerKey}
                        onChange={(e) => setSetupServerKey(e.target.value)}
                        placeholder={
                          isEn
                            ? 'Required to claim first admin account'
                            : 'Wajib diisi untuk aktivasi admin pertama'
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  )}

                  {authGateError && (
                    <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{authGateError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={verifyingKey}
                    className="w-full py-2.5 px-4 bg-[#FFE100] hover:bg-amber-400 disabled:opacity-60 text-neutral-950 font-extrabold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      {verifyingKey
                        ? isEn
                          ? 'Creating Account...'
                          : 'Membuat Akun...'
                        : isEn
                        ? 'Create Admin Account & Sign In'
                        : 'Buat Akun Admin & Masuk'}
                    </span>
                  </button>
                </form>
              ) : activeMode === 'account' ? (
                <form onSubmit={handlePhpAccountLogin} className="space-y-4">
                  <div>
                    <label
                      htmlFor="php-admin-username"
                      className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide"
                    >
                      Username
                    </label>
                    <input
                      id="php-admin-username"
                      type="text"
                      required
                      autoComplete="username"
                      value={loginUsername}
                      onChange={(e) => {
                        setLoginUsername(e.target.value);
                        setAuthGateError(null);
                      }}
                      placeholder="admin.lemigas"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="php-admin-password"
                      className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide"
                    >
                      Password
                    </label>
                    <input
                      id="php-admin-password"
                      type="password"
                      required
                      autoComplete="current-password"
                      value={loginPassword}
                      onChange={(e) => {
                        setLoginPassword(e.target.value);
                        setAuthGateError(null);
                      }}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  {authGateError && (
                    <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{authGateError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={verifyingKey}
                    className="w-full py-2.5 px-4 bg-[#FFE100] hover:bg-amber-400 disabled:opacity-60 text-neutral-950 font-extrabold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>
                      {verifyingKey
                        ? isEn
                          ? 'Signing in...'
                          : 'Memverifikasi...'
                        : isEn
                        ? 'Sign In to Dashboard'
                        : 'Masuk ke Dashboard'}
                    </span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleUnlockPhpAdmin} className="space-y-4">
                  <div>
                    <label
                      htmlFor="php-admin-key"
                      className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide"
                    >
                      {isEn ? 'Server Admin Key (X-Admin-Key)' : 'Kunci Admin Server (X-Admin-Key)'}
                    </label>
                    <input
                      id="php-admin-key"
                      type="password"
                      autoComplete="off"
                      value={adminKeyInput}
                      onChange={(e) => {
                        setAdminKeyInput(e.target.value);
                        setAuthGateError(null);
                      }}
                      placeholder={
                        isEn
                          ? 'Enter API_ADMIN_KEY from your local .env'
                          : 'Masukkan API_ADMIN_KEY dari file .env lokal'
                      }
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  {authGateError && (
                    <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{authGateError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={verifyingKey}
                    className="w-full py-2.5 px-4 bg-[#FFE100] hover:bg-amber-400 disabled:opacity-60 text-neutral-950 font-extrabold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      {verifyingKey
                        ? isEn
                          ? 'Verifying...'
                          : 'Memverifikasi...'
                        : isEn
                        ? 'Unlock Admin Dashboard'
                        : 'Buka Dashboard Admin'}
                    </span>
                  </button>
                </form>
              )}

              <p className="text-[11px] text-slate-500 leading-relaxed">
                {isEn
                  ? 'Active database: Local MySQL via PHP REST API. Passwords are hashed on the server and session tokens are never stored in localStorage or sessionStorage.'
                  : 'Mode aktif: MySQL lokal melalui PHP REST API. Password di-hash di server dan token sesi tidak pernah disimpan di localStorage maupun sessionStorage.'}
              </p>
            </div>
          )}
        </div>
      </section>
    );
  }

  // 2. Auth Gate for Firebase Firestore Mode
  if (!isPhpApiEnabled && !authReady) {
    return (
      <section className="py-16 px-4 text-center text-sm text-slate-600">
        {isEn ? 'Checking authentication session...' : 'Memeriksa sesi autentikasi...'}
      </section>
    );
  }

  if (!isPhpApiEnabled && !user) {
    return (
      <section className="py-12 px-4 sm:px-8 bg-slate-50 min-h-[60vh]">
        <div className="max-w-lg mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-neutral-900 px-6 py-5 border-b-4 border-[#FFE100] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFE100] text-neutral-950 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-white">
                {isEn ? 'Admin Sign-In Required' : 'Login Administrator Diperlukan'}
              </h2>
              <p className="text-xs text-slate-300">
                {isEn
                  ? 'Sign in with your verified Google administrator account.'
                  : 'Masuk menggunakan akun Google administrator terverifikasi.'}
              </p>
            </div>
          </div>
          <div className="p-6 space-y-4">
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {isEn
                ? 'This dashboard lets authorized LEMIGAS administrators manage PILT sample statuses, follow up on PPID consultation messages, and review BLU service tariffs.'
                : 'Halaman ini digunakan administrator LEMIGAS untuk memperbarui status pengujian sampel PILT, menindaklanjuti pesan konsultasi PPID, dan meninjau katalog tarif layanan BLU.'}
            </p>
            <button
              type="button"
              disabled={signingIn}
              onClick={() => void signInWithGoogle()}
              className="w-full py-2.5 px-4 bg-[#FFE100] hover:bg-amber-400 disabled:opacity-60 text-neutral-950 font-extrabold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>
                {signingIn
                  ? isEn
                    ? 'Signing in...'
                    : 'Sedang masuk...'
                  : isEn
                  ? 'Sign In with Google'
                  : 'Masuk dengan Akun Google'}
              </span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!isPhpApiEnabled && user && !isAdmin) {
    return (
      <section className="py-12 px-4 sm:px-8 bg-slate-50 min-h-[60vh]">
        <div className="max-w-lg mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-neutral-900 px-6 py-5 border-b-4 border-rose-500 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-300 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-white">
                {isEn ? 'Access Restricted' : 'Akses Dibatasi'}
              </h2>
              <p className="text-xs text-slate-300">
                {isEn
                  ? 'Your account does not have administrator privileges.'
                  : 'Akun Anda tidak memiliki hak akses administrator.'}
              </p>
            </div>
          </div>
          <div className="p-6 space-y-4">
            <p className="text-xs sm:text-sm text-slate-600">
              {isEn ? 'Signed in as: ' : 'Saat ini masuk sebagai: '}
              <span className="font-bold text-slate-900 break-all">{user.email}</span>
            </p>
            <p className="text-xs text-slate-500">
              {isEn
                ? 'Please switch to the registered LEMIGAS administrator account to access this console.'
                : 'Silakan keluar dan masuk kembali menggunakan akun administrator yang terdaftar.'}
            </p>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="w-full py-2.5 px-4 bg-neutral-900 hover:bg-neutral-800 text-[#FFE100] font-bold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{isEn ? 'Sign Out' : 'Keluar dari Akun Ini'}</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  // 3. Authenticated Admin Workspace
  return (
    <section className="py-8 px-4 sm:px-8 bg-slate-50 min-h-[70vh]">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Toolbar */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-neutral-900 text-[#FFE100] flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-900">
                  {isEn ? 'Portal Operations Console' : 'Konsol Operasional Portal'}
                </h2>
                <span className="inline-flex items-center px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[11px] font-bold border border-amber-200">
                  {isPhpApiEnabled ? 'MySQL + PHP API' : 'Firebase Firestore'}
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate">
                {isPhpApiEnabled
                  ? currentPhpUser
                    ? `${isEn ? 'Signed in as' : 'Masuk sebagai'} ${currentPhpUser.fullName} (@${currentPhpUser.username})`
                    : isEn
                    ? 'Authenticated via in-memory X-Admin-Key'
                    : 'Terautentikasi via kunci sesi X-Admin-Key (sementara di memori)'
                  : `${isEn ? 'Signed in as' : 'Masuk sebagai'} ${user?.email || '-'}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={loadingData}
              onClick={() => void loadAllAdminData()}
              className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-60 text-slate-800 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span>{isEn ? 'Refresh' : 'Muat Ulang'}</span>
            </button>
            <button
              type="button"
              onClick={handleLockSession}
              className="px-3.5 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-[#FFE100] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {isPhpApiEnabled ? <Lock className="w-3.5 h-3.5" /> : <LogOut className="w-3.5 h-3.5" />}
              <span>
                {isPhpApiEnabled
                  ? isEn
                    ? 'Lock'
                    : 'Kunci Sesi'
                  : isEn
                  ? 'Sign Out'
                  : 'Keluar'}
              </span>
            </button>
          </div>
        </div>

        {/* Feedback Banner */}
        {notice && (
          <div
            className={`px-4 py-3 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 ${
              notice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-2">
              {notice.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <ShieldAlert className="w-4 h-4 shrink-0" />
              )}
              <span>{notice.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label={isEn ? 'Dismiss notice' : 'Tutup notifikasi'}
              className="p-0.5 hover:opacity-70 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-500 uppercase">
                {isEn ? 'Total Samples' : 'Total Sampel'}
              </span>
              <FlaskConical className="w-4 h-4 text-amber-700" />
            </div>
            <p className="text-2xl sm:text-3xl font-black text-slate-900">
              {kpiStats.totalSamples}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-500 uppercase">
                {isEn ? 'In Progress' : 'Dalam Proses'}
              </span>
              <ClipboardList className="w-4 h-4 text-sky-700" />
            </div>
            <p className="text-2xl sm:text-3xl font-black text-slate-900">
              {kpiStats.inProgressSamples}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-500 uppercase">
                {isEn ? 'New Messages' : 'Pesan Baru'}
              </span>
              <MessageSquare className="w-4 h-4 text-rose-700" />
            </div>
            <p className="text-2xl sm:text-3xl font-black text-slate-900">
              {kpiStats.newMessages}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-500 uppercase">
                {isEn ? 'Tariff Items' : 'Parameter Tarif'}
              </span>
              <Sliders className="w-4 h-4 text-emerald-700" />
            </div>
            <p className="text-2xl sm:text-3xl font-black text-slate-900">
              {kpiStats.totalTariffs}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('samples')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'samples'
                ? 'bg-neutral-900 text-[#FFE100]'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-amber-50'
            }`}
          >
            <FlaskConical className="w-4 h-4" />
            <span>
              {isEn ? 'PILT Samples' : 'Permohonan Sampel (PILT)'} ({samples.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('messages')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'messages'
                ? 'bg-neutral-900 text-[#FFE100]'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-amber-50'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>
              {isEn ? 'PPID Messages' : 'Pesan Konsultasi (PPID)'} ({messages.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tariffs')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'tariffs'
                ? 'bg-neutral-900 text-[#FFE100]'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-amber-50'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>
              {isEn ? 'BLU Tariffs' : 'Tarif BLU'} ({tariffs.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('news')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'news'
                ? 'bg-neutral-900 text-[#FFE100]'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-amber-50'
            }`}
          >
            <Newspaper className="w-4 h-4" />
            <span>
              {isEn ? 'News' : 'Berita'} ({newsItems.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('publications')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'publications'
                ? 'bg-neutral-900 text-[#FFE100]'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-amber-50'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>
              {isEn ? 'Publications' : 'Publikasi'} ({publications.length})
            </span>
          </button>
        </div>

        {/* TAB 1: SAMPLES MANAGEMENT */}
        {activeTab === 'samples' && (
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
                  {isEn
                    ? `${filteredSamples.length} records`
                    : `${filteredSamples.length} data`}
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
                              onClick={() => startEditSample(sample)}
                              className="px-3 py-1.5 rounded-lg bg-[#FFE100] hover:bg-amber-400 text-neutral-950 text-xs font-bold transition-colors cursor-pointer"
                            >
                              {isEn ? 'Edit Status' : 'Ubah Status'}
                            </button>
                            {isConfirmingDelete ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isSaving}
                                  onClick={() => void handleDeleteSample(sample.sampleCode)}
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
                              onClick={() => void handleSaveSample(sample.sampleCode)}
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
                              onClick={cancelEditSample}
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
        )}

        {/* TAB 2: MESSAGES MANAGEMENT */}
        {activeTab === 'messages' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {(['all', ...MESSAGE_STATUS_OPTIONS] as const).map((filterVal) => (
                  <button
                    key={filterVal}
                    type="button"
                    onClick={() => setMessageFilter(filterVal)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      messageFilter === filterVal
                        ? 'bg-[#FFE100] text-neutral-950'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {filterVal === 'all' ? (isEn ? 'All' : 'Semua') : filterVal}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => exportMessagesCsv(filteredMessages)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                  <span>CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportMessagesPdf(filteredMessages, lang)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-rose-700" />
                  <span>PDF</span>
                </button>
                <span className="text-xs text-slate-500 font-medium pl-1">
                  {isEn
                    ? `${filteredMessages.length} messages`
                    : `${filteredMessages.length} pesan`}
                </span>
              </div>
            </div>

            {filteredMessages.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                {loadingData
                  ? isEn
                    ? 'Loading messages...'
                    : 'Memuat pesan...'
                  : isEn
                  ? 'No consultation messages found.'
                  : 'Belum ada pesan konsultasi untuk filter ini.'}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredMessages.map((msgItem) => {
                  const isLockedTerminal = !isPhpApiEnabled && msgItem.status === 'Selesai';
                  const isSaving = savingMessageId === msgItem.id;
                  const isConfirmingDelete = confirmDeleteMessage === msgItem.id;
                  const isReplying = replyingMessageId === msgItem.id;
                  const mailtoHref = buildMailtoReplyHref(msgItem, isEn);

                  return (
                    <div key={msgItem.id} className="p-4 sm:p-5 hover:bg-slate-50/70 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-extrabold text-slate-900">
                              {msgItem.senderName}
                            </span>
                            {msgItem.ticketCode && (
                              <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                                {msgItem.ticketCode}
                              </span>
                            )}
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded border inline-flex items-center gap-1 ${messageStatusBadge(
                                msgItem.status
                              )}`}
                            >
                              {isLockedTerminal && <Lock className="w-3 h-3" />}
                              <span>{msgItem.status}</span>
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 break-all">
                            {msgItem.senderEmail} • {msgItem.channel} • {msgItem.submittedAt}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {mailtoHref && (
                            <a
                              href={mailtoHref}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                            >
                              <Mail className="w-3.5 h-3.5 text-amber-700" />
                              <span>{isEn ? 'Email' : 'Balas Email'}</span>
                            </a>
                          )}

                          {isPhpApiEnabled && (
                            <button
                              type="button"
                              onClick={() =>
                                isReplying ? setReplyingMessageId(null) : openReplyEditor(msgItem)
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-[#FFE100] hover:bg-amber-400 text-neutral-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Reply className="w-3.5 h-3.5" />
                              <span>
                                {msgItem.adminReply
                                  ? isEn
                                    ? 'Edit Reply'
                                    : 'Ubah Balasan'
                                  : isEn
                                  ? 'Reply'
                                  : 'Balas Pesan'}
                              </span>
                            </button>
                          )}

                          <select
                            value={msgItem.status}
                            disabled={isSaving || isLockedTerminal}
                            aria-label={isEn ? 'Message status' : 'Status pesan'}
                            onChange={(e) =>
                              void handleUpdateMessageStatus(
                                msgItem,
                                e.target.value as MessageStatus
                              )
                            }
                            className="px-3 py-1.5 text-xs font-bold bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:bg-slate-100 disabled:text-slate-500"
                          >
                            {MESSAGE_STATUS_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>

                          {isConfirmingDelete ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => void handleDeleteMessage(msgItem.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                              >
                                {isEn ? 'Confirm' : 'Ya, Hapus'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteMessage(null)}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold cursor-pointer"
                              >
                                {isEn ? 'Cancel' : 'Batal'}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteMessage(msgItem.id)}
                              aria-label={isEn ? 'Delete message' : 'Hapus pesan'}
                              className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-700 bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 whitespace-pre-wrap leading-relaxed">
                        {msgItem.messageBody}
                      </p>

                      {msgItem.adminReply && !isReplying && (
                        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-emerald-900">
                            <span>
                              {isEn ? 'Admin Reply' : 'Balasan Admin'}
                              {msgItem.repliedBy ? ` • ${msgItem.repliedBy}` : ''}
                            </span>
                            {msgItem.repliedAt && (
                              <span className="font-normal text-emerald-700">
                                {msgItem.repliedAt}
                              </span>
                            )}
                          </div>
                          <p className="text-xs sm:text-sm text-emerald-950 whitespace-pre-wrap leading-relaxed">
                            {msgItem.adminReply}
                          </p>
                        </div>
                      )}

                      {isPhpApiEnabled && isReplying && (
                        <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-amber-950">
                              {isEn ? 'Write Official Reply (Saved to MySQL)' : 'Tulis Balasan Resmi (Tersimpan di MySQL)'}
                            </span>
                            <select
                              value={replyStatusDraft}
                              onChange={(e) => setReplyStatusDraft(e.target.value as MessageStatus)}
                              aria-label={isEn ? 'Status after reply' : 'Status setelah membalas'}
                              className="px-2.5 py-1 text-xs font-bold bg-white border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                            >
                              {MESSAGE_STATUS_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {isEn ? `Mark as ${opt}` : `Status: ${opt}`}
                                </option>
                              ))}
                            </select>
                          </div>
                          <textarea
                            rows={3}
                            maxLength={2000}
                            value={replyDraft}
                            onChange={(e) => setReplyDraft(e.target.value)}
                            placeholder={
                              isEn
                                ? 'Type the answer for the requester...'
                                : 'Tulis jawaban atau panduan tindak lanjut untuk pengirim pesan...'
                            }
                            className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                          />
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => void handleSaveMessageReply(msgItem)}
                              className="px-3.5 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-60 text-[#FFE100] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>
                                {isSaving
                                  ? isEn
                                    ? 'Saving...'
                                    : 'Menyimpan...'
                                  : isEn
                                  ? 'Save Reply'
                                  : 'Simpan Balasan'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setReplyingMessageId(null)}
                              className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                            >
                              {isEn ? 'Cancel' : 'Batal'}
                            </button>
                          </div>
                        </div>
                      )}

                      {isLockedTerminal && (
                        <p className="text-[11px] text-slate-500 flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          <span>
                            {isEn
                              ? 'Completed messages are locked by Firestore security rules.'
                              : 'Pesan berstatus Selesai dikunci otomatis oleh aturan keamanan database.'}
                          </span>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: BLU TARIFFS MANAGEMENT */}
        {activeTab === 'tariffs' && (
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
              <form
                onSubmit={handleCreateTariff}
                className="p-5 bg-slate-50 border-b border-slate-200 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-amber-700" />
                    <span>
                      {isEn
                        ? 'Add New BLU Tariff Parameter'
                        : 'Tambah Parameter Tarif BLU Baru'}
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
                      onChange={(e) =>
                        setNewTariffForm({ ...newTariffForm, id: e.target.value })
                      }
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
                      onChange={(e) =>
                        setNewTariffForm({ ...newTariffForm, unit: e.target.value })
                      }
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
                      onChange={(e) =>
                        setNewTariffForm({ ...newTariffForm, method: e.target.value })
                      }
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
                      onChange={(e) =>
                        setNewTariffForm({ ...newTariffForm, name: e.target.value })
                      }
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
                      onChange={(e) =>
                        setNewTariffForm({ ...newTariffForm, price: e.target.value })
                      }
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
                                onClick={() => void handleSaveTariff(item)}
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
                                    onClick={() => void handleDeleteTariff(item.id)}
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
        )}

        {/* TAB 4: NEWS MANAGEMENT */}
        {activeTab === 'news' && (
          <AdminNewsPanel
            lang={lang}
            activeAdminKey={activeAdminKey}
            newsItems={newsItems}
            setNewsItems={setNewsItems}
            loadingData={loadingData}
            showNotice={showNotice}
          />
        )}

        {/* TAB 5: PUBLICATIONS MANAGEMENT */}
        {activeTab === 'publications' && (
          <AdminPublicationsPanel
            lang={lang}
            activeAdminKey={activeAdminKey}
            publications={publications}
            setPublications={setPublications}
            loadingData={loadingData}
            showNotice={showNotice}
          />
        )}
      </div>
    </section>
  );
};
