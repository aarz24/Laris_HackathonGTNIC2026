import type { Language } from "./language";

// QRIS actions and database functions return Indonesian messages, including
// recording errors saved with a request. Translate only when rendering them.
const english = new Map([
  ["Permintaan belum selesai. Periksa koneksi lalu muat ulang status pembayaran.", "The request is incomplete. Check your connection and refresh the payment status."],
  ["Sesi berakhir. Silakan masuk kembali.", "Your session has expired. Sign in again."],
  ["Peranmu tidak memiliki akses pembayaran QRIS.", "Your role doesn’t allow access to QRIS payments."],
  ["Akses ditolak.", "Access denied."],
  ["Usaha tidak ditemukan.", "Business not found."],
  ["Outlet tidak ditemukan.", "Outlet not found."],
  ["Data pembayaran tidak valid.", "Invalid payment details."],
  ["Pembayaran belum dapat diproses.", "We couldn’t process the payment."],
  ["Fitur QRIS belum diaktifkan di server. Hubungi pengelola Laris.", "QRIS hasn’t been enabled on the server. Contact your Laris administrator."],
  ["Koneksi terputus. Muat ulang daftar pembayaran sebelum mencoba lagi; jangan meminta pelanggan membayar ulang.", "Connection lost. Refresh the payment list before trying again. Don’t ask the customer to pay again."],
  ["Unggah QRIS belum tersedia. Hubungi pengelola Laris.", "QRIS uploads are unavailable. Contact your Laris administrator."],
  ["Hanya pemilik usaha yang dapat mengatur QRIS.", "Only the owner can manage QRIS."],
  ["Pilih gambar QRIS merchant.", "Choose a merchant QRIS image."],
  ["Ukuran gambar QRIS maksimal 3 MB.", "Choose a QRIS image up to 3 MB."],
  ["Unggah QRIS dalam format PNG, JPG, atau WebP.", "Upload a PNG, JPG or WebP image of your QRIS code."],
  ["Gambar QRIS rusak atau tidak dapat dibaca.", "The QRIS image is damaged or unreadable."],
  ["Gunakan gambar QRIS statis yang sesuai format berkasnya.", "Use a static QRIS image that matches its file format."],
  ["Kode QR tidak terbaca. Unggah hasil unduhan QRIS asli atau potong gambar agar kode terlihat jelas.", "We couldn’t read the QR code. Upload the original QRIS download or crop the image to show the code clearly."],
  ["Gambar berisi lebih dari satu QR. Unggah hanya QRIS toko yang ingin digunakan.", "The image contains multiple QR codes. Upload only the QRIS code you want to use."],
  ["Struktur QRIS tidak valid.", "Invalid QRIS structure."],
  ["Struktur QRIS tidak valid atau memuat kolom ganda.", "The QRIS code has an invalid structure or duplicate fields."],
  ["Gunakan QRIS merchant statis yang diterbitkan penyedia pembayaran.", "Use a static merchant QRIS code from your payment provider."],
  ["Checksum QRIS tidak valid. Unduh ulang QRIS asli dari aplikasi merchant.", "Invalid QRIS checksum. Download the original code again from the merchant app."],
  ["Format QRIS tidak didukung.", "Unsupported QRIS format."],
  ["QRIS sekali pakai/dinamis tidak dapat disimpan. Gunakan QRIS statis toko.", "Single-use or dynamic QRIS codes can’t be saved. Use your store’s static code."],
  ["Gunakan QRIS statis tanpa nominal tetap atau biaya tambahan.", "Use a static QRIS code without a fixed amount or extra fees."],
  ["Gunakan QRIS Indonesia dengan mata uang Rupiah.", "Use an Indonesian QRIS code in rupiah."],
  ["Kategori merchant QRIS tidak valid.", "Invalid QRIS merchant category."],
  ["Kode ini bukan QRIS merchant Indonesia yang didukung.", "Use a supported Indonesian merchant QRIS code."],
  ["Nama atau kota merchant pada QRIS tidak valid.", "The merchant name or city on this QRIS code is invalid."],
  ["Isi nama bank atau penyedia QRIS.", "Enter the name of your bank or QRIS provider."],
  ["Konfirmasi bahwa QRIS ini milik toko Anda.", "Confirm that this QRIS code belongs to your store."],
  ["Pratinjau QRIS tidak valid. Unggah ulang gambar.", "Invalid QRIS preview. Upload the image again."],
  ["Pratinjau QRIS kedaluwarsa atau berasal dari sesi lain. Unggah ulang.", "This QRIS preview has expired or belongs to another session. Upload the image again."],
  ["Konfigurasi QRIS tidak valid. Minta owner mengunggah ulang QRIS.", "Invalid QRIS settings. Ask the owner to upload the code again."],
  ["Konfigurasi QRIS tidak valid. Unggah QRIS merchant yang sesuai.", "Invalid QRIS settings. Upload a valid merchant QRIS code."],
  ["Status QRIS tidak valid.", "Invalid QRIS status."],
  ["Konfigurasi QRIS tidak ditemukan.", "QRIS settings not found."],
  ["Versi QRIS tidak dapat diubah. Simpan versi baru.", "You can’t edit this QRIS version. Save a new version."],
  ["Snapshot permintaan QRIS tidak dapat diubah.", "You can’t change the details saved with this QRIS request."],
  ["Transisi status QRIS tidak diizinkan.", "This QRIS status change is not allowed."],
  ["Bukti konfirmasi QRIS tidak dapat diganti.", "You can’t replace the saved QRIS confirmation."],
  ["Detail permintaan QRIS tidak valid.", "Invalid QRIS request details."],
  ["Keranjang harus berupa daftar menu.", "The cart must contain a list of menu items."],
  ["Keranjang harus berisi 1–100 baris menu.", "The cart must contain 1 to 100 item lines."],
  ["Baris keranjang tidak valid.", "One of the items in the cart is invalid."],
  ["Jumlah menu harus bilangan bulat 1–999; catatan maksimal 200 karakter.", "Use whole quantities from 1 to 999. Notes can be up to 200 characters long."],
  ["Kunci permintaan telah dipakai untuk keranjang berbeda. Gunakan permintaan baru.", "This request was used for a different cart. Create a new request."],
  ["Ada 100 permintaan QRIS belum selesai. Selesaikan pencatatan atau batalkan yang belum dibayar sebelum membuat baru.", "There are 100 open QRIS requests. Finish recording payments or cancel unpaid requests before creating another one."],
  ["QRIS usaha belum aktif. Hubungi pemilik usaha.", "QRIS is inactive. Contact the business owner."],
  ["Ada menu yang tidak dikenal atau sedang tidak tersedia.", "An item is unknown or unavailable."],
  ["Diskon tidak boleh melebihi subtotal.", "The discount can’t exceed the subtotal."],
  ["Total QRIS harus Rp1–Rp10.000.000.", "The QRIS total must be between Rp1 and Rp10,000,000."],
  ["Permintaan pembayaran tidak ditemukan di usaha ini.", "This payment request wasn’t found for this business."],
  ["Permintaan QRIS tidak ditemukan.", "QRIS request not found."],
  ["Permintaan ini sudah dibatalkan.", "This request has already been cancelled."],
  ["Periksa penerimaan dana di aplikasi merchant dan centang konfirmasi manual.", "Check the incoming payment in the merchant app and select the confirmation checkbox."],
  ["Periksa pembayaran masuk di aplikasi merchant terlebih dahulu.", "Check the incoming payment in the merchant app first."],
  ["Isi nomor referensi penerimaan yang valid, 6–100 karakter.", "Enter a valid payment reference of 6 to 100 characters."],
  ["Isi nomor referensi dari aplikasi merchant (minimal 6 karakter).", "Enter the reference from the merchant app (at least 6 characters)."],
  ["Referensi berbeda dari konfirmasi sebelumnya. Gunakan referensi yang sudah tersimpan.", "The reference differs from the previous confirmation. Use the saved reference."],
  ["Referensi penerimaan ini sudah dipakai oleh permintaan lain.", "Another request already uses this payment reference."],
  ["Pastikan belum ada pembayaran masuk.", "Confirm that no payment has arrived."],
  ["Pastikan belum ada dana diterima sebelum membatalkan.", "Check that no payment has arrived before cancelling."],
  ["Dana telah dikonfirmasi. Permintaan ini tidak dapat dibatalkan.", "Payment has been confirmed. You can’t cancel this request."],
  ["Dana dikonfirmasi, tetapi bahan pada snapshot tidak tersedia atau satuannya berubah. Hubungi pemilik usaha.", "Payment confirmed. An ingredient in the saved order is unavailable or its unit changed. Contact the business owner."],
  ["Dana sudah dikonfirmasi, tetapi transaksi belum tercatat. Hubungi pemilik usaha lalu ulangi pencatatan pada permintaan yang sama; jangan minta pembayaran lagi.", "Payment confirmed. The sale hasn’t been recorded yet. Contact the owner and retry recording it on this same request. Don’t ask for another payment."],
  ["Pembayaran sudah tercatat. Muat ulang untuk membuka struk; jangan meminta pembayaran ulang.", "Payment recorded. Refresh to open the receipt. Don’t ask the customer to pay again."],
  ["Pembayaran sudah tercatat. Muat ulang untuk menyegarkan stok.", "Payment recorded. Refresh to update stock."],
  ["Pembayaran sudah tercatat. Muat ulang untuk menyegarkan data pelanggan.", "Payment recorded. Refresh to update customer details."],
]);

export function qrisError(message: string, lang: Language) {
  if (message.includes("\\d{8,15}")) {
    return lang === "id" ? "Masukkan nomor telepon 8–15 digit." : "Enter a phone number with 8 to 15 digits.";
  }
  if (/^(Invalid (input|string|format|option|UUID)|Too (small|big))/.test(message)) {
    return lang === "id" ? "Periksa kembali data pembayaran." : "Check the payment details.";
  }
  if (/failed to fetch|networkerror|load failed/i.test(message)) {
    return lang === "id"
      ? "Koneksi terputus. Muat ulang status pembayaran. Jangan minta pelanggan membayar lagi."
      : "Connection lost. Refresh the payment status. Don’t ask the customer to pay again.";
  }
  if (lang === "id") return message;

  const stock = message.match(/^Stok (.+) tidak cukup\. Tersedia (.+), dibutuhkan (.+)\.$/);
  if (stock) return `Insufficient stock of ${stock[1]}. ${stock[2]} available, ${stock[3]} needed.`;
  const recorded = message.match(/^Dana dikonfirmasi, tetapi stok (.+) belum cukup: tersedia (.+); perlu (.+)\. Tambah stok lalu ulangi pencatatan tanpa meminta pembayaran lagi\.$/);
  if (recorded) return `Payment confirmed. Insufficient stock of ${recorded[1]}. ${recorded[2]} available, ${recorded[3]} needed. Add stock and retry recording the payment. Don’t ask the customer to pay again.`;
  return english.get(message) ?? message;
}
