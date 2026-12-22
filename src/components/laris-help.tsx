"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, BookOpen, Check, ChevronLeft, ChevronRight, CircleHelp, MapPin, Play, Search, ShieldCheck, X } from "lucide-react";
import { findGuideFeatures, localizeGuide, type GuideFeature, type View } from "@/lib/laris-guide";
import { useLanguage } from "./language";
import styles from "./laris-help.module.css";

export function WelcomeGuide({ storageKey, mode, onStart, onHelp, compact }: { storageKey: string; mode: "local" | "cloud"; onStart: () => void; onHelp: () => void; compact?: boolean }) {
  const { t } = useLanguage();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    try { setVisible(localStorage.getItem(storageKey) !== "seen"); }
    catch { setVisible(true); }
  }, [storageKey]);

  function dismiss() {
    setVisible(false);
    try { localStorage.setItem(storageKey, "seen"); } catch { /* The optional welcome can still be dismissed for this session. */ }
  }

  if (!visible) return null;
  if (compact) return <span className={styles.quickTour}>
    <button type="button" onClick={() => { dismiss(); onStart(); }}><Play size={13}/>{t("Mulai tur singkat", "Start quick tour")}</button>
    <button type="button" aria-label={t("Lewati pengenalan", "Skip introduction")} title={t("Nanti saja, buka lagi lewat Bantuan", "Open later in Help & guides")} onClick={dismiss}><X size={14}/></button>
  </span>;
  return <section className={styles.welcome} aria-labelledby="welcome-guide-title">
    <span className={styles.welcomeIcon}><BookOpen size={23}/></span>
    <div className={styles.welcomeCopy}>
      <span className={styles.eyebrow}>{t("BARU DI LARIS?", "NEW TO LARIS?")}</span>
      <h2 id="welcome-guide-title">{mode === "local"
        ? t("Coba satu pesanan, kenali alurnya.", "Follow an order from start to finish.")
        : t("Kenalan sebentar, lebih lancar bekerja.", "Get to know your workspace.")}</h2>
      <p>{mode === "local"
        ? t("Tur 6 langkah: kasir, stok, pelanggan, hingga laporan. Hanya melihat, tanpa checkout. Ulangi kapan saja lewat Bantuan.",
          "Explore the register, inventory, customers and reports in six steps. No checkout required. Replay the tour anytime in Help & guides.")
        : t("Kenali fitur sesuai peranmu, tanpa mengubah data. Owner mulai dari bahan dan menu. Bisa dilewati dan diulang lewat Bantuan.",
          "See the tools for your role without changing data. Owners start with ingredients and menu items. Skip or replay the tour anytime in Help & guides.")}</p>
      <div className={styles.actions}>
        <button className="button primary" onClick={() => { dismiss(); onStart(); }}><Play size={15}/>{t("Mulai tur singkat", "Start quick tour")}</button>
        <button className="button secondary" onClick={() => { dismiss(); onHelp(); }}><Search size={15}/>{t("Cari fitur dulu", "Find a feature")}</button>
      </div>
    </div>
    <button className="icon-button" aria-label={t("Lewati pengenalan", "Skip introduction")} title={t("Nanti saja, buka lagi lewat Bantuan", "Open later in Help & guides")} onClick={dismiss}><X size={18}/></button>
  </section>;
}

export function HelpCenter({ view, mode, onOpen, onTour }: {
  view: View;
  mode: "local" | "cloud";
  onOpen: (feature: GuideFeature) => void;
  onTour: (features?: GuideFeature[]) => void;
}) {
  const { lang, t } = useLanguage();
  const [query, setQuery] = useState("");
  const [currentPageOnly, setCurrentPageOnly] = useState(false);
  const results = findGuideFeatures(query).filter(feature => !currentPageOnly || feature.view === view);

  return <div className={styles.help}>
    <div className={styles.finder}>
    <label className={`search-input ${styles.search}`}>
      <Search size={18}/><input autoFocus aria-label={t("Cari panduan fitur", "Search feature guides")} value={query} onChange={event => setQuery(event.target.value)} placeholder={t("Cari panduan: struk, stok, atau tim...", "Search receipts, stock or team…")}/>
      {query && <button className="icon-button" aria-label={t("Hapus pencarian panduan", "Clear guide search")} onClick={() => setQuery("")}><X size={16}/></button>}
    </label>
    <div className={styles.filters}>
      <div className={styles.actions}>
        <button className={currentPageOnly ? "button secondary small" : "button primary small"} aria-pressed={!currentPageOnly} onClick={() => setCurrentPageOnly(false)}>{t("Semua fitur", "All features")}</button>
        <button className={currentPageOnly ? "button primary small" : "button secondary small"} aria-pressed={currentPageOnly} onClick={() => setCurrentPageOnly(true)}>{t("Halaman ini", "This page")}</button>
      </div>
      <span role="status">{results.length} {t("panduan", results.length === 1 ? "guide" : "guides")}</span>
    </div>
    </div>
    <div className={styles.helpContent}>
    <div className={styles.tourIntro}>
      <span className={styles.welcomeIcon}><Play size={21}/></span>
      <div className={styles.tourIntroCopy}>
        <span className={styles.eyebrow}>{t("JELAJAHI LARIS", "EXPLORE LARIS")}</span>
        <h3>{mode === "local"
          ? t("Dari pesanan ke laporan, dalam 6 langkah", "From order to report in six steps")
          : t("Belajar sambil melihat langsung", "See how the tools work")}</h3>
        <p>{mode === "local"
          ? t("Kenali alur kasir, stok, pelanggan, dan laporan tanpa perlu checkout.", "Explore the register, inventory, customers and reports without checking out.")
          : t("Tur sesuai peranmu. Owner mulai dari bahan dan menu, lalu penjualan dan laporan.", "The tour follows your role. Owners start with ingredients and menu items, then cover sales and reports.")}</p>
      </div>
      <button className="button primary" onClick={() => onTour()}><Play size={14}/>{t("Mulai / ulangi tur", "Start or replay tour")}</button>
      <p className={styles.tourReassurance}><ShieldCheck size={15}/>{t("Tidak ada data yang diubah selama tur.", "The tour leaves your data unchanged.")}</p>
    </div>
    <div className={styles.library}>
    <div className={styles.libraryHeading}><h3>{t("Panduan fitur", "Feature guides")}</h3><p>{t("Pilih topik, ikuti langkahnya.", "Choose a topic and follow the steps.")}</p></div>
    <div className={styles.articles}>
      {results.map(original => {
        const feature = localizeGuide(original, lang);
        return <details key={feature.id} className={styles.article}>
          <summary><span className={styles.articleIcon}><BookOpen size={18}/></span><span><strong>{feature.title}</strong><small>{feature.location}</small></span><ChevronRight size={17} className={styles.chevron}/></summary>
          <div className={styles.articleBody}>
            <p>{feature.description}</p>
            {feature.access && <p className={styles.access}><ShieldCheck size={14}/>{feature.access}</p>}
            <ol>{feature.steps.map(step => <li key={step}>{step}</li>)}</ol>
            {feature.note && <p className={styles.note}><strong>{t("Perlu diketahui", "Good to know")}</strong>{feature.note}</p>}
            <div className={styles.actions}>
              <button className="button primary small" onClick={() => onOpen(original)}>{t("Buka fitur", "Open feature")}<ArrowRight size={15}/></button>
              <button className="button secondary small" onClick={() => onTour([original])}><MapPin size={15}/>{t("Tunjukkan letaknya", "Show me where")}</button>
            </div>
          </div>
        </details>;
      })}
      {!results.length && <div className={styles.noResults}>
        <Search size={25}/><h3>{t("Belum ketemu?", "No matches yet?")}</h3>
        <p>{t("Coba kata singkat seperti “pajak”, “struk”, atau “bahan”.", "Try a short term like “tax”, “receipt” or “ingredient”.")}</p>
        <button className="button secondary" onClick={() => { setQuery(""); setCurrentPageOnly(false); }}>{t("Lihat semua panduan", "View all guides")}</button>
      </div>}
    </div>
    <p className={styles.footer}><CircleHelp size={15}/><span>
      {t("Bantuan selalu ada di kanan atas. Tekan", "Find Help & guides at the top right. Press")} <kbd>?</kbd> {t("untuk panduan atau", "for guides or")} <kbd>Ctrl/⌘ K</kbd> {t("untuk pencarian.", "to search.")}
    </span></p>
    <p className={styles.storageNote}>{mode === "local"
      ? t("Demo: data fiktif hanya di browser ini, tidak dipindahkan ke akun. Mulai ulang demo di bagian atas mengembalikan data contoh dan pengenalan.",
        "Sample data stays in this browser when you create an account. Use Reset demo at the top to restore the sample data and welcome message.")
      : t("Cloud: data operasional tersimpan di workspace Supabase sesuai akses tim.",
        "Your Supabase workspace stores your business data and controls team access.")} {t("Preferensi pengenalan disimpan di browser ini, bukan disinkronkan antarperangkat.", "Your welcome preferences apply only to this browser.")}</p>
    </div>
    </div>
  </div>;
}

export function GuidedTour({ features, onNavigate, onClose }: {
  features: GuideFeature[];
  onNavigate: (view: View) => void;
  onClose: (completed: boolean) => void;
}) {
  const { lang, t } = useLanguage();
  const [index, setIndex] = useState(0);
  const [highlight, setHighlight] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const current = features[index];
  const feature = localizeGuide(current, lang);

  useEffect(() => {
    const dialog = dialogRef.current!;
    const previousFocus = document.activeElement as HTMLElement | null;
    dialog.showModal();
    return () => { dialog.close(); if (previousFocus?.isConnected && !previousFocus.closest("[inert]")) previousFocus.focus({ preventScroll: true }); };
  }, []);

  useEffect(() => {
    onNavigate(current.view);
    let frame = 0;
    let positioning = 0;
    const measure = () => {
      const target = document.querySelector<HTMLElement>(`[data-tour="${current.target}"]`);
      if (!target || !panelRef.current) { setHighlight(null); return; }
      const rect = target.getBoundingClientRect();
      const panel = panelRef.current.getBoundingClientRect();
      const left = Math.max(8, rect.left - 5);
      const top = Math.max(8, rect.top - 5);
      const overlapsPanel = rect.right > panel.left && rect.left < panel.right;
      const bottom = Math.min(window.innerHeight - 8, rect.bottom + 5, overlapsPanel && rect.top < panel.top ? panel.top - 12 : window.innerHeight - 8);
      const width = Math.min(window.innerWidth - 8, rect.right + 5) - left;
      setHighlight(width > 0 && bottom > top ? { top, left, width, height: bottom - top } : null);
    };
    frame = requestAnimationFrame(() => {
      const target = document.querySelector<HTMLElement>(`[data-tour="${current.target}"]`);
      if (target && getComputedStyle(target).position !== "fixed") {
        const headerHeight = document.querySelector(".workspace-header")?.getBoundingClientRect().height ?? 68;
        window.scrollTo({ top: Math.max(0, window.scrollY + target.getBoundingClientRect().top - headerHeight - 16), behavior: "instant" });
      }
      if (panelRef.current) panelRef.current.scrollTop = 0;
      headingRef.current?.focus({ preventScroll: true });
      positioning = requestAnimationFrame(measure);
    });
    const observer = new ResizeObserver(measure);
    if (panelRef.current) observer.observe(panelRef.current);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(positioning);
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [current, onNavigate]);

  return <dialog ref={dialogRef} className={styles.tour} aria-labelledby="tour-title" aria-describedby="tour-description" onCancel={event => { event.preventDefault(); onClose(false); }}>
    {highlight && <div className={styles.spotlight} style={highlight} aria-hidden="true"/>}
    <div className={styles.tourPanel} ref={panelRef}>
      <div className={styles.tourHeading}>
        <span className={styles.eyebrow}>{features.length === 1
          ? t("LOKASI FITUR", "FEATURE LOCATION")
          : t(`TUR LARIS · ${index + 1} DARI ${features.length}`, `LARIS TOUR · ${index + 1} OF ${features.length}`)}</span>
        <button className="icon-button" aria-label={t("Tutup tur", "Close tour")} onClick={() => onClose(false)}><X size={18}/></button>
      </div>
      <div className={styles.progress} role="progressbar" aria-label={t("Kemajuan tur", "Tour progress")} aria-valuemin={0} aria-valuemax={features.length} aria-valuenow={index + 1}><span style={{ width: `${(index + 1) / features.length * 100}%` }}/></div>
      <div key={feature.id} className={styles.tourCopy}>
        <p className={styles.location}><MapPin size={14}/>{feature.location}</p>
        <h2 id="tour-title" ref={headingRef} tabIndex={-1}>{feature.title}</h2>
        <p id="tour-description">{feature.description}</p>
        <p className={styles.instruction}><strong>{t("LANGKAH PERTAMA", "FIRST STEP")}</strong>{feature.steps[0]}</p>
        {feature.access && <p className={styles.access}><ShieldCheck size={14}/>{feature.access}</p>}
      </div>
      <p className={styles.safety}>{t("Tur hanya menunjukkan fitur, tidak mengubah data atau keranjang. Tekan Esc untuk keluar.", "The tour leaves your data and cart unchanged. Press Esc to exit.")}</p>
      <div className={styles.tourFooter}>
      <div className={styles.tourActions}>
        <button className="button secondary" disabled={index === 0} onClick={() => setIndex(current => current - 1)}><ChevronLeft size={16}/>{t("Kembali", "Back")}</button>
        <button className="button primary" onClick={() => index === features.length - 1 ? onClose(true) : setIndex(current => current + 1)}>{index === features.length - 1 ? <><Check size={16}/>{t("Selesai", "Finish")}</> : <>{t("Berikutnya", "Next")}<ArrowRight size={16}/></>}</button>
      </div>
      <button className={styles.skip} onClick={() => onClose(false)}>{t("Lewati tur · kembali bekerja", "Skip tour · Back to work")}</button>
      </div>
    </div>
  </dialog>;
}
