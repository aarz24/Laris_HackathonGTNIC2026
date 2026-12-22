"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LANGUAGE_COOKIE, type Language } from "@/lib/language";
import styles from "./language.module.css";

type LanguageContextValue = {
  lang: Language;
  t: (indonesian: string, english: string) => string;
  setLanguage: (next: Language) => void;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ initial, children }: { initial: Language; children: ReactNode }) {
  const [lang, setLang] = useState(initial);
  const router = useRouter();
  const value = useMemo<LanguageContextValue>(() => ({
    lang,
    t: (id, en) => lang === "en" ? en : id,
    setLanguage(next) {
      if (next === lang) return;
      document.cookie = `${LANGUAGE_COOKIE}=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
      document.documentElement.lang = next;
      setLang(next);
      router.refresh();
    },
  }), [lang, router]);
  return <LanguageContext.Provider value={value}>
    <a className="skip-link" href="#main-content">{value.t("Lewati ke konten utama", "Skip to main content")}</a>
    {children}
  </LanguageContext.Provider>;
}

export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("LanguageProvider is missing");
  return value;
}

function LanguageFlag({ code }: { code: Language }) {
  return (
    <svg className={styles.flag} width="21" height="14" viewBox="0 0 30 20" aria-hidden="true" focusable="false">
      {code === "en" ? (
        <>
          <path fill="#012169" d="M0 0h30v20H0z" />
          <path stroke="#fff" strokeWidth="4" d="M0 0l30 20M30 0 0 20" />
          <path fill="#c8102e" d="M0 0 15 10v1.6L0 1.6ZM0 20 15 10v1.6L0 21.6ZM30 20 15 10V8.4L30 18.4ZM30 0 15 10V8.4L30 -1.6Z" />
          <path stroke="#fff" strokeWidth="6.67" d="M15 0v20M0 10h30" />
          <path stroke="#c8102e" strokeWidth="4" d="M15 0v20M0 10h30" />
        </>
      ) : (
        <>
          <path fill="#e70011" d="M0 0h30v10H0z" />
          <path fill="#fff" d="M0 10h30v10H0z" />
        </>
      )}
    </svg>
  );
}

export function LanguageSwitch({ className }: { className?: string }) {
  const { lang, t, setLanguage } = useLanguage();
  return <div className={[styles.switcher, className].filter(Boolean).join(" ")} role="group" aria-label={t("Bahasa", "Language")}>
    {(["en", "id"] as const).map(code => {
      const label = code === "en" ? "Switch to English" : "Gunakan Bahasa Indonesia";
      return <button key={code} type="button" lang={code} title={label} aria-label={label}
        aria-pressed={lang === code} onClick={() => setLanguage(code)}>
        <LanguageFlag code={code} />
        <span className={styles.code}>{code.toUpperCase()}</span>
      </button>;
    })}
  </div>;
}
