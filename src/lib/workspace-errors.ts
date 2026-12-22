// Local validation, server actions and database functions share these messages.
// Match whole messages so product names and other merchant text stay intact.
const english = new Map<string, string>([
  ["Kode tidak valid.", "Invalid code."],
  ["Mode cloud belum dikonfigurasi.", "Cloud mode hasn’t been configured."],
  ["Sesi berakhir. Silakan masuk kembali.", "Your session has expired. Sign in again."],
  ["Silakan masuk terlebih dahulu.", "Sign in first."],
  ["Peranmu tidak memiliki akses untuk tindakan ini.", "Your role doesn’t allow this action."],
  ["Akses ditolak.", "Access denied."],
  ["Data tidak valid.", "Invalid data."],
  ["Terjadi kesalahan. Coba lagi.", "Something went wrong. Try again."],
  ["Tidak bisa terhubung ke server. Periksa koneksi internet.", "Couldn’t reach the server. Check your internet connection."],
  ["Outlet tidak ditemukan.", "Outlet not found."],
  ["Jenis usaha tidak valid.", "Invalid business type."],
  ["Target harian tidak valid.", "Invalid daily target."],
  ["Katalog awal tidak valid atau terlalu besar.", "The initial catalog is invalid or too large."],
  ["business_id tidak dapat diubah setelah baris dibuat.", "You can’t change the business ID of an existing record."],
  ["Undangan email belum dikonfigurasi. Minta anggota mendaftar lebih dulu, lalu tambahkan emailnya kembali.", "Email invitations haven’t been set up. Ask the team member to register first, then add their email again."],
  ["Hanya pemilik usaha yang dapat mengelola tim.", "Only the owner can manage the team."],
  ["Anggota belum dapat ditambahkan. Coba lagi.", "Couldn’t add the team member. Try again."],
  ["Anggota tidak ditemukan.", "Team member not found."],
  ["Pemilik usaha tidak dapat dikeluarkan.", "You can’t remove the business owner."],
  ["Peran pemilik tidak dapat diubah.", "You can’t change the owner’s role."],
  ["Peran tidak valid.", "Invalid role."],
  ["Isi nama pelanggan.", "Enter the customer’s name."],
  ["Nama pelanggan harus berupa teks.", "Enter the customer’s name as text."],
  ["Pelanggan tidak ditemukan.", "Customer not found."],
  ["Nomor telepon harus terdiri dari 8–15 digit, boleh diawali +.", "Enter 8 to 15 digits. You can start the phone number with +."],
  ["Nomor telepon ini sudah terdaftar.", "This phone number is already registered."],
  ["Nomor telepon ini sudah terdaftar untuk pelanggan lain.", "Another customer already uses this phone number."],
  ["Nomor telepon ini milik pelanggan yang sudah dihapus. Tambahkan ulang pelanggan tersebut dengan nomor ini.", "This number belongs to a deleted customer. Add the customer again using this number."],

  ["Nama menu wajib diisi.", "Enter an item name."],
  ["Menu tidak ditemukan.", "Item not found."],
  ["Menu sedang tidak tersedia.", "This item is unavailable."],
  ["Ada menu yang tidak dikenal atau sedang tidak tersedia.", "An item is unknown or unavailable."],
  ["Produk dan varian harus berasal dari usaha yang sama.", "The product and variant must belong to the same business."],
  ["Harga tidak valid.", "Invalid price."],
  ["Gunakan tautan https yang valid atau unggah gambar menu.", "Enter a valid HTTPS link or upload a product image."],
  ["Pilih berkas gambar terlebih dahulu.", "Choose an image file first."],
  ["Gagal mengunggah gambar. Pastikan SUPABASE_SERVICE_ROLE_KEY sudah dikonfigurasi di server.", "Image upload failed. Check that SUPABASE_SERVICE_ROLE_KEY is configured on the server."],
  ["Resep, varian, dan bahan harus berasal dari usaha yang sama.", "The recipe, variant and ingredients must belong to the same business."],
  ["Resep tidak valid atau terlalu besar.", "The recipe is invalid or too large."],
  ["Jumlah bahan resep harus positif.", "Ingredient quantities must be greater than zero."],
  ["Nama bahan wajib diisi.", "Enter an ingredient name."],
  ["Bahan tidak ditemukan.", "Ingredient not found."],
  ["Satuan tidak valid.", "Invalid unit."],
  ["Satuan tidak dapat diubah setelah bahan dipakai dalam resep atau ledger.", "You can’t change the unit once an ingredient appears in a recipe or inventory record."],
  ["Biaya, batas stok, dan jumlah stok tidak boleh negatif.", "Cost, minimum stock and stock quantity must be zero or greater."],
  ["Biaya per satuan melebihi batas sistem.", "The unit cost exceeds the system limit."],
  ["Sumber pembelian tidak valid.", "Invalid purchase source."],
  ["Isi minimal satu bahan pembelian.", "Add at least one ingredient to the purchase."],
  ["Supplier tidak ditemukan.", "Supplier not found."],
  ["Supplier dan bahan harus berasal dari usaha yang sama.", "The supplier and ingredient must belong to the same business."],
  ["Kunci pembelian harus terdiri dari 8–100 karakter.", "The purchase key must contain 8 to 100 characters."],
  ["Isi keperluan pengeluaran.", "Enter the purpose of the expense."],
  ["Jumlah harus lebih dari nol.", "The amount must be greater than zero."],
  ["Pengeluaran tidak ditemukan.", "Expense not found."],
  ["Tanggal akhir tidak valid.", "Invalid end date."],

  ["Keranjang tidak boleh kosong.", "Add an item to the cart first."],
  ["Keranjang tidak valid.", "Invalid cart."],
  ["Jumlah menu harus berupa bilangan bulat positif yang aman.", "Enter a positive whole number within the supported range."],
  ["Jumlah menu harus bilangan bulat 1–999.", "Enter a whole number from 1 to 999 for each item."],
  ["Catatan menu harus berupa teks.", "Item notes must be text."],
  ["Diskon tidak boleh melebihi subtotal.", "The discount can’t exceed the subtotal."],
  ["Kunci transaksi tidak boleh kosong.", "A transaction key is required."],
  ["Kunci transaksi terlalu panjang.", "The transaction key is too long."],
  ["Metode pembayaran tidak valid.", "Invalid payment method."],
  ["Kanal penjualan tidak valid.", "Invalid sales channel."],
  ["Gunakan permintaan QRIS dan periksa pembayaran masuk sebelum konfirmasi.", "Create a QRIS request and check the incoming payment before confirming."],
  ["QRIS harus memakai permintaan pembayaran dan konfirmasi penerimaan manual.", "QRIS requires a payment request and manual confirmation of receipt."],
  ["Kunci transaksi tersebut khusus untuk pencatatan QRIS.", "That transaction key is reserved for QRIS payments."],

  ["Workspace cloud belum dikonfigurasi.", "The cloud workspace hasn’t been configured."],
  ["Silakan masuk untuk menggunakan fitur AI workspace.", "Sign in to use AI in your workspace."],
  ["Selesaikan onboarding workspace sebelum menggunakan fitur AI.", "Finish setting up your workspace before using AI."],
  ["Workspace tidak ditemukan.", "Workspace not found."],
  ["Mode workspace tidak valid.", "Invalid workspace mode."],
  ["Data workspace belum dapat dimuat. Coba lagi.", "Couldn’t load the workspace data. Try again."],
  ["Workspace belum dapat dimuat. Coba lagi.", "Couldn’t load the workspace. Try again."],
  ["Terlalu banyak permintaan AI. Tunggu sebentar lalu coba lagi.", "Too many AI requests. Wait a moment and try again."],
  ["Batas waktu permintaan AI tercapai. Coba lagi atau gunakan input dan laporan manual.", "The AI request timed out. Try again, enter the details manually or open the reports."],
  ["Permintaan AI dibatalkan.", "AI request cancelled."],
  ["Permintaan AI belum dapat diproses. Coba lagi.", "Couldn’t process the AI request. Try again."],
  ["Permintaan dibatalkan.", "Request cancelled."],
  ["Respons AI tidak valid. Coba lagi atau gunakan input manual.", "Invalid AI response. Try again or enter the details manually."],
  ["Pertanyaan tidak valid. Gunakan teks 1–2000 karakter dan riwayat percakapan yang sesuai.", "Enter a question of 1 to 2,000 characters with valid conversation history."],
  ["Model tidak menghasilkan jawaban.", "The model returned no answer."],
  ["Batas waktu AI tercapai.", "The AI request timed out."],
  ["AI tidak tersedia.", "AI is unavailable."],
  ["Jawaban aturan lokal, bukan hasil model AI.", "Laris calculated this answer using local rules."],
  ["Batas waktu AI tercapai. Jawaban memakai aturan lokal dari data workspace, bukan hasil model AI.", "The AI request timed out. Laris calculated this answer from your workspace records using local rules."],
  ["AI tidak tersedia. Jawaban memakai aturan lokal dari data workspace, bukan hasil model AI.", "AI is unavailable. Laris calculated this answer from your workspace records using local rules."],

  ["Rekaman belum dimulai. Izinkan mikrofon, lalu coba lagi.", "Recording hasn’t started. Allow microphone access and try again."],
  ["Rekaman terlalu besar. Ulangi dengan pesanan lebih singkat.", "The recording is too large. Try a shorter order."],
  ["Rekaman terputus. Coba lagi atau ketik pesanan.", "Recording interrupted. Try again or type the order."],
  ["Rekaman kosong. Coba bicara lalu tekan selesai.", "The recording is empty. Speak your order, then select Finish."],
  ["Izinkan mikrofon di browser, lalu coba lagi. Kamu juga bisa mengetik pesanan.", "Allow microphone access in your browser and try again. You can also type the order."],
  ["Mikrofon tidak tersedia. Periksa perangkat atau ketik pesanan.", "Microphone unavailable. Check your device or type the order."],
  ["Rekaman harus berisi audio dan berukuran maksimal 3 MB.", "Choose a recording that contains audio and is 3 MB or smaller."],
  ["Permintaan terlalu besar. Gunakan rekaman maksimal 3 MB.", "The request is too large. Use a recording up to 3 MB."],
  ["Permintaan tidak valid. Periksa mode, teks, dan format audio.", "Invalid request. Check the mode, text and audio format."],
  ["Teks atau rekaman audio pesanan wajib disertakan.", "Type the order or provide an audio recording."],
  ["Format rekaman tidak valid.", "Invalid recording format."],
  ["Rekaman audio kosong atau tidak valid.", "The recording is empty or invalid."],
  ["Ukuran audio maksimal 3 MB.", "The audio file must be 3 MB or smaller."],
  ["ID menu demo tidak boleh ganda.", "Each demo item needs a unique ID."],
  ["Tambahkan menu aktif sebelum menggunakan pesanan suara.", "Add an active menu item before taking voice orders."],
  ["Pesanan audio membutuhkan konfigurasi Gemini. Gunakan input teks atau isi GOOGLE_GENERATIVE_AI_API_KEY.", "Audio orders require Gemini. Type the order or configure GOOGLE_GENERATIVE_AI_API_KEY."],
  ["AI suara demo belum diaktifkan di server. Gunakan input teks untuk sementara.", "Voice AI is disabled on the demo server. Type your order for now."],
  ["Audio belum dapat diproses. Ketik pesanan atau masukkan item secara manual; tidak ada transkrip yang dibuat.", "We couldn’t process the recording. No transcript was created. Type the order or add items manually."],
  ["Batas waktu AI tercapai. Pesanan diurai dari teks dengan katalog aktif workspace, bukan hasil model AI. Periksa sebelum konfirmasi.", "The AI request timed out. Laris matched your text to the active catalog locally. Review the order before confirming."],
  ["AI tidak tersedia. Pesanan diurai dari teks dengan katalog aktif workspace, bukan hasil model AI. Periksa sebelum konfirmasi.", "AI is unavailable. Laris matched your text to the active catalog locally. Review the order before confirming."],
  ["Gemini telah mengisi menu, jumlah, dan catatan. Periksa hasilnya, terima saran yang tepat, lalu konfirmasi ke keranjang.", "Gemini filled in the items, quantities and notes. Check the results and accept the correct suggestions before adding the order to the cart."],
  ["Katalog menu tidak valid atau ID ganda.", "The catalog is invalid or contains duplicate item IDs."],
  ["Pesanan maksimal 2.000 karakter.", "Orders can contain up to 2,000 characters."],
  ["Pesanan maksimal 50 baris.", "Orders can contain up to 50 lines."],
  ["Bukti pembayaran maksimal 50 frasa.", "Include up to 50 payment phrases."],
  ["Hasil pesanan tidak valid. Periksa kembali pesanan.", "The order details are invalid. Check the order again."],
  ["Usulan AI tidak valid.", "Invalid AI suggestion."],
  ["Usulan AI mengubah ucapan asli.", "The AI suggestion changed the original wording."],
  ["Ada bagian pesanan yang belum ditinjau.", "Part of the order still needs review."],
  ["Batas baris pesanan AI belum jelas.", "The AI couldn’t separate the order into individual items."],

  ["Permintaan terlalu besar. Gunakan foto maksimal 3 MB.", "The request is too large. Use a photo up to 3 MB."],
  ["Permintaan tidak valid. Periksa mode dan file gambar.", "Invalid request. Check the mode and image file."],
  ["File gambar nota wajib diunggah.", "Upload a receipt image."],
  ["Gambar kosong atau tidak valid.", "The image is empty or invalid."],
  ["Tambahkan bahan baku sebelum memindai nota pembelian.", "Add ingredients before scanning a purchase receipt."],
  ["Simulasi OCR demo lokal, bukan hasil pembacaan foto. OCR sungguhan tersedia di mode cloud setelah masuk.", "This demo uses sample data and does not read the photo. Sign in to cloud mode to scan real receipts."],
  ["Batas waktu pemindaian nota tercapai. Isi bahan, jumlah, dan total pembelian secara manual.", "The receipt scan timed out. Enter the ingredient, quantity and purchase total manually."],
  ["Nota belum dapat dibaca. Isi bahan, jumlah, dan total pembelian secara manual atau coba foto yang lebih jelas.", "Couldn’t read the receipt. Enter the ingredient, quantity and purchase total manually or try a clearer photo."],
]);

const amountLabels = new Map([
  ["Subtotal", "Subtotal"], ["Diskon", "Discount"], ["Total", "Total"],
  ["HPP", "Cost of goods sold"], ["Uang diterima", "Amount received"],
  ["Kebutuhan bahan", "Required ingredient quantity"], ["Jumlah pembelian", "Purchase quantity"],
  ["Total pembelian", "Purchase total"], ["Stok setelah pembelian", "Stock after purchase"],
]);

export function workspaceError(text: string): string {
  const translated = english.get(text);
  if (translated) return translated;

  const http = text.match(/^Permintaan AI gagal \(HTTP (\d{3})\)\.$/);
  if (http) return `AI request failed (HTTP ${http[1]}).`;
  const skipped = text.match(/^(\d+) baris dilewati karena satuan tidak dapat dikonversi dengan aman\.$/);
  if (skipped) return skipped[1] === "1"
    ? "Skipped 1 line because the unit couldn’t be converted reliably."
    : `Skipped ${skipped[1]} lines because the units couldn’t be converted reliably.`;

  const unknown = text.match(/^(Menu|Bahan) tidak dikenal: (.+)\.$/);
  if (unknown) return `Unknown ${unknown[1] === "Menu" ? "menu item" : "ingredient"} “${unknown[2]}”.`;
  const missing = text.match(/^Bahan resep tidak ditemukan: (.+)\.$/);
  if (missing) return `Recipe ingredient “${missing[1]}” was not found.`;
  const recipe = text.match(/^Bahan masih dipakai resep (?:menu )?(.+)\. Hapus atau ubah resep menu tersebut terlebih dahulu\.$/);
  if (recipe) return `This ingredient is still used in the recipe for ${recipe[1]}. Remove or edit that recipe first.`;
  const quantity = text.match(/^Jumlah dan total pembelian (.+) harus positif\.$/);
  if (quantity) return `The purchase quantity and total for ${quantity[1]} must be greater than zero.`;
  const unitCost = text.match(/^Biaya per unit (.+) melebihi batas sistem\.$/);
  if (unitCost) return `The unit cost of ${unitCost[1]} exceeds the system limit.`;
  const stock = text.match(/^Stok (.+) tidak cukup\. Tersedia (.+), dibutuhkan (.+)\.$/);
  if (stock) return `Insufficient stock of ${stock[1]}. ${stock[2]} available, ${stock[3]} needed.`;
  const cash = text.match(/^Uang tunai tidak cukup\. Total pembayaran Rp\s?(\d+(?:\.\d{3})*)\.$/);
  if (cash) return `Insufficient cash. The amount due is Rp${cash[1].replaceAll(".", ",")}.`;
  const amount = text.match(/^(.+) harus berupa angka (positif|non-negatif) yang valid\.$/);
  if (amount) {
    const label = amountLabels.get(amount[1]);
    if (label) return `${label} must be ${amount[2] === "positif" ? "greater than zero" : "zero or greater"}.`;
  }
  return text;
}
