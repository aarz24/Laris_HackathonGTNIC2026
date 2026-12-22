"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ArrowLeft, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { requestPasswordResetAction, updatePasswordAction, type LoginState } from "@/app/login/actions";
import { LanguageSwitch, useLanguage } from "@/components/language";
import styles from "@/app/login/login.module.css";

function RecoveryHeader() {
  return (
    <div className={styles.cardTop}>
      <span className={styles.entryEyebrow}>LARIS</span>
      <LanguageSwitch />
    </div>
  );
}

export function ForgotPasswordForm() {
  const { lang, t } = useLanguage();
  const [state, action, pending] = useActionState<LoginState, FormData>(requestPasswordResetAction, {});
  return (
    <main className={styles.simplePage} id="main-content">
      <section className={styles.card}>
        <RecoveryHeader />
        <h1>{t("Pulihkan akunmu", "Recover your account")}</h1>
        <p className={styles.lead}>{t("Masukkan email akunmu. Kami akan mengirim tautan untuk membuat kata sandi baru.", "Enter your account email and we’ll send you a link to reset your password.")}</p>
        <form action={action} noValidate>
          <label className={styles.field}>
            <span>Email</span>
            <div className={styles.inputWrap}><Mail size={16} /><input name="email" type="email" autoComplete="email" required defaultValue={state.email} placeholder={t("nama@usaha.id", "name@business.com")} autoFocus /></div>
          </label>
          {state.error && <p className={styles.error} role="alert">{state.error[lang]}</p>}
          {state.notice && <p className={styles.notice} role="status">{state.notice[lang]}</p>}
          <button className={styles.submit} disabled={pending || Boolean(state.notice)}>
            {pending && <LoaderCircle size={16} className={styles.spin} />}{t("Kirim tautan pemulihan", "Send recovery link")}
          </button>
        </form>
        <p className={styles.footnote}><Link href="/login"><ArrowLeft size={13} />{t("Kembali ke halaman masuk", "Back to sign in")}</Link></p>
      </section>
    </main>
  );
}

export function ResetPasswordForm() {
  const { lang, t } = useLanguage();
  const [state, action, pending] = useActionState<LoginState, FormData>(updatePasswordAction, {});
  return (
    <main className={styles.simplePage} id="main-content">
      <section className={styles.card}>
        <RecoveryHeader />
        <h1>{t("Buat kata sandi baru", "Set a new password")}</h1>
        <p className={styles.lead}>{t("Gunakan minimal 8 karakter. Setelah disimpan, kamu akan langsung masuk ke workspace.", "Use at least 8 characters. Once you save your password, you’ll go straight to your workspace.")}</p>
        <form action={action} noValidate>
          <label className={styles.field}>
            <span>{t("Kata sandi baru", "New password")}</span>
            <div className={styles.inputWrap}><LockKeyhole size={16} /><input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} autoFocus /></div>
          </label>
          <label className={styles.field}>
            <span>{t("Ulangi kata sandi baru", "Confirm new password")}</span>
            <div className={styles.inputWrap}><LockKeyhole size={16} /><input name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={72} /></div>
          </label>
          {state.error && <p className={styles.error} role="alert">{state.error[lang]}</p>}
          <button className={styles.submit} disabled={pending}>{pending && <LoaderCircle size={16} className={styles.spin} />}{t("Simpan kata sandi", "Save password")}</button>
        </form>
        <p className={styles.footnote}><Link href="/forgot-password">{t("Tautan tidak berfungsi? Minta tautan baru", "Link expired? Request a new one")}</Link></p>
      </section>
    </main>
  );
}
