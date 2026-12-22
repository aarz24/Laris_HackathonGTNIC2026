import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isCloudConfigured } from "@/lib/env";
import { getLanguage } from "@/lib/language-server";
import { ForgotPasswordForm } from "@/components/password-forms";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLanguage()) === "en" ? "Recover your account · Laris" : "Pulihkan akun · Laris" };
}

export default function ForgotPasswordPage() {
  if (!isCloudConfigured) redirect("/login");
  return <ForgotPasswordForm />;
}
