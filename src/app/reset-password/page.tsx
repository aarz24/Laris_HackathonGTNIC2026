import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isCloudConfigured } from "@/lib/env";
import { getLanguage } from "@/lib/language-server";
import { ResetPasswordForm } from "@/components/password-forms";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLanguage()) === "en" ? "New password · Laris" : "Kata sandi baru · Laris" };
}

export default function ResetPasswordPage() {
  if (!isCloudConfigured) redirect("/login");
  return <ResetPasswordForm />;
}
