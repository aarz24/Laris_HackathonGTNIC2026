"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useState } from "react";
import { ArrowRight, ArrowUpRight, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { LarisMark } from "@/components/laris-visuals";
import { LanguageSwitch, useLanguage } from "@/components/language";
import { judgeSignInAction, signInAction, type LoginState } from "./actions";
import styles from "./login.module.css";

type LoginProps = {
  initialError?: LoginState["error"];
  cloudConfigured: boolean;
  demoAvailable: boolean;
};

export default function LoginForm({ initialError, cloudConfigured, demoAvailable }: LoginProps) {
  const { lang, t } = useLanguage();
  const [state, signIn, signingIn] = useActionState<LoginState, FormData>(signInAction, { error: initialError });
  const [judgeState, judgeSignIn, judgePending] = useActionState<LoginState>(judgeSignInAction, {});
  const [visible, setVisible] = useState(false);
  const busy = signingIn || judgePending;

  return (
    <main className={`${styles.page} ${styles.loginPage}`} id="main-content">
      <section className={styles.access} aria-labelledby="login-title">
        <div className={styles.identity}>
          <div className={styles.wordmark}><LarisMark />Laris</div>
          <LanguageSwitch />
        </div>

        <h1 id="login-title">{t("Masuk ke Laris", "Sign in to Laris")}</h1>
        {cloudConfigured ? (
          <>
            <form action={signIn} className={styles.credentials} noValidate>
              <div className={styles.control}>
                <label htmlFor="login-email">{t("Alamat email", "Email address")}</label>
                <div className={styles.inputWrap}>
                  <input id="login-email" name="email" type="email" autoComplete="email" required
                    defaultValue={state.email} placeholder={t("nama@contoh.id", "you@example.com")} />
                </div>
              </div>
              <div className={styles.control}>
                <div className={styles.passwordLabel}>
                  <label htmlFor="login-password">{t("Kata sandi", "Password")}</label>
                  <Link href="/forgot-password">{t("Lupa kata sandi?", "Forgot password?")}</Link>
                </div>
                <div className={styles.inputWrap}>
                  <input id="login-password" name="password" type={visible ? "text" : "password"}
                    autoComplete="current-password" required minLength={6} />
                  <button type="button" className={styles.reveal} aria-controls="login-password"
                    aria-label={visible ? t("Sembunyikan kata sandi", "Hide password") : t("Tampilkan kata sandi", "Show password")}
                    onClick={() => setVisible(shown => !shown)}>
                    {visible ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>
              {state.error && <p className={styles.error} role="alert">{state.error[lang]}</p>}
              <button id="login-submit" className={styles.submit} disabled={busy}>
                {signingIn ? <><LoaderCircle size={18} className={styles.spin} />{t("Sedang masuk…", "Signing in…")}</>
                  : <>{t("Masuk", "Sign in")}<ArrowRight size={18} /></>}
              </button>
            </form>
            <p className={styles.signup}>
              {t("Belum punya akun?", "New to Laris?")} <Link href="/register">{t("Buat akun", "Create an account")}</Link>
            </p>
            {demoAvailable && (
              <form action={judgeSignIn} className={styles.judgeSection}>
                <button id="judge-login" className={styles.judge} disabled={busy} aria-describedby="judge-entry-note">
                  {judgePending && <LoaderCircle size={16} className={styles.spin} />}
                  {t("Masuk sebagai juri", "Sign in as a judge")}
                </button>
                <p id="judge-entry-note">{t("Akun ini dipakai bersama. Gunakan data fiktif saja.", "Judges share this account. Use fictional data only.")}</p>
                {judgeState.error && <p className={styles.error} role="alert">{judgeState.error[lang]}</p>}
              </form>
            )}
          </>
        ) : (
          <>
            <p className={styles.notice} role="status">
              {t("Login dan penyimpanan cloud belum tersedia. Demo Kopi Senja tetap bisa dicoba.", "Sign-in and cloud storage are unavailable. You can still try the Kopi Senja demo.")}
            </p>
            <p className={styles.signup}><Link href="/register">{t("Lihat pendaftaran akun", "View registration")}</Link></p>
          </>
        )}
      </section>

      <Link href="/demo" className={styles.demo} aria-labelledby="demo-title" aria-describedby="demo-entry-note">
        <span className={styles.poster}>
          <Image src="/images/kopi-senja.webp" alt="" fill priority sizes="(max-width: 840px) 440px, 50vw" />
        </span>
        <span className={styles.caption}>
          <span>
            <strong id="demo-title">{t("Coba demo Kopi Senja", "Try the Kopi Senja demo")}</strong>
            <span id="demo-entry-note">{t("Tanpa akun. Data demo hanya tersimpan di browser ini.", "No account needed. Demo data stays in this browser.")}</span>
          </span>
          <ArrowUpRight size={24} aria-hidden="true" />
        </span>
      </Link>
    </main>
  );
}
