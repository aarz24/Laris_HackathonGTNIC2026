"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { accountMessages, validationMessage, type AccountMessage } from "@/lib/account-i18n";
import { appOrigin } from "@/lib/app-url";
import { isCloudConfigured, isDemoLoginEnabled, serverEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { error?: AccountMessage; email?: string; notice?: AccountMessage };

const credentials = z.object({
  email: z.string().trim().toLowerCase().email("email"),
  password: z.string().min(6, "loginPassword").max(200),
});
const password = z.string().min(8, "newPassword").max(72, "longPassword");
const registration = z.object({
  name: z.string().trim().min(2, "name").max(80),
  email: credentials.shape.email,
  password,
  confirmPassword: z.string(),
}).refine((value) => value.password === value.confirmPassword, { message: "passwordMismatch", path: ["confirmPassword"] });
const passwordReset = z.object({ password, confirmPassword: z.string() }).refine((value) => value.password === value.confirmPassword, {
  message: "passwordMismatch", path: ["confirmPassword"],
});

function authMessage(message: string): AccountMessage {
  if (/invalid login credentials/i.test(message)) return accountMessages.invalidCredentials;
  if (/email not confirmed/i.test(message)) return accountMessages.unconfirmed;
  if (/rate limit|too many/i.test(message)) return accountMessages.rateLimit;
  if (/new password should be different/i.test(message)) return accountMessages.samePassword;
  if (/weak|password/i.test(message) && !/invalid login/i.test(message)) return accountMessages.weakPassword;
  if (/fetch failed|network/i.test(message)) return accountMessages.network;
  return accountMessages.authFailed;
}

export async function signInAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  if (!isCloudConfigured) return { error: accountMessages.unavailable };
  const parsed = credentials.safeParse({ email: form.get("email"), password: form.get("password") });
  const email = String(form.get("email") ?? "");
  if (!parsed.success) return { error: validationMessage(parsed.error.issues[0]?.message), email };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: authMessage(error.message), email };
  redirect("/");
}

export async function signUpAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  if (!isCloudConfigured) return { error: accountMessages.unavailable };
  const parsed = registration.safeParse({
    name: form.get("name"), email: form.get("email"), password: form.get("password"), confirmPassword: form.get("confirmPassword"),
  });
  const email = String(form.get("email") ?? "");
  if (!parsed.success) return { error: validationMessage(parsed.error.issues[0]?.message), email };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.name },
      emailRedirectTo: `${await appOrigin()}/auth/callback?next=/onboarding`,
    },
  });
  if (error) return { error: authMessage(error.message), email };
  if (data.session) redirect("/onboarding");
  return { email, notice: accountMessages.confirmEmail };
}

export async function judgeSignInAction(): Promise<LoginState> {
  if (!isCloudConfigured) return { error: accountMessages.unavailable };
  // Off in production unless LARIS_ALLOW_DEMO_LOGIN=true (e.g. a dedicated judging deployment).
  if (!isDemoLoginEnabled()) return { error: accountMessages.demoUnavailable };
  const { demoEmail, demoPassword } = serverEnv();
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: demoEmail, password: demoPassword });
  if (error) {
    const message = authMessage(error.message);
    return { error: {
      id: `${message.id} Pastikan data demo sudah di-seed.`,
      en: `${message.en} Make sure the demo data has been loaded.`,
    } };
  }
  redirect("/");
}

export async function requestPasswordResetAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  if (!isCloudConfigured) return { error: accountMessages.unavailable };
  const parsed = credentials.pick({ email: true }).safeParse({ email: form.get("email") });
  if (!parsed.success) return { error: validationMessage(parsed.error.issues[0]?.message) };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await appOrigin()}/auth/callback?next=/reset-password`,
  });
  if (error && /rate limit|too many|fetch failed|network/i.test(error.message)) return { error: authMessage(error.message) };
  return { email: parsed.data.email, notice: accountMessages.resetRequested };
}

export async function updatePasswordAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  if (!isCloudConfigured) return { error: accountMessages.unavailable };
  const parsed = passwordReset.safeParse({ password: form.get("password"), confirmPassword: form.get("confirmPassword") });
  if (!parsed.success) return { error: validationMessage(parsed.error.issues[0]?.message) };
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return { error: accountMessages.expiredLink };
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: authMessage(error.message) };
  redirect("/");
}

export async function signOutAction(): Promise<void> {
  if (isCloudConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}
