export type Language = "en" | "id";
export const LANGUAGE_COOKIE = "laris-language";

export function readLanguage(value: string | undefined): Language {
  return value === "id" ? "id" : "en";
}

export function localeFor(lang: Language) {
  return lang === "id" ? "id-ID" : "en-US";
}

const money = {
  en: new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }),
  id: new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }),
};

export function formatMoney(amount: number, lang: Language) {
  return (lang === "en" ? "Rp" : "") + money[lang].format(amount);
}

// Only for seeded café data. Merchant records and form values stay in their original language.
const demoNames = new Map([
  ["Es Kopi Susu", "Iced milk coffee"], ["Es Teh Melati", "Iced jasmine tea"],
  ["Biji kopi house blend", "House blend coffee beans"], ["Susu segar", "Fresh milk"],
  ["Sirup gula aren", "Palm sugar syrup"], ["Gelas & tutup", "Cups & lids"],
  ["Pastry aneka rasa", "Assorted pastries"], ["Bubuk matcha", "Matcha powder"],
  ["Bubuk cokelat", "Cocoa powder"], ["Teh melati", "Jasmine tea"], ["kantong", "bags"],
  ["Belanja bahan segar & kebutuhan harian", "Fresh ingredients & daily supplies"],
  ["Sewa kedai Dago", "Dago café rent"], ["Gaji dua barista", "Pay for two baristas"],
  ["Listrik, air & internet", "Electricity, water & internet"],
  ["Kebersihan & perlengkapan kedai", "Cleaning & café supplies"],
  ["Terima kasih sudah jadi bagian cerita kami.\nSampai jumpa di cangkir berikutnya.", "Thanks for being part of our story.\nSee you for your next cup!"],
]);

export function displayName(name: string, lang: Language) {
  return lang === "en" ? demoNames.get(name) ?? name : name;
}
