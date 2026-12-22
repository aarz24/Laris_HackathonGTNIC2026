import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isCloudConfigured } from "@/lib/env";
import { getLanguage } from "@/lib/language-server";
import RegisterForm from "./register-form";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLanguage()) === "en" ? "Create an account · Laris" : "Daftar · Laris" };
}

export default function RegisterPage() {
  if (!isCloudConfigured) redirect("/login");
  return <RegisterForm />;
}
