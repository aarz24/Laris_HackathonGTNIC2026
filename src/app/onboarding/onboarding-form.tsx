"use client";

import { useActionState, useState } from "react";
import { ArrowRight, LoaderCircle, ShieldCheck, Sparkles, Store } from "lucide-react";
import { CafeIllustration, LarisMark } from "@/components/laris-visuals";
import { LanguageSwitch, useLanguage } from "@/components/language";
import { signOutAction } from "@/app/login/actions";
import loginStyles from "@/app/login/login.module.css";
import { createWorkspaceAction, type OnboardingState } from "./actions";
import styles from "./onboarding.module.css";

export default function OnboardingForm({ email }: { email: string }) {
  const { lang, t } = useLanguage();
  const [state, action, pending] = useActionState<OnboardingState, FormData>(createWorkspaceAction, {});
  const [name, setName] = useState("");
  const [owner, setOwner] = useState(email.split("@")[0]);
  const [outlet, setOutlet] = useState<string>();
  const [kind, setKind] = useState("coffee");
  const [dayTarget, setDayTarget] = useState("1000000");
  const [starter, setStarter] = useState(false);
  return (
    <main className={loginStyles.page} id="main-content">
      <section className={loginStyles.brand} aria-label={t("Tentang Laris", "About Laris")}>
        <div className={loginStyles.brandTop}><LarisMark /><span>Laris</span></div>
        <div className={loginStyles.brandCopy}>
          <span className={loginStyles.pill}><Sparkles size={13} />{t("Satu workspace untuk usahamu", "One workspace for your business")}</span>
          <h2>{t("Bukan demo lagi.", "From the demo")}<br />{t("Ini ruang usaha", "to a workspace")}<br />{t("milikmu sendiri.", "of your own.")}</h2>
          <p>{t("Atur profil, pilih titik awal, lalu tambahkan menu dan bahan sesuai cara kerja bisnismu.", "Set up your profile, choose a starting point and add your own menu items and ingredients.")}</p>
        </div>
        <div className={loginStyles.illustration} aria-hidden="true"><CafeIllustration /></div>
        <ul className={loginStyles.trust}>
          <li><ShieldCheck size={15} />{t("Data terpisah per usaha", "Separate data for each business")}</li>
          <li><Store size={15} />{t("Siap untuk operasional harian", "Ready for daily operations")}</li>
        </ul>
      </section>
      <section className={loginStyles.panel}>
        <div className={`${loginStyles.card} ${styles.card}`}>
          <div className={loginStyles.cardTop}>
            <span className={styles.step}>{t("LANGKAH 1 DARI 1", "STEP 1 OF 1")}</span>
            <LanguageSwitch />
          </div>
          <h1>{t("Atur ruang usahamu", "Set up your workspace")}</h1>
          <p className={loginStyles.lead}>{t("Kamu bisa mengubah semua pengaturan ini nanti.", "You can change these settings later.")}</p>
          <form action={action} className={styles.form} noValidate>
            <label className={loginStyles.field}>
              <span>{t("Nama usaha", "Business name")}</span>
              <div className={loginStyles.inputWrap}><input name="name" value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={80} placeholder={t("Contoh: Kopi Pagi", "e.g. Kopi Pagi")} autoFocus /></div>
            </label>
            <div className={styles.twoColumns}>
              <label className={loginStyles.field}>
                <span>{t("Nama pemilik", "Owner’s name")}</span>
                <div className={loginStyles.inputWrap}><input name="owner" required minLength={2} maxLength={80} value={owner} onChange={(event) => setOwner(event.target.value)} /></div>
              </label>
              <label className={loginStyles.field}>
                <span>{t("Nama outlet", "Outlet name")}</span>
                <div className={loginStyles.inputWrap}><input name="outlet" required minLength={2} maxLength={80} value={outlet ?? t("Outlet utama", "Main outlet")} onChange={(event) => setOutlet(event.target.value)} /></div>
              </label>
            </div>
            <div className={styles.twoColumns}>
              <label className={loginStyles.field}>
                <span>{t("Jenis usaha", "Business type")}</span>
                <select className={styles.select} name="kind" value={kind} onChange={(event) => {
                  setKind(event.target.value);
                  setStarter(false);
                }}>
                  <option value="coffee">{t("Kedai kopi", "Coffee shop")}</option>
                  <option value="restaurant">{t("Restoran / rumah makan", "Restaurant")}</option>
                  <option value="bakery">{t("Toko roti", "Bakery")}</option>
                  <option value="bar">{t("Bar / kedai minuman", "Bar or drink shop")}</option>
                  <option value="other">{t("F&B lainnya", "Other F&B")}</option>
                </select>
              </label>
              <label className={loginStyles.field}>
                <span>{t("Target harian (Rp)", "Daily target (Rp)")}</span>
                <div className={loginStyles.inputWrap}><input name="dayTarget" type="number" min={1000} step={1000} value={dayTarget} onChange={(event) => setDayTarget(event.target.value)} required /></div>
              </label>
            </div>
            {kind === "coffee" ? (
              <label className={styles.choice}>
                <input type="checkbox" name="starter" checked={starter} onChange={(event) => setStarter(event.target.checked)} />
                <span>
                  <strong>{t("Mulai dari katalog + stok awal contoh (opsional)", "Start with a sample catalog and stock levels (optional)")}</strong>
                  <small>{t(
                    "8 bahan dan 9 menu, termasuk jumlah stok awal contoh. Periksa dan sesuaikan stok dengan hitungan fisik sebelum berjualan. Ini bukan pemindahan data demo. Biarkan tidak dicentang untuk mulai dari katalog kosong.",
                    "Includes 8 ingredients and 9 menu items with sample stock levels. Count your stock and update the quantities before selling. Your demo data stays separate. Leave this unchecked to start with an empty catalog.",
                  )}</small>
                </span>
              </label>
            ) : (
              <div className={styles.emptyNote}>
                <strong>{t("Mulai dengan katalog kosong.", "Start with an empty catalog.")}</strong>
                <span>{t("Setelah masuk, tambahkan bahan, menu, dan resep yang sesuai dengan usahamu.", "Once you’re in, add your ingredients, menu items and recipes.")}</span>
              </div>
            )}
            {state.error && <p className={loginStyles.error} role="alert">{state.error[lang]}</p>}
            <button className={loginStyles.submit} disabled={pending}>
              {pending ? <LoaderCircle size={16} className={loginStyles.spin} /> : <ArrowRight size={16} />}
              {pending ? t("Menyiapkan workspace...", "Setting up your workspace…") : t("Buat workspace", "Create workspace")}
            </button>
          </form>
          <div className={styles.account}>
            <span>{t("Masuk sebagai", "Signed in as")} {email}</span>
            <form action={signOutAction}><button type="submit">{t("Bukan akun ini? Keluar", "Wrong account? Sign out")}</button></form>
          </div>
        </div>
      </section>
    </main>
  );
}
