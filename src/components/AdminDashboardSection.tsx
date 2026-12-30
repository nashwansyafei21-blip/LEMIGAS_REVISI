import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Database,
  FileText,
  FlaskConical,
  Lock,
  LogOut,
  MessageSquare,
  Newspaper,
  RefreshCw,
  ShieldAlert,
  Sliders,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { usePortalData } from '../context/PortalDataContext';
import { NEWS_DATA, PUBLICATIONS_DATA, TARIFF_PARAMETERS } from '../data/lemigasData';
import { NEWS_DATA_EN, PUBLICATIONS_DATA_EN, TARIFF_PARAMETERS_EN } from '../data/lemigasDataEn';
import { NewsItem, PublicationItem, SampleTracking, TestParameter } from '../types';
import {
  deleteMessageAdmin,
  deleteSampleAdmin,
  fetchUserMessages,
  fetchUserSamples,
  updateMessageStatusAdmin,
  updateSampleAdmin,
} from '../utils/firestoreService';
import {
  COOKIE_SESSION_SENTINEL,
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
import { AdminFirebaseAuthGate, AdminPhpAuthGate } from './admin/AdminAuthGate';
import { AdminMessagesPanel } from './admin/AdminMessagesPanel';
import { AdminNewsPanel } from './admin/AdminNewsPanel';
import { AdminPublicationsPanel } from './admin/AdminPublicationsPanel';
import { AdminSamplesPanel } from './admin/AdminSamplesPanel';
import { AdminTariffsPanel, NewTariffFormState } from './admin/AdminTariffsPanel';
import {
  AdminTab,
  DEFAULT_LAB_BY_CATEGORY,
  MessageStatus,
  SampleDraft,
  TariffDraft,
  UnifiedMessage,
  mapFirestoreMessages,
  mapPhpMessages,
} from './admin/adminTypes';

const INITIAL_NEW_TARIFF_FORM: NewTariffFormState = {
  id: '',
  category: 'bbm',
  labId: 'lab-bbm',
  name: '',
  method: '',
  unit: 'Sampel',
  price: '',
  durationDays: '2',
};

function buildTariffDrafts(rows: TestParameter[]): Record<string, TariffDraft> {
  return rows.reduce<Record<string, TariffDraft>>((acc, item) => {
    acc[item.id] = {
      price: String(item.price),
      durationDays: String(item.durationDays),
    };
    return acc;
  }, {});
}

export const AdminDashboardSection: React.FC = () => {
  const { lang } = useLanguage();
  const { refreshPortalData } = usePortalData();
  const isEn = lang === 'EN';
  const { user, authReady, isAdmin, signInWithGoogle, signingIn, signOutUser } = useAuth();

  // In-memory session token / HttpOnly cookie sentinel (never saved to browser storage)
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
  const [editingSampleCode, setEditingSampleCode] = useState<string | null>(null);
  const [sampleDraft, setSampleDraft] = useState<SampleDraft | null>(null);
  const [savingSampleCode, setSavingSampleCode] = useState<string | null>(null);
  const [confirmDeleteSample, setConfirmDeleteSample] = useState<string | null>(null);

  const [messageFilter, setMessageFilter] = useState<'all' | MessageStatus>('all');
  const [replyingMessageId, setReplyingMessageId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [replyStatusDraft, setReplyStatusDraft] = useState<MessageStatus>('Selesai');
  const [savingMessageId, setSavingMessageId] = useState<string | null>(null);
  const [confirmDeleteMessage, setConfirmDeleteMessage] = useState<string | null>(null);

  const [tariffSearch, setTariffSearch] = useState('');
  const [tariffDrafts, setTariffDrafts] = useState<Record<string, TariffDraft>>({});
  const [savingTariffId, setSavingTariffId] = useState<string | null>(null);
  const [confirmDeleteTariff, setConfirmDeleteTariff] = useState<string | null>(null);
  const [showAddTariff, setShowAddTariff] = useState(false);
  const [creatingTariff, setCreatingTariff] = useState(false);
  const [newTariffForm, setNewTariffForm] = useState<NewTariffFormState>(INITIAL_NEW_TARIFF_FORM);

  const isUnlocked = isPhpApiEnabled ? Boolean(activeAdminKey) : Boolean(user && isAdmin);

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((prev) => (prev && prev.text === text ? null : prev));
    }, 4500);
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
    setTariffDrafts(buildTariffDrafts(tariffRows));
  };

  const loadAllAdminData = useCallback(
    async (overridePhpKey?: string) => {
      setLoadingData(true);
      try {
        if (isPhpApiEnabled) {
          const key = overridePhpKey ?? activeAdminKey;
          if (!key) return;
          await hydratePhpAdminWorkspace(key);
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

  // Mount-only check to restore authenticated HttpOnly cookie session across refresh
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
            setTariffDrafts(buildTariffDrafts(tariffRows));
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
        setPhpAuthStatus(null);
      })
      .finally(() => {
        if (active) setCheckingPhpStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handlePhpAccountLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginUsername.trim() || !loginPassword) {
      setAuthGateError(
        isEn ? 'Username and password are required.' : 'Username dan password wajib diisi.'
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
      setAuthGateError(err instanceof Error ? err.message : String(err));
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
        isEn ? 'Admin password must be at least 10 characters.' : 'Password admin minimal 10 karakter.'
      );
      return;
    }
    if (loginPassword !== setupConfirmPassword) {
      setAuthGateError(
        isEn ? 'Password confirmation does not match.' : 'Konfirmasi password tidak cocok.'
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
      setAuthGateError(err instanceof Error ? err.message : String(err));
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
    if (!isPhpApiEnabled && msgItem.status === 'Selesai') return;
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
        isEn ? 'Reply saved to MySQL.' : 'Balasan admin berhasil disimpan ke MySQL.'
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
      setNewTariffForm(INITIAL_NEW_TARIFF_FORM);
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
    return {
      totalSamples: samples.length,
      inProgressSamples: samples.filter((s) => s.status !== 'Selesai').length,
      newMessages: messages.filter((m) => m.status === 'Baru').length,
      totalTariffs: tariffs.length,
    };
  }, [samples, messages, tariffs]);

  if (isPhpApiEnabled && !activeAdminKey) {
    return (
      <AdminPhpAuthGate
        isEn={isEn}
        checkingPhpStatus={checkingPhpStatus}
        phpAuthStatus={phpAuthStatus}
        phpLoginMode={phpLoginMode}
        setPhpLoginMode={setPhpLoginMode}
        loginUsername={loginUsername}
        setLoginUsername={setLoginUsername}
        loginPassword={loginPassword}
        setLoginPassword={setLoginPassword}
        setupFullName={setupFullName}
        setSetupFullName={setSetupFullName}
        setupEmail={setupEmail}
        setSetupEmail={setSetupEmail}
        setupConfirmPassword={setupConfirmPassword}
        setSetupConfirmPassword={setSetupConfirmPassword}
        setupServerKey={setupServerKey}
        setSetupServerKey={setSetupServerKey}
        adminKeyInput={adminKeyInput}
        setAdminKeyInput={setAdminKeyInput}
        verifyingKey={verifyingKey}
        authGateError={authGateError}
        setAuthGateError={setAuthGateError}
        onAccountLogin={handlePhpAccountLogin}
        onFirstAdminSetup={handlePhpFirstAdminSetup}
        onUnlockByKey={handleUnlockPhpAdmin}
      />
    );
  }

  if (!isPhpApiEnabled && !authReady) {
    return (
      <AdminFirebaseAuthGate
        isEn={isEn}
        mode="loading"
        signingIn={signingIn}
        onSignIn={() => void signInWithGoogle()}
        onSignOut={() => void signOutUser()}
      />
    );
  }

  if (!isPhpApiEnabled && !user) {
    return (
      <AdminFirebaseAuthGate
        isEn={isEn}
        mode="signin"
        signingIn={signingIn}
        onSignIn={() => void signInWithGoogle()}
        onSignOut={() => void signOutUser()}
      />
    );
  }

  if (!isPhpApiEnabled && user && !isAdmin) {
    return (
      <AdminFirebaseAuthGate
        isEn={isEn}
        mode="restricted"
        userEmail={user.email}
        signingIn={signingIn}
        onSignIn={() => void signInWithGoogle()}
        onSignOut={() => void signOutUser()}
      />
    );
  }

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

        {activeTab === 'samples' && (
          <AdminSamplesPanel
            lang={lang}
            isEn={isEn}
            loadingData={loadingData}
            sampleSearch={sampleSearch}
            setSampleSearch={setSampleSearch}
            filteredSamples={filteredSamples}
            editingSampleCode={editingSampleCode}
            sampleDraft={sampleDraft}
            setSampleDraft={setSampleDraft}
            savingSampleCode={savingSampleCode}
            confirmDeleteSample={confirmDeleteSample}
            setConfirmDeleteSample={setConfirmDeleteSample}
            onStartEdit={startEditSample}
            onCancelEdit={() => {
              setEditingSampleCode(null);
              setSampleDraft(null);
            }}
            onSaveSample={(code) => void handleSaveSample(code)}
            onDeleteSample={(code) => void handleDeleteSample(code)}
          />
        )}

        {activeTab === 'messages' && (
          <AdminMessagesPanel
            lang={lang}
            isEn={isEn}
            isPhpApiEnabled={isPhpApiEnabled}
            loadingData={loadingData}
            messageFilter={messageFilter}
            setMessageFilter={setMessageFilter}
            filteredMessages={filteredMessages}
            savingMessageId={savingMessageId}
            confirmDeleteMessage={confirmDeleteMessage}
            setConfirmDeleteMessage={setConfirmDeleteMessage}
            replyingMessageId={replyingMessageId}
            setReplyingMessageId={setReplyingMessageId}
            replyDraft={replyDraft}
            setReplyDraft={setReplyDraft}
            replyStatusDraft={replyStatusDraft}
            setReplyStatusDraft={setReplyStatusDraft}
            onOpenReplyEditor={openReplyEditor}
            onSaveReply={(msgItem) => void handleSaveMessageReply(msgItem)}
            onUpdateStatus={(msgItem, next) => void handleUpdateMessageStatus(msgItem, next)}
            onDeleteMessage={(id) => void handleDeleteMessage(id)}
          />
        )}

        {activeTab === 'tariffs' && (
          <AdminTariffsPanel
            lang={lang}
            isEn={isEn}
            isPhpApiEnabled={isPhpApiEnabled}
            tariffSearch={tariffSearch}
            setTariffSearch={setTariffSearch}
            filteredTariffs={filteredTariffs}
            tariffDrafts={tariffDrafts}
            setTariffDrafts={setTariffDrafts}
            savingTariffId={savingTariffId}
            confirmDeleteTariff={confirmDeleteTariff}
            setConfirmDeleteTariff={setConfirmDeleteTariff}
            showAddTariff={showAddTariff}
            setShowAddTariff={setShowAddTariff}
            creatingTariff={creatingTariff}
            newTariffForm={newTariffForm}
            setNewTariffForm={setNewTariffForm}
            onCreateTariff={handleCreateTariff}
            onSaveTariff={(item) => void handleSaveTariff(item)}
            onDeleteTariff={(id) => void handleDeleteTariff(id)}
          />
        )}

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
