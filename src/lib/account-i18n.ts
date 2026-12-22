// Keep both versions in form state so switching language updates an existing
// error or success message without submitting the form again.
export type AccountMessage = { id: string; en: string };

export const accountMessages = {
  noBusiness: {
    id: "Akun ini belum terhubung ke usaha mana pun. Hubungi pemilik usaha untuk diundang.",
    en: "This account has no workspace yet. Ask the business owner for an invitation.",
  },
  invalidLink: {
    id: "Tautan masuk atau pemulihan tidak valid atau sudah kedaluwarsa. Silakan masuk atau minta tautan baru.",
    en: "This sign-in or recovery link is invalid or has expired. Sign in or request a new link.",
  },
  expiredLink: {
    id: "Tautan pemulihan sudah kedaluwarsa. Minta tautan baru.",
    en: "This recovery link has expired. Request a new one.",
  },
  confirmEmail: {
    id: "Akun dibuat. Buka tautan konfirmasi di emailmu untuk melanjutkan ke pengaturan usaha.",
    en: "Account created. Open the confirmation link in your email to set up your business.",
  },
  resetRequested: {
    id: "Jika email terdaftar, tautan pemulihan akan dikirim. Periksa kotak masuk dan folder spam.",
    en: "If this email is registered, we’ll send a recovery link. Check your inbox and spam folder.",
  },
  invalidCredentials: { id: "Email atau kata sandi salah.", en: "Incorrect email or password." },
  unconfirmed: { id: "Email belum dikonfirmasi. Cek kotak masukmu.", en: "Check your inbox to confirm your email." },
  rateLimit: {
    id: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.",
    en: "Too many attempts. Wait a moment and try again.",
  },
  weakPassword: {
    id: "Kata sandi belum memenuhi syarat keamanan.",
    en: "Choose a stronger password to meet the security requirements.",
  },
  samePassword: {
    id: "Gunakan kata sandi yang berbeda dari sebelumnya.",
    en: "Choose a password different from your current one.",
  },
  network: {
    id: "Tidak bisa terhubung ke server. Periksa koneksi internet.",
    en: "Couldn’t reach the server. Check your internet connection.",
  },
  unavailable: { id: "Supabase belum dikonfigurasi.", en: "Supabase hasn’t been configured." },
  demoUnavailable: { id: "Login demo tidak tersedia.", en: "Demo sign-in is unavailable." },
  authFailed: {
    id: "Permintaan akun gagal. Coba lagi nanti.",
    en: "We couldn’t complete your account request. Please try again later.",
  },
  workspaceFailed: {
    id: "Workspace belum bisa dibuat. Periksa data usaha dan coba lagi.",
    en: "We couldn’t create your workspace. Check your business details and try again.",
  },
} satisfies Record<string, AccountMessage>;

const validationMessages = {
  email: { id: "Format email belum benar.", en: "Enter a valid email address." },
  loginPassword: { id: "Kata sandi minimal 6 karakter.", en: "Enter at least 6 characters for your password." },
  newPassword: { id: "Kata sandi minimal 8 karakter.", en: "Use at least 8 characters for your password." },
  longPassword: { id: "Kata sandi maksimal 72 karakter.", en: "Use at most 72 characters for your password." },
  passwordMismatch: { id: "Konfirmasi kata sandi tidak sama.", en: "The passwords don’t match." },
  name: { id: "Nama minimal 2 karakter.", en: "Enter at least 2 characters for your name." },
  business: { id: "Nama usaha minimal 2 karakter.", en: "Enter at least 2 characters for the business name." },
  owner: { id: "Nama pemilik minimal 2 karakter.", en: "Enter at least 2 characters for the owner’s name." },
  outlet: { id: "Nama outlet minimal 2 karakter.", en: "Enter at least 2 characters for the outlet name." },
  target: { id: "Target harian minimal Rp1.000.", en: "The daily target must be at least Rp1,000." },
  targetStep: { id: "Masukkan target harian dalam kelipatan Rp1.000.", en: "Enter a daily target in multiples of Rp1,000." },
  targetMax: { id: "Target harian maksimal Rp1 triliun.", en: "The daily target cannot exceed Rp1 trillion." },
  invalid: { id: "Periksa kembali isian formulir.", en: "Please check the information in the form." },
} satisfies Record<string, AccountMessage>;

export function validationMessage(code?: string): AccountMessage {
  return code && Object.hasOwn(validationMessages, code)
    ? validationMessages[code as keyof typeof validationMessages]
    : validationMessages.invalid;
}
