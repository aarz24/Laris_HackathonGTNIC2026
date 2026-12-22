"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ArrowRight, Check, Coffee, Gavel, LoaderCircle, LockKeyhole, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { CafeIllustration, LarisMark } from "@/components/laris-visuals";
import { LanguageSwitch, useLanguage } from "@/components/language";
import { judgeSignInAction, signInAction, type LoginState } from "./actions";
import styles from "./login.module.css";

export default function LoginForm({ initialError, cloudConfigured, demoAvailable }: { initialError?: LoginState["error"]; cloudConfigured: boolean; demoAvailable: boolean }) {
  const { lang, t } = useLanguage();
  const [state, signIn, signingIn] = useActionState<LoginState, FormData>(signInAction, { error: initialError });
  const [judgeState, judgeSignIn, judgePending] = useActionState<LoginState>(judgeSignInAction, {});
  const error = judgeState.error || state.error;
  const busy = signingIn || judgePending;

  return (
    <main className={`${styles.page} ${styles.loginPage}`} id="main-content">
      <section className={styles.brand} aria-label={t("Tentang Laris", "About Laris")}>
        <div className={styles.brandTop}><LarisMark /><span>Laris</span></div>
        <div className={styles.brandCopy}>
          <span className={styles.pill}><Sparkles size={13} />{t("Partner tumbuh UMKM", "Built for small businesses")}</span>
          <h2>{t("Ramai kedainya.", "A busy café.")}<br /><em>{t("Rapi kelolanya.", "A smooth shift.")}</em></h2>
          <p>{t("Dari pesanan pertama sampai laporan harian. Kasir, bahan, dan pelanggan tercatat dalam satu tempat.", "Track sales, ingredients and customers in one place, from the first order to the daily report.")}</p>
        </div>
        <div className={styles.illustration} aria-hidden="true">
          <div className={styles.cafeScene}>
            <span className={styles.sceneCaption}>{t("CERITA BESAR, DARI KEDAI KECIL", "BIG STORIES FROM SMALL CAFÉS")}</span>
            <CafeIllustration />
            <span className={styles.sceneNote}><span><Check size={16} /></span>{t("Pesanan, stok, laporan.", "Orders, stock, reports.")}<br />{t("Semuanya nyambung.", "All connected.")}</span>
          </div>
        </div>
        <ul className={styles.trust}>
          <li><ShieldCheck size={15} />{t("Data terpisah per usaha", "Separate data for each business")}</li>
          <li><LockKeyhole size={15} />{t("Akses sesuai peran tim", "Access by team role")}</li>
        </ul>
      </section>

      <section className={styles.panel}>
        <div className={styles.card}>
          <div className={styles.cardTop}>
            <span className={styles.entryEyebrow}>{t("USAHA TUMBUH, BARENG LARIS", "GROW WITH LARIS")}</span>
            <LanguageSwitch />
          </div>
          <h1>{t("Selamat datang.", "Welcome.")}</h1>
          <p className={styles.lead}>{t("Kedai siap dibuka. Mulai dari sini.", "Ready to open your café? Start here.")}</p>
          <div className={styles.demoEntry}>
            <div className={styles.demoHeading}><span className={styles.demoIcon}><Coffee size={20} /></span><h2>{t("Kenalan dulu dengan Laris", "Explore Laris")}</h2><span className={styles.demoBadge}>{t("Tanpa akun", "No account needed")}</span></div>
            <p>{t("Coba kasir, cek stok, dan lihat laporan di kedai contoh yang sudah siap.", "Try the register, check inventory and view reports in a sample café.")}</p>
            <Link className={`${styles.submit} ${styles.demoPrimary}`} href="/demo" aria-describedby="demo-entry-note">{t("Coba demo Kopi Senja", "Try the Kopi Senja demo")}<ArrowRight size={18} /></Link>
          </div>
          <p id="demo-entry-note" className={styles.demoNote}>{t("Data contoh hanya di browser ini, terpisah dari akun. Tur bisa diulang dan demo bisa dimulai ulang.", "Demo data stays in this browser, separate from your account. You can replay the tour or reset the demo anytime.")}</p>
          <div className={styles.divider}><span>{t("untuk usaha sendiri", "for your business")}</span></div>

          {!cloudConfigured ? (
            <>
              <h2 className={styles.accountHeading}>{t("Akun usaha", "Business account")}</h2>
              <p className={styles.notice} role="status">{t("Login dan penyimpanan cloud belum tersedia di lingkungan ini. Demo lokal tetap bisa dicoba tanpa akun.", "Sign-in and cloud storage are unavailable here. You can still try the local demo without an account.")}</p>
              <p className={styles.signup}><Link href="/register">{t("Lihat pendaftaran akun", "View registration")}</Link></p>
            </>
          ) : (
            <>
              <h2 className={styles.accountHeading}>{t("Masuk ke akun usaha", "Sign in to your business account")}</h2>
              <p className={styles.accountNote}>{t("Lanjutkan hari baikmu bersama tim.", "Pick up where your team left off.")}</p>
              <form action={signIn} noValidate>
                <label className={styles.field}>
                  <span>Email</span>
                  <div className={styles.inputWrap}><Mail size={16} /><input id="login-email" name="email" type="email" autoComplete="email" required defaultValue={state.email} placeholder={t("nama@usaha.id", "name@business.com")} /></div>
                </label>
                <label className={styles.field}>
                  <span>{t("Kata sandi", "Password")}</span>
                  <div className={styles.inputWrap}><LockKeyhole size={16} /><input id="login-password" name="password" type="password" autoComplete="current-password" required minLength={6} placeholder="••••••••" /></div>
                </label>
                <div className={styles.formMeta}><Link href="/forgot-password">{t("Lupa kata sandi?", "Forgot your password?")}</Link></div>
                {error && <p className={styles.error} role="alert">{error[lang]}</p>}
                <button id="login-submit" className={`${styles.submit} ${styles.accountSubmit}`} disabled={busy}>
                  {signingIn ? <LoaderCircle size={16} className={styles.spin} /> : null}{t("Masuk ke akun", "Sign in")}
                </button>
              </form>
              <p className={styles.signup}>{t("Belum punya akun?", "New to Laris?")} <Link href="/register">{t("Daftar dan buat workspace", "Create your workspace")}</Link></p>
              {demoAvailable && (
                <form action={judgeSignIn} className={styles.judgeSection}>
                  <button id="judge-login" className={styles.judge} disabled={busy} aria-describedby="judge-entry-note">
                    <span className={styles.judgeIcon}>{judgePending ? <LoaderCircle size={18} className={styles.spin} /> : <Gavel size={18} />}</span>
                    <span className={styles.judgeText}><strong>{t("Masuk sebagai Juri", "Sign in as a judge")}</strong><small>{t("Opsional · akun CLOUD bersama", "Optional · shared cloud account")}</small></span>
                    <ArrowRight size={17} />
                  </button>
                  <p id="judge-entry-note" className={styles.footnote}>{t("Perubahan tersimpan di workspace cloud bersama untuk penilaian. Gunakan data fiktif.", "This saves changes to a shared cloud workspace for judging. Use fictional data only.")}</p>
                </form>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}
