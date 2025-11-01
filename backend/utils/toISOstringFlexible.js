/**
 * Convert a flexible date string to ISO format (YYYY-MM-DDTHH:mm:ss.sssZ)
 * Supports formats like:
 *  - DD/MM/YYYY
 *  - DD-MM-YYYY
 *  - YYYY-MM-DD
 *  - YYYY/DD/MM
 *  - MM/DD/YYYY
 *  - etc.
 */
export function toISOStringFlexible(dateStr) {
  if (!dateStr) return null;

  // Ganti semua pemisah ke "-"
  const normalized = dateStr.replace(/[\/\.]/g, "-").trim();

  const parts = normalized.split("-");
  if (parts.length !== 3) {
    throw new Error(`Format tanggal tidak dikenali: ${dateStr}`);
  }

  let day, month, year;

  // Coba deteksi posisi tahun (4 digit)
  const yearIndex = parts.findIndex((p) => p.length === 4);
  if (yearIndex === -1) {
    throw new Error(`Tidak ditemukan tahun dalam ${dateStr}`);
  }

  // Deteksi pola
  if (yearIndex === 0) {
    // YYYY-MM-DD atau YYYY-DD-MM
    year = parseInt(parts[0]);
    const [a, b] = [parseInt(parts[1]), parseInt(parts[2])];

    // Jika bagian pertama > 12 → berarti DD-MM
    if (a > 12) {
      day = a;
      month = b;
    } else {
      month = a;
      day = b;
    }
  } else if (yearIndex === 2) {
    // DD-MM-YYYY atau MM-DD-YYYY
    year = parseInt(parts[2]);
    const [a, b] = [parseInt(parts[0]), parseInt(parts[1])];

    // Jika pertama > 12 → berarti DD-MM
    if (a > 12) {
      day = a;
      month = b;
    } else {
      month = a;
      day = b;
    }
  } else {
    throw new Error(`Format tanggal tidak dikenali: ${dateStr}`);
  }

  // Validasi dasar
  if (isNaN(day) || isNaN(month) || isNaN(year)) {
    throw new Error(`Tanggal tidak valid: ${dateStr}`);
  }

  // Buat objek Date (UTC)
  const dateObj = new Date(Date.UTC(year, month - 1, day));

  // Return ISO string
  return dateObj.toISOString();
}
