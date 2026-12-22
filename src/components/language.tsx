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

export function LanguageSwitch({ className }: { className?: string }) {
  const { lang, t, setLanguage } = useLanguage();
  return <div className={[styles.switcher, className].filter(Boolean).join(" ")} role="group" aria-label={t("Bahasa", "Language")}>
    {(["en", "id"] as const).map(code => {
      const label = code === "en" ? "Switch to English" : "Gunakan Bahasa Indonesia";
      return <button key={code} type="button" lang={code} title={label} aria-label={label}
        aria-pressed={lang === code} onClick={() => setLanguage(code)}>{code.toUpperCase()}</button>;
    })}
  </div>;
}
