"use client";

import Link from "next/link";
import { useActionState } from "react";
import { LoaderCircle, LockKeyhole, Mail, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { LanguageSwitch, useLanguage } from "@/components/language";
import { CafeIllustration, LarisMark } from "@/components/laris-visuals";
import { signUpAction, type LoginState } from "@/app/login/actions";
import styles from "@/app/login/login.module.css";

export default function RegisterForm() {
  const { lang, t } = useLanguage();
  const [state, action, pending] = useActionState<LoginState, FormData>(signUpAction, {});
  return (
    <main className={styles.page} id="main-content">
      <section className={styles.brand} aria-label={t("Tentang Laris", "About Laris")}>
        <div className={styles.brandTop}><LarisMark /><span>Laris</span></div>
        <div className={styles.brandCopy}>
          <span className={styles.pill}><Sparkles size={13} />{t("Mulai kelola dengan lebih tenang", "Simplify your daily routine")}</span>
          <h2>{t("Usahamu punya", "Run your business")}<br />{t("cara kerja sendiri.", "your way.")}<br />{t("Laris menyesuaikan.", "Laris adapts to you.")}</h2>
          <p>{t("Buat akun, atur katalog sendiri, dan simpan operasional harian dengan aman di cloud.", "Create an account, set up your catalog and store your daily records securely in the cloud.")}</p>
        </div>
        <div className={styles.illustration} aria-hidden="true"><CafeIllustration /></div>
        <ul className={styles.trust}>
          <li><ShieldCheck size={15} />{t("Akses berbasis peran", "Role-based access")}</li>
          <li><LockKeyhole size={15} />{t("Data tiap usaha terisolasi", "Separate data for each business")}</li>
        </ul>
      </section>
      <section className={styles.panel}><div className={styles.card}>
        <div className={styles.cardTop}>
          <span className={styles.entryEyebrow}>{t("GRATIS MEMULAI", "FREE TO START")}</span>
          <LanguageSwitch />
        </div>
        <h1>{t("Buat akun Laris", "Create a Laris account")}</h1>
        <p className={styles.lead}>{t("Setelah daftar, kamu akan mengatur workspace usahamu.", "After you sign up, you’ll set up a workspace for your business.")}</p>
        <form action={action} noValidate>
          <label className={styles.field}>
            <span>{t("Nama lengkap", "Full name")}</span>
            <div className={styles.inputWrap}><UserRound size={16} /><input name="name" autoComplete="name" required minLength={2} maxLength={80} placeholder={t("Nama pemilik", "Owner’s name")} /></div>
          </label>
          <label className={styles.field}>
            <span>Email</span>
            <div className={styles.inputWrap}><Mail size={16} /><input name="email" type="email" autoComplete="email" required defaultValue={state.email} placeholder={t("nama@usaha.id", "name@business.com")} /></div>
          </label>
          <label className={styles.field}>
            <span>{t("Kata sandi", "Password")}</span>
            <div className={styles.inputWrap}><LockKeyhole size={16} /><input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} placeholder={t("Minimal 8 karakter", "At least 8 characters")} /></div>
          </label>
          <label className={styles.field}>
            <span>{t("Ulangi kata sandi", "Confirm password")}</span>
            <div className={styles.inputWrap}><LockKeyhole size={16} /><input name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={72} /></div>
          </label>
          {state.error && <p className={styles.error} role="alert">{state.error[lang]}</p>}
          {state.notice && <p className={styles.notice} role="status">{state.notice[lang]}</p>}
          <button className={styles.submit} disabled={pending}>{pending && <LoaderCircle size={16} className={styles.spin} />}{t("Buat akun", "Create account")}</button>
        </form>
        <p className={styles.footnote}>{t("Sudah punya akun?", "Already have an account?")} <Link href="/login">{t("Masuk di sini", "Sign in")}</Link></p>
      </div></section>
    </main>
  );
}
