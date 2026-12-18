import React, { useEffect, useState } from 'react';
import { ExternalLink, FileSearch, Send, X } from 'lucide-react';
import { LEMIGAS_INFO } from '../data/lemigasData';

interface WhatsAppWidgetProps {
  lang?: 'ID' | 'EN';
  onOpenSampleTracker: () => void;
}

interface QuickTopic {
  id: string;
  labelId: string;
  labelEn: string;
  messageId: string;
  messageEn: string;
}

const QUICK_TOPICS: QuickTopic[] = [
  {
    id: 'pengujian',
    labelId: 'Permohonan Pengujian Baru',
    labelEn: 'New Testing Request',
    messageId:
      'Halo PILT LEMIGAS, saya ingin mengajukan permohonan pengujian sampel baru dan menanyakan prosedur pengiriman sampel.',
    messageEn:
      'Hello PILT LEMIGAS, I would like to submit a new sample testing request and inquire about sample delivery procedures.'
  },
  {
    id: 'status',
    labelId: 'Cek Status Sampel / SHU',
    labelEn: 'Check Sample / CoA Status',
    messageId:
      'Halo PILT LEMIGAS, mohon bantuannya untuk pengecekan progres pengujian dan status Sertifikat Hasil Uji (SHU) sampel kami.',
    messageEn:
      'Hello PILT LEMIGAS, I would like to check the testing progress and Certificate of Analysis (CoA) status of our sample.'
  },
  {
    id: 'tarif',
    labelId: 'Tarif BLU & Kalibrasi',
    labelEn: 'BLU Tariffs & Calibration',
    messageId:
      'Halo PILT LEMIGAS, saya ingin berkonsultasi mengenai rincian tarif pengujian BLU PMK 171/2018 dan jadwal layanan kalibrasi.',
    messageEn:
      'Hello PILT LEMIGAS, I would like to consult regarding BLU PMK 171/2018 testing tariff details and calibration service schedules.'
  },
  {
    id: 'lspro',
    labelId: 'Sertifikasi Pelumas (LSPro)',
    labelEn: 'Lubricant Certification (LSPro)',
    messageId:
      'Halo PILT LEMIGAS, saya ingin menanyakan persyaratan sertifikasi produk pelumas (NPT / SNI) melalui LSPro-031-IDN.',
    messageEn:
      'Hello PILT LEMIGAS, I would like to inquire about lubricant product certification requirements (NPT / SNI) via LSPro-031-IDN.'
  }
];

const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M16.004 3C8.832 3 3 8.832 3 16.004c0 2.293.599 4.533 1.737 6.506L3 29l6.655-1.706a12.95 12.95 0 0 0 6.349 1.653h.005C23.178 28.947 29 23.115 29 15.944 29 8.832 23.176 3 16.004 3Zm7.579 18.497c-.319.898-1.855 1.716-2.579 1.823-.66.098-1.495.139-2.411-.152-.556-.176-1.269-.411-2.182-.805-3.839-1.656-6.346-5.523-6.538-5.778-.191-.256-1.56-2.075-1.56-3.958s.987-2.809 1.337-3.192c.351-.383.765-.479 1.02-.479.256 0 .511.003.735.014.236.012.552-.09.863.658.319.766 1.084 2.648 1.18 2.839.096.191.16.415.032.671-.128.255-.192.415-.383.638-.191.224-.402.5-.575.671-.191.191-.391.399-.168.782.223.383.993 1.638 2.132 2.654 1.465 1.307 2.7 1.712 3.083 1.903.383.192.607.16.83-.096.224-.255.958-1.117 1.213-1.5.256-.383.511-.319.862-.191.351.127 2.234 1.053 2.617 1.245.383.191.638.287.734.447.096.16.096.925-.223 1.823Z" />
  </svg>
);

export const WhatsAppWidget: React.FC<WhatsAppWidgetProps> = ({
  lang = 'ID',
  onOpenSampleTracker
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedTopicId, setSelectedTopicId] = useState<string>('pengujian');
  const [message, setMessage] = useState<string>(QUICK_TOPICS[0].messageId);

  useEffect(() => {
    const activeTopic = QUICK_TOPICS.find((t) => t.id === selectedTopicId) || QUICK_TOPICS[0];
    setMessage(lang === 'EN' ? activeTopic.messageEn : activeTopic.messageId);
  }, [lang, selectedTopicId]);

  const handleSelectTopic = (topic: QuickTopic) => {
    setSelectedTopicId(topic.id);
    setMessage(lang === 'EN' ? topic.messageEn : topic.messageId);
  };

  const trimmedMessage = message.trim() || QUICK_TOPICS[0].messageId;
  const whatsappHref = `${LEMIGAS_INFO.whatsappUrl}?text=${encodeURIComponent(trimmedMessage)}`;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {/* Interactive Consultation Card */}
      {isOpen && (
        <div
          role="dialog"
          aria-label={lang === 'EN' ? 'PILT LEMIGAS WhatsApp Service' : 'Layanan WhatsApp PILT LEMIGAS'}
          className="mb-3 w-[calc(100vw-2.5rem)] sm:w-[360px] rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
        >
          {/* WhatsApp Header */}
          <div className="bg-neutral-900 text-white px-4 py-3.5 flex items-center justify-between border-b-2 border-[#FFE100]">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-[#FFE100] text-neutral-950 flex items-center justify-center flex-shrink-0 shadow-sm">
                <WhatsAppIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold leading-tight">
                  {lang === 'EN' ? 'PILT LEMIGAS WhatsApp' : 'WhatsApp PILT LEMIGAS'}
                </h3>
                <p className="text-[11px] text-[#FFE100] mt-0.5">
                  {LEMIGAS_INFO.whatsapp} &middot; 08.00–15.30 WIB
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-lg text-neutral-300 hover:text-white hover:bg-white/10 transition-colors"
              aria-label={lang === 'EN' ? 'Close WhatsApp panel' : 'Tutup panel WhatsApp'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Chat Surface */}
          <div className="p-4 bg-amber-50/50 space-y-3.5">
            {/* Official Greeting Bubble */}
            <div className="bg-white rounded-xl rounded-tl-none px-3.5 py-2.5 shadow-sm border border-amber-200/70 text-xs text-slate-700 leading-relaxed">
              <p className="font-bold text-amber-800 mb-1">
                {lang === 'EN'
                  ? 'Integrated Service Information Center (PILT)'
                  : 'Pusat Informasi Layanan Terpadu (PILT)'}
              </p>
              <p>
                {lang === 'EN'
                  ? 'Welcome to LEMIGAS Digital Service. Select a topic below or write your message to consult directly with our service desk.'
                  : 'Selamat datang di Layanan Digital LEMIGAS. Pilih topik di bawah atau tulis pertanyaan Anda untuk terhubung langsung dengan petugas PILT.'}
              </p>
            </div>

            {/* Quick Topic Buttons */}
            <div>
              <span className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                {lang === 'EN' ? 'Quick Topics' : 'Pilih Topik Layanan'}
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {QUICK_TOPICS.map((topic) => {
                  const isActive = selectedTopicId === topic.id;
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => handleSelectTopic(topic)}
                      className={`text-left text-[11px] font-semibold px-2.5 py-2 rounded-lg border transition-colors leading-snug ${
                        isActive
                          ? 'bg-neutral-900 text-[#FFE100] border-neutral-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-amber-500 hover:text-amber-800'
                      }`}
                    >
                      {lang === 'EN' ? topic.labelEn : topic.labelId}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Editable Message Input */}
            <div>
              <label
                htmlFor="wa-pilt-message"
                className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5"
              >
                {lang === 'EN' ? 'Message Preview' : 'Pesan Anda'}
              </label>
              <textarea
                id="wa-pilt-message"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  lang === 'EN'
                    ? 'Write your inquiry, sample code, or company name...'
                    : 'Tuliskan pertanyaan, kode sampel, atau nama instansi...'
                }
                className="w-full text-xs text-slate-800 bg-white border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"
              />
            </div>

            {/* Primary WhatsApp Launch Link */}
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center space-x-2 bg-[#FFE100] hover:bg-amber-400 text-neutral-950 font-bold text-xs py-2.5 px-4 rounded-xl shadow-md transition-colors border border-amber-400/50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {lang === 'EN' ? 'Send via WhatsApp' : 'Kirim Pesan via WhatsApp'}
              </span>
              <ExternalLink className="w-3 h-3 opacity-85" />
            </a>

            {/* Secondary Shortcut to Sample Tracker */}
            <div className="pt-1 border-t border-amber-200/70 flex items-center justify-between text-[11px]">
              <span className="text-slate-600">
                {lang === 'EN' ? 'Need instant tracking?' : 'Cek progres mandiri?'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenSampleTracker();
                }}
                className="inline-flex items-center space-x-1 font-bold text-amber-800 hover:underline"
              >
                <FileSearch className="w-3.5 h-3.5" />
                <span>{lang === 'EN' ? 'PILT Tracker' : 'Lacak Sampel PILT'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating WhatsApp Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={lang === 'EN' ? 'Open LEMIGAS WhatsApp Service' : 'Buka Layanan WhatsApp LEMIGAS'}
        className="flex items-center space-x-2.5 bg-[#FFE100] hover:bg-amber-400 text-neutral-950 font-extrabold text-xs sm:text-sm px-3.5 sm:px-4 py-3 rounded-full shadow-xl border border-neutral-900/15 transition-all hover:scale-[1.03]"
      >
        {isOpen ? (
          <X className="w-5 h-5" />
        ) : (
          <WhatsAppIcon className="w-5 h-5" />
        )}
        <span className="hidden sm:inline">
          {isOpen
            ? lang === 'EN'
              ? 'Close Chat'
              : 'Tutup'
            : lang === 'EN'
              ? 'WhatsApp PILT'
              : 'WhatsApp PILT'}
        </span>
      </button>
    </div>
  );
};
