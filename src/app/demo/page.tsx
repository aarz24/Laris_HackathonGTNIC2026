import type { Metadata } from "next";
import LarisApp from "@/components/laris-app";
import { getLanguage } from "@/lib/language-server";

export async function generateMetadata(): Promise<Metadata> {
  return await getLanguage() === "id" ? {
    title: "Demo Laris",
    description: "Coba workspace demo Laris dengan data fiktif Kopi Senja. Perubahan hanya tersimpan di browser ini.",
  } : {
    title: "Laris demo",
    description: "Try Laris with fictional data from Kopi Senja. Changes stay in this browser.",
  };
}

export default function DemoPage() {
  return <LarisApp mode="local" />;
}
