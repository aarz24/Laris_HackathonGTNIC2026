import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { getLanguage } from "@/lib/language-server";
import { LanguageProvider } from "@/components/language";
import "./globals.css";
import "./sales.css";
import "./operations.css";
import "./business.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLanguage();
  return {
    title: lang === "en" ? "Laris — Your café workspace" : "Laris — Partner tumbuh usahamu",
    description: lang === "en"
      ? "Manage orders, inventory, recipes, customers, staff and finances in one workspace."
      : "Kelola kasir, stok, resep, pelanggan, tim, dan keuangan usaha F&B dalam satu workspace yang aman.",
    applicationName: "Laris",
    icons: { icon: "/icon.svg" },
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const lang = await getLanguage();
  return (
    <html lang={lang}>
      <body className={jakarta.variable}>
        <LanguageProvider initial={lang}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
