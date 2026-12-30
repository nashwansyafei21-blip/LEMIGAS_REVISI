import React from 'react';
import {
  Download,
  FileSpreadsheet,
  Lock,
  Mail,
  Reply,
  Save,
  Trash2,
} from 'lucide-react';
import { exportMessagesCsv, exportMessagesPdf } from '../../utils/exportReports';
import {
  MESSAGE_STATUS_OPTIONS,
  MessageStatus,
  UnifiedMessage,
  buildMailtoReplyHref,
  messageStatusBadge,
} from './adminTypes';

interface AdminMessagesPanelProps {
  lang: 'ID' | 'EN';
  isEn: boolean;
  isPhpApiEnabled: boolean;
  loadingData: boolean;
  messageFilter: 'all' | MessageStatus;
  setMessageFilter: (filter: 'all' | MessageStatus) => void;
  filteredMessages: UnifiedMessage[];
  savingMessageId: string | null;
  confirmDeleteMessage: string | null;
  setConfirmDeleteMessage: (id: string | null) => void;
  replyingMessageId: string | null;
  setReplyingMessageId: (id: string | null) => void;
  replyDraft: string;
  setReplyDraft: (val: string) => void;
  replyStatusDraft: MessageStatus;
  setReplyStatusDraft: (status: MessageStatus) => void;
  onOpenReplyEditor: (msgItem: UnifiedMessage) => void;
  onSaveReply: (msgItem: UnifiedMessage) => void;
  onUpdateStatus: (msgItem: UnifiedMessage, nextStatus: MessageStatus) => void;
  onDeleteMessage: (messageId: string) => void;
}

export const AdminMessagesPanel: React.FC<AdminMessagesPanelProps> = ({
  lang,
  isEn,
  isPhpApiEnabled,
  loadingData,
  messageFilter,
  setMessageFilter,
  filteredMessages,
  savingMessageId,
  confirmDeleteMessage,
  setConfirmDeleteMessage,
  replyingMessageId,
  setReplyingMessageId,
  replyDraft,
  setReplyDraft,
  replyStatusDraft,
  setReplyStatusDraft,
  onOpenReplyEditor,
  onSaveReply,
  onUpdateStatus,
  onDeleteMessage,
}) => {
  return (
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
            {isEn ? `${filteredMessages.length} messages` : `${filteredMessages.length} pesan`}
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
                          isReplying ? setReplyingMessageId(null) : onOpenReplyEditor(msgItem)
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
                      onChange={(e) => onUpdateStatus(msgItem, e.target.value as MessageStatus)}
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
                          onClick={() => onDeleteMessage(msgItem.id)}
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
                        <span className="font-normal text-emerald-700">{msgItem.repliedAt}</span>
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
                        {isEn
                          ? 'Write Official Reply (Saved to MySQL)'
                          : 'Tulis Balasan Resmi (Tersimpan di MySQL)'}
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
                        onClick={() => onSaveReply(msgItem)}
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
  );
};
