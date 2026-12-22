import type { Metadata } from "next";
import { getLanguage } from "@/lib/language-server";
import Showcase from "./showcase";

export async function generateMetadata(): Promise<Metadata> {
  return await getLanguage() === "id" ? {
    title: "Laris AI — Kasir cerdas untuk usaha kecil",
    description: "Sembilan kopi, susu untuk delapan. Coba pesan dalam bahasa Indonesia atau Inggris dan cari pengganti sebelum membayar.",
  } : {
    title: "Laris AI — The intelligent cashier for small businesses",
    description: "Nine coffees. Milk for eight. Try an English or Indonesian order and help a small café offer a swap before checkout.",
  };
}

export default function ShowcasePage() {
  return <Showcase />;
}
