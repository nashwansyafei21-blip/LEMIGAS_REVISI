import React from 'react';
import { KeyRound, LogIn, LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';
import { PhpAuthStatus } from '../../utils/phpApiService';

interface AdminPhpAuthGateProps {
  isEn: boolean;
  checkingPhpStatus: boolean;
  phpAuthStatus: PhpAuthStatus | null;
  phpLoginMode: 'account' | 'key';
  setPhpLoginMode: (mode: 'account' | 'key') => void;
  loginUsername: string;
  setLoginUsername: (val: string) => void;
  loginPassword: string;
  setLoginPassword: (val: string) => void;
  setupFullName: string;
  setSetupFullName: (val: string) => void;
  setupEmail: string;
  setSetupEmail: (val: string) => void;
  setupConfirmPassword: string;
  setSetupConfirmPassword: (val: string) => void;
  setupServerKey: string;
  setSetupServerKey: (val: string) => void;
  adminKeyInput: string;
  setAdminKeyInput: (val: string) => void;
  verifyingKey: boolean;
  authGateError: string | null;
  setAuthGateError: (err: string | null) => void;
  onAccountLogin: (e: React.FormEvent) => void;
  onFirstAdminSetup: (e: React.FormEvent) => void;
  onUnlockByKey: (e: React.FormEvent) => void;
}

export const AdminPhpAuthGate: React.FC<AdminPhpAuthGateProps> = ({
  isEn,
  checkingPhpStatus,
  phpAuthStatus,
  phpLoginMode,
  setPhpLoginMode,
  loginUsername,
  setLoginUsername,
  loginPassword,
  setLoginPassword,
  setupFullName,
  setSetupFullName,
  setupEmail,
  setSetupEmail,
  setupConfirmPassword,
  setSetupConfirmPassword,
  setupServerKey,
  setSetupServerKey,
  adminKeyInput,
  setAdminKeyInput,
  verifyingKey,
  authGateError,
  setAuthGateError,
  onAccountLogin,
  onFirstAdminSetup,
  onUnlockByKey,
}) => {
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
                ? 'Authenticated via server-verified HttpOnly session cookie.'
                : 'Terlindungi sesi terverifikasi di server (cookie HttpOnly).'}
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
              <form onSubmit={onFirstAdminSetup} className="space-y-3.5">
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
              <form onSubmit={onAccountLogin} className="space-y-4">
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
              <form onSubmit={onUnlockByKey} className="space-y-4">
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
};

interface AdminFirebaseAuthGateProps {
  isEn: boolean;
  mode: 'loading' | 'signin' | 'restricted';
  userEmail?: string | null;
  signingIn: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const AdminFirebaseAuthGate: React.FC<AdminFirebaseAuthGateProps> = ({
  isEn,
  mode,
  userEmail,
  signingIn,
  onSignIn,
  onSignOut,
}) => {
  if (mode === 'loading') {
    return (
      <section className="py-16 px-4 text-center text-sm text-slate-600">
        {isEn ? 'Checking authentication session...' : 'Memeriksa sesi autentikasi...'}
      </section>
    );
  }

  if (mode === 'signin') {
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
              onClick={onSignIn}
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
            <span className="font-bold text-slate-900 break-all">{userEmail}</span>
          </p>
          <p className="text-xs text-slate-500">
            {isEn
              ? 'Please switch to the registered LEMIGAS administrator account to access this console.'
              : 'Silakan keluar dan masuk kembali menggunakan akun administrator yang terdaftar.'}
          </p>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full py-2.5 px-4 bg-neutral-900 hover:bg-neutral-800 text-[#FFE100] font-bold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{isEn ? 'Sign Out' : 'Keluar dari Akun Ini'}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
