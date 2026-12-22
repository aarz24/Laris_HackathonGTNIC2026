import type { Metadata } from "next";
import { accountMessages } from "@/lib/account-i18n";
import { isCloudConfigured, isDemoLoginEnabled } from "@/lib/env";
import { getLanguage } from "@/lib/language-server";
import LoginForm from "./login-form";

export async function generateMetadata(): Promise<Metadata> {
  const english = (await getLanguage()) === "en";
  return {
    title: english ? "Sign in · Laris" : "Masuk · Laris",
    description: english
      ? "Sign in to Laris to manage checkout, inventory, customers and finances for your food or beverage business."
      : "Masuk ke Laris untuk mengelola kasir, stok, pelanggan, dan keuangan usaha F&B.",
  };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const initialError = error === "no-business" ? accountMessages.noBusiness : error === "auth-callback" ? accountMessages.invalidLink : undefined;
  return <LoginForm initialError={initialError} cloudConfigured={isCloudConfigured} demoAvailable={isDemoLoginEnabled()} />;
}
