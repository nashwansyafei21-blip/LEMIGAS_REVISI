import React, { useEffect, useState } from 'react';
import { 
  AlertTriangle, 
  ChevronDown, 
  ChevronUp, 
  Copy,
  ExternalLink, 
  FileText, 
  HelpCircle, 
  Mail, 
  MapPin, 
  MessageCircle, 
  Phone, 
  Search,
  Send, 
  ShieldAlert, 
  ShieldCheck 
} from 'lucide-react';
import { FAQ_LIST, LEMIGAS_INFO } from '../data/lemigasData';
import { FAQ_LIST_EN, LEMIGAS_INFO_EN } from '../data/lemigasDataEn';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import {
  SavedConsultationMessage,
  fetchUserMessages,
  submitConsultationMessage,
} from '../utils/firestoreService';
import {
  PhpMessageLookupResult,
  fetchPhpMessageByTicket,
  isPhpApiEnabled,
  submitPhpConsultationMessage,
} from '../utils/phpApiService';

export const PpidSection: React.FC = () => {
  const { lang } = useLanguage();
  const isEn = lang === 'EN';
  const faqSource = isEn ? FAQ_LIST_EN : FAQ_LIST;
  const infoData = isEn ? LEMIGAS_INFO_EN : LEMIGAS_INFO;

  const { user, authReady, isAdmin, signInWithGoogle, signingIn } = useAuth();

  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [feedbackName, setFeedbackName] = useState('');
  const [feedbackEmail, setFeedbackEmail] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [feedbackWebsite, setFeedbackWebsite] = useState('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [submittingMsg, setSubmittingMsg] = useState(false);
  const [savedMessages, setSavedMessages] = useState<SavedConsultationMessage[]>([]);
  const [lastTicketCode, setLastTicketCode] = useState('');
  const [ticketCopied, setTicketCopied] = useState(false);
  const [lookupTicket, setLookupTicket] = useState('');
  const [lookupEmail, setLookupEmail] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<PhpMessageLookupResult | null>(null);

  useEffect(() => {
    if (isPhpApiEnabled || !authReady || !user) {
      setSavedMessages([]);
      return;
    }
    let active = true;
    fetchUserMessages(user.uid, isAdmin)
      .then((list) => {
        if (active) setSavedMessages(list);
      })
      .catch((err) => {
        console.error('Failed to load messages:', err);
      });
    return () => {
      active = false;
    };
  }, [authReady, user, isAdmin]);

  const toggleFaq = (index: number) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isPhpApiEnabled) {
      setFeedbackError(null);
      setSubmittingMsg(true);
      try {
        const res = await submitPhpConsultationMessage({
          name: feedbackName,
          email: feedbackEmail,
          message: feedbackMsg,
          website: feedbackWebsite,
        });
        setSavedMessages((prev) => [
          {
            messageId: res.id,
            ownerId: 'mysql',
            name: feedbackName.trim(),
            email: feedbackEmail.trim(),
            message: feedbackMsg.trim(),
            status: res.status,
          },
          ...prev,
        ]);
        setLastTicketCode(res.ticketCode);
        setLookupTicket(res.ticketCode);
        setLookupEmail(feedbackEmail.trim());
        setTicketCopied(false);
        setFeedbackSubmitted(true);
        setFeedbackName('');
        setFeedbackEmail('');
        setFeedbackMsg('');
        setFeedbackWebsite('');
      } catch (err) {
        setFeedbackError(
          err instanceof Error
            ? err.message
            : isEn
              ? 'Failed to send message to MySQL.'
              : 'Gagal mengirim pesan ke MySQL.'
        );
      } finally {
        setSubmittingMsg(false);
      }
      return;
    }

    if (!user) {
      setFeedbackError(
        isEn
          ? 'Please sign in with Google before sending your message.'
          : 'Silakan masuk dengan Google terlebih dahulu sebelum mengirim pesan.'
      );
      return;
    }

    setFeedbackError(null);
    setSubmittingMsg(true);
    try {
      const saved = await submitConsultationMessage({
        name: feedbackName,
        email: feedbackEmail,
        message: feedbackMsg,
      });
      setSavedMessages((prev) => [saved, ...prev]);
      setFeedbackSubmitted(true);
      setTimeout(() => {
        setFeedbackSubmitted(false);
        setFeedbackName('');
        setFeedbackEmail('');
        setFeedbackMsg('');
      }, 3500);
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      if (code === 'INVALID_EMAIL') {
        setFeedbackError(isEn ? 'Please enter a valid email address.' : 'Masukkan alamat email yang valid.');
      } else if (code === 'MESSAGE_TOO_SHORT') {
        setFeedbackError(isEn ? 'Message must be at least 5 characters.' : 'Pesan minimal 5 karakter.');
      } else {
        setFeedbackError(isEn ? 'Failed to send message. Please try again.' : 'Gagal mengirim pesan. Silakan coba lagi.');
      }
    } finally {
      setSubmittingMsg(false);
    }
  };

  return (
    <section id="ppid-kontak-section" className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-16">
        {/* 1. PPID & Keterbukaan Informasi */}
        <div>
          <div className="text-center max-w-3xl mx-auto mb-10">
            <div className="inline-flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-amber-900 bg-amber-50 px-3.5 py-1 rounded-full mb-3 border border-amber-200">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
              <span>
                {isEn
                  ? 'Information and Documentation Management Officer (PPID)'
                  : 'Pejabat Pengelola Informasi dan Dokumentasi (PPID)'}
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-neutral-900 tracking-tight">
              {isEn ? 'Public Information & Complaint Services' : 'Layanan Informasi Publik & Pengaduan'}
            </h2>
            <p className="text-slate-600 text-xs sm:text-sm mt-2">
              {isEn
                ? 'In accordance with Law No. 14 of 2008 on Public Information Disclosure, LEMIGAS is committed to providing transparent and accessible information for the public.'
                : 'Sesuai amanat Undang-Undang No. 14 Tahun 2008 tentang Keterbukaan Informasi Publik, LEMIGAS berkomitmen memberikan kemudahan akses informasi bagi seluruh masyarakat.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 hover:border-amber-500 transition-colors">
              <div className="p-2.5 rounded-xl bg-[#FFE100] text-neutral-950 w-fit mb-4">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-900 text-base mb-2">
                {isEn ? 'Public Information Request' : 'Permohonan Informasi Publik'}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed mb-4">
                {isEn
                  ? 'Citizens and organizations may request public study data, BLU testing tariff regulations, or institutional performance reports.'
                  : 'Masyarakat dapat mengajukan permohonan data hasil kajian publik, regulasi tarif pengujian BLU, atau laporan kinerja balai.'}
              </p>
              <a
                href="https://ppid.esdm.go.id"
                target="_blank"
                rel="noreferrer"
                className="text-xs font-bold text-amber-800 hover:text-amber-600 flex items-center space-x-1"
              >
                <span>{isEn ? 'ESDM PPID Portal' : 'Portal PPID ESDM'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 hover:border-amber-500 transition-colors">
              <div className="p-2.5 rounded-xl bg-amber-100 text-amber-800 w-fit mb-4">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-900 text-base mb-2">SP4N LAPOR!</h3>
              <p className="text-xs text-slate-600 leading-relaxed mb-4">
                {isEn
                  ? 'Submit official public service aspirations and complaints, directly integrated with the Executive Office of the President and Ombudsman RI.'
                  : 'Sampaikan aspirasi dan keluhan pelayanan publik secara resmi, terintegrasi langsung dengan Kantor Staf Presiden dan Ombudsman RI.'}
              </p>
              <a
                href="https://www.lapor.go.id"
                target="_blank"
                rel="noreferrer"
                className="text-xs font-bold text-amber-800 hover:text-amber-600 flex items-center space-x-1"
              >
                <span>{isEn ? 'Submit Report on SP4N' : 'Kirim Laporan di SP4N'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 hover:border-amber-500 transition-colors">
              <div className="p-2.5 rounded-xl bg-neutral-900 text-[#FFE100] w-fit mb-4">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-900 text-base mb-2">Whistleblowing System (WBS)</h3>
              <p className="text-xs text-slate-600 leading-relaxed mb-4">
                {isEn
                  ? 'Confidential reporting channel for suspected corruption, bribery, gratification, or disciplinary violations with guaranteed whistleblower protection.'
                  : 'Saluran pelaporan dugaan tindak pidana korupsi, suap, gratifikasi, atau pelanggaran disiplin dengan jaminan kerahasiaan identitas pelapor.'}
              </p>
              <a
                href="https://wbs.esdm.go.id"
                target="_blank"
                rel="noreferrer"
                className="text-xs font-bold text-amber-800 hover:text-amber-600 flex items-center space-x-1"
              >
                <span>{isEn ? 'ESDM WBS Portal' : 'Portal WBS ESDM'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* 2. FAQ Interaktif */}
        <div className="bg-slate-50 p-6 sm:p-10 rounded-2xl border border-slate-200">
          <div className="max-w-3xl mb-8">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
              {isEn ? 'Frequently Asked Questions (FAQ)' : 'Pertanyaan yang Sering Diajukan (FAQ)'}
            </span>
            <h3 className="text-xl sm:text-2xl font-extrabold text-neutral-900 mt-1">
              {isEn ? 'PILT & Laboratory Service Information' : 'Informasi Pelayanan PILT & Laboratorium'}
            </h3>
          </div>

          <div className="space-y-3">
            {faqSource.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  className="bg-white rounded-xl border border-slate-200 overflow-hidden transition-all"
                >
                  <button
                    onClick={() => toggleFaq(idx)}
                    className="w-full text-left px-5 py-4 flex items-center justify-between text-xs sm:text-sm font-bold text-slate-800 hover:text-amber-800 transition-colors"
                  >
                    <span>{faq.q}</span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-amber-700 flex-shrink-0 ml-2" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0 ml-2" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Kontak Resmi & Form Pengaduan / Konsultasi */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Contact Info & Address */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
                {isEn ? 'Integrated Service Information Center (PILT)' : 'Pusat Informasi Layanan Terpadu (PILT)'}
              </span>
              <h3 className="text-2xl font-extrabold text-neutral-900 mt-1">
                {isEn ? 'Visit LEMIGAS Campus' : 'Kunjungi Kampus LEMIGAS'}
              </h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                {isEn
                  ? 'The sample receiving counter, laboratory technical consultation desk, and certificate collection counter are located in the Integrated Service Building.'
                  : 'Loket penerimaan sampel pengujian, konsultasi teknis laboratorium, dan pengambilan sertifikat hasil uji berada di Gedung Pelayanan Terpadu.'}
              </p>
            </div>

            <div className="space-y-3 text-xs text-slate-700">
              <div className="flex items-start space-x-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                <MapPin className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-slate-900 font-semibold mb-0.5">
                    {isEn ? 'Head Office Address:' : 'Alamat Kantor Pusat:'}
                  </strong>
                  <span>{infoData.address}</span>
                </div>
              </div>

              <div className="flex items-start space-x-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                <Phone className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-slate-900 font-semibold mb-0.5">
                    {isEn ? 'Phone & Call Center:' : 'Telepon & Call Center:'}
                  </strong>
                  <span>{infoData.phone} | PILT: {infoData.piltPhone} | ESDM 136</span>
                </div>
              </div>

              <a
                href={infoData.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start space-x-3 p-3.5 bg-amber-50 hover:bg-amber-100/80 rounded-xl border border-amber-300 transition-colors"
              >
                <MessageCircle className="w-5 h-5 text-amber-800 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-slate-900 font-semibold mb-0.5">
                    {isEn ? 'Official PILT LEMIGAS WhatsApp:' : 'WhatsApp Resmi PILT LEMIGAS:'}
                  </strong>
                  <span className="text-amber-900 font-bold">{infoData.whatsapp}</span>
                  <span className="block text-[11px] text-slate-600 mt-0.5">
                    {isEn ? 'Testing & calibration service consultation (Direct Chat ↗)' : 'Konsultasi layanan pengujian & kalibrasi (Chat Langsung ↗)'}
                  </span>
                </div>
              </a>

              <div className="flex items-start space-x-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                <Mail className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-slate-900 font-semibold mb-0.5">
                    {isEn ? 'Official Service Email:' : 'Email Resmi Layanan:'}
                  </strong>
                  <span>{infoData.piltEmail} / {infoData.email}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Message / Consultation Box */}
          <div className="lg:col-span-7 bg-slate-50 p-6 sm:p-8 rounded-2xl border border-slate-200">
            <h4 className="font-bold text-slate-900 text-base mb-1">
              {isEn ? 'Send Inquiry, Technical Consultation, or Message' : 'Kirim Pesan, Konsultasi Teknis, atau Pertanyaan'}
            </h4>
            <p className="text-xs text-slate-500 mb-6">
              {isEn
                ? 'The PILT LEMIGAS team will respond to your inquiry within 1 business day (24 hours).'
                : 'Tim PILT LEMIGAS akan merespons permohonan Anda dalam 1x24 jam kerja.'}
            </p>

            {feedbackSubmitted ? (
              <div className="p-6 bg-amber-50 border border-amber-300 rounded-xl text-center space-y-3">
                <ShieldCheck className="w-8 h-8 text-amber-700 mx-auto" />
                <h5 className="font-bold text-amber-950 text-sm">
                  {isEn ? 'Message Sent Successfully!' : 'Pesan Berhasil Terkirim!'}
                </h5>
                <p className="text-xs text-amber-800">
                  {isEn
                    ? 'Thank you for contacting LEMIGAS. Our service officer will respond within 1 business day.'
                    : 'Terima kasih telah menghubungi LEMIGAS. Petugas layanan kami akan segera menindaklanjuti pesan Anda.'}
                </p>
                {lastTicketCode && (
                  <div className="inline-flex flex-wrap items-center justify-center gap-2 bg-white border border-amber-300 rounded-lg px-3.5 py-2">
                    <span className="text-[11px] font-semibold text-slate-500">
                      {isEn ? 'Ticket Code:' : 'Kode Tiket:'}
                    </span>
                    <span className="font-mono text-sm font-extrabold text-neutral-900">
                      {lastTicketCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(lastTicketCode);
                        setTicketCopied(true);
                      }}
                      className="text-[11px] font-bold text-amber-800 hover:text-amber-950 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{ticketCopied ? (isEn ? 'Copied' : 'Tersalin') : (isEn ? 'Copy' : 'Salin')}</span>
                    </button>
                  </div>
                )}
                {lastTicketCode && (
                  <p className="text-[11px] text-amber-900/90">
                    {isEn
                      ? 'Save this ticket code to check the admin reply below using the same email address.'
                      : 'Simpan kode tiket ini untuk mengecek balasan admin di kotak "Cek Balasan Pesan" di bawah menggunakan email yang sama.'}
                  </p>
                )}
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setFeedbackSubmitted(false);
                      setLastTicketCode('');
                    }}
                    className="px-4 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-[#FFE100] text-xs font-bold cursor-pointer"
                  >
                    {isEn ? 'Send Another Message' : 'Kirim Pesan Lain'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={(e) => void handleFeedbackSubmit(e)} className="space-y-4">
                {!isPhpApiEnabled && !user && (
                  <div className="p-3 rounded-lg bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-700">
                      {isEn
                        ? 'Sign in with Google to submit and track your consultation messages.'
                        : 'Masuk dengan Google untuk mengirim dan melacak riwayat pesan Anda.'}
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

                {feedbackError && (
                  <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-[11px]">
                    {feedbackError}
                  </div>
                )}

                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="ppid-website-trap">Website</label>
                  <input
                    id="ppid-website-trap"
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={feedbackWebsite}
                    onChange={(e) => setFeedbackWebsite(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isEn ? 'Full Name / Organization *' : 'Nama Lengkap / Instansi *'}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={feedbackName}
                      onChange={(e) => setFeedbackName(e.target.value)}
                      placeholder={isEn ? 'Your Name or Company' : 'Nama Anda atau Perusahaan'}
                      className="w-full text-xs px-3 py-2.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isEn ? 'Active Email Address *' : 'Alamat Email Aktif *'}
                    </label>
                    <input
                      type="email"
                      required
                      maxLength={120}
                      value={feedbackEmail}
                      onChange={(e) => setFeedbackEmail(e.target.value)}
                      placeholder={isEn ? 'name@company.com' : 'nama@email.com'}
                      className="w-full text-xs px-3 py-2.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isEn ? 'Inquiry / Testing Consultation Topic *' : 'Isi Pertanyaan / Topik Konsultasi Uji *'}
                  </label>
                  <textarea
                    rows={4}
                    required
                    maxLength={1500}
                    value={feedbackMsg}
                    onChange={(e) => setFeedbackMsg(e.target.value)}
                    placeholder={
                      isEn
                        ? 'Describe your testing requirements, sample quantity, or other questions...'
                        : 'Tuliskan kebutuhan pengujian, jumlah sampel, atau pertanyaan lainnya...'
                    }
                    className="w-full text-xs px-3 py-2.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  ></textarea>
                </div>

                <button
                  type="submit"
                  disabled={submittingMsg || (!isPhpApiEnabled && !user)}
                  className="px-6 py-2.5 rounded-xl bg-[#FFE100] hover:bg-amber-400 disabled:opacity-50 text-neutral-950 font-bold text-xs shadow-md transition-colors flex items-center space-x-2 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {submittingMsg
                      ? isEn ? 'Sending...' : 'Mengirim...'
                      : isEn ? 'Send Message to PILT' : 'Kirim Pesan ke PILT'}
                  </span>
                </button>
              </form>
            )}

            {savedMessages.length > 0 && (
              <div className="mt-6 pt-5 border-t border-slate-200 space-y-2.5">
                <h5 className="text-xs font-extrabold text-neutral-900 uppercase tracking-wide">
                  {isEn ? 'Submitted Consultation History' : 'Riwayat Pesan Terkirim'} ({savedMessages.length})
                </h5>
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {savedMessages.map((msg) => (
                    <div
                      key={msg.messageId}
                      className="p-3 bg-white rounded-xl border border-slate-200 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 truncate">{msg.name}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 shrink-0">
                          {msg.status}
                        </span>
                      </div>
                      <p className="text-slate-600 line-clamp-2">{msg.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {isPhpApiEnabled && (
              <div className="mt-6 pt-5 border-t border-slate-200 space-y-3">
                <div>
                  <h5 className="text-xs font-extrabold text-neutral-900 uppercase tracking-wide flex items-center gap-1.5">
                    <Search className="w-3.5 h-3.5 text-amber-700" />
                    <span>{isEn ? 'Check Status & Admin Reply' : 'Cek Status & Balasan Pesan'}</span>
                  </h5>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {isEn
                      ? 'Enter the ticket code and the email address used when submitting your message.'
                      : 'Masukkan kode tiket dan alamat email yang sama saat Anda mengirim pesan.'}
                  </p>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setLookupError(null);
                    setLookupResult(null);
                    setLookupLoading(true);
                    try {
                      const data = await fetchPhpMessageByTicket(lookupTicket, lookupEmail);
                      setLookupResult(data);
                    } catch (err) {
                      setLookupError(
                        err instanceof Error ? err.message : 'Gagal memeriksa balasan pesan.'
                      );
                    } finally {
                      setLookupLoading(false);
                    }
                  }}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2"
                >
                  <input
                    type="text"
                    required
                    value={lookupTicket}
                    onChange={(e) => setLookupTicket(e.target.value.toUpperCase())}
                    placeholder="PPID-2026-1234"
                    className="sm:col-span-4 text-xs font-mono px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <input
                    type="email"
                    required
                    value={lookupEmail}
                    onChange={(e) => setLookupEmail(e.target.value)}
                    placeholder={isEn ? 'Your email address' : 'Email saat mengirim pesan'}
                    className="sm:col-span-5 text-xs px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <button
                    type="submit"
                    disabled={lookupLoading}
                    className="sm:col-span-3 px-3 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-60 text-[#FFE100] text-xs font-bold cursor-pointer"
                  >
                    {lookupLoading ? (isEn ? 'Checking...' : 'Mengecek...') : (isEn ? 'Check Reply' : 'Cek Balasan')}
                  </button>
                </form>

                {lookupError && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                    {lookupError}
                  </div>
                )}

                {lookupResult && (
                  <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-bold text-slate-900">
                        {lookupResult.ticketCode} • {lookupResult.senderName}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[11px]">
                        {lookupResult.status}
                      </span>
                    </div>
                    <p className="text-slate-600 bg-slate-50 border border-slate-100 rounded-lg p-2.5 whitespace-pre-wrap">
                      {lookupResult.messageBody}
                    </p>
                    {lookupResult.adminReply ? (
                      <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-emerald-900">
                          <span>
                            {isEn ? 'Official Reply' : 'Balasan Resmi LEMIGAS'}
                            {lookupResult.repliedBy ? ` • ${lookupResult.repliedBy}` : ''}
                          </span>
                          {lookupResult.repliedAt && (
                            <span className="font-normal text-emerald-700">
                              {lookupResult.repliedAt}
                            </span>
                          )}
                        </div>
                        <p className="text-emerald-950 whitespace-pre-wrap leading-relaxed">
                          {lookupResult.adminReply}
                        </p>
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-500 italic">
                        {isEn
                          ? 'Your message is queued for review. Please check back shortly.'
                          : 'Pesan Anda masih menunggu balasan resmi dari petugas PILT.'}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
