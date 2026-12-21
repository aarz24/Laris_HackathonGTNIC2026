import type { Metadata } from "next";
import Showcase from "./showcase";

export const metadata: Metadata = {
  title: "Laris AI — The intelligent cashier for small businesses",
  description: "Nine coffees. Milk for eight. Try an English or Indonesian order and help a small café offer a swap before checkout.",
};

export default function ShowcasePage() {
  return <Showcase />;
}
