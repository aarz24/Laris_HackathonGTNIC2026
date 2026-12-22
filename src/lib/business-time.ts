/** Business timestamps must render identically on UTC hosts and users' devices. */
export function formatBusinessTime(date: string, locale = "id-ID"): string {
  return new Date(date).toLocaleTimeString(locale, { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" });
}

export function formatBusinessShortDate(date: string, locale = "id-ID"): string {
  return new Date(date).toLocaleDateString(locale, { timeZone: "Asia/Jakarta", day: "numeric", month: "short" });
}
