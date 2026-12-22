import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isCloudConfigured } from "@/lib/env";
import { getLanguage } from "@/lib/language-server";
import { currentMembership } from "@/lib/repo";
import { createClient } from "@/lib/supabase/server";
import OnboardingForm from "./onboarding-form";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLanguage()) === "en" ? "Set up your business · Laris" : "Atur usaha · Laris" };
}

export default async function OnboardingPage() {
  if (!isCloudConfigured) redirect("/login");
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) redirect("/login");
  const email = typeof claims.claims.email === "string" ? claims.claims.email : "";
  if (await currentMembership(supabase)) redirect("/");
  return <OnboardingForm email={email} />;
}
