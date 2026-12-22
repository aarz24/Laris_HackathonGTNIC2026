import { cookies } from "next/headers";
import { LANGUAGE_COOKIE, readLanguage } from "./language";

export async function getLanguage() {
  return readLanguage((await cookies()).get(LANGUAGE_COOKIE)?.value);
}
