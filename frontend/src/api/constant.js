// Set NODE_ENV berdasarkan kondisi
const hostname = window?.location?.hostname;

export const NODE_ENV =
  hostname === "s-bit2.muara.co.id" ? "production" : "development";

// export const NODE_ENV = "development";

// export const NODE_ENV = "mobile"; //nyimpan token di cookie
// export const NODE_ENV = "mobile";//nyimpan token dengan localStorage
// const NODE_ENV = "production";

/** SOAP config UI sudah pindah ke service terpisah */
export const SOAP_CONFIG_URL =
  NODE_ENV === "production"
    ? "http://192.168.169.3:7047/konfigurasi-soap"
    : "http://192.168.169.12:5174/konfigurasi-soap";

//Final BASE_URL - selalu gunakan IP server karena backend hanya ada di sana
export const BASE_URL = "";

export const getFileUrl = (path) => {
  if (!path) return "";
  if (
    path.startsWith("http") ||
    path.startsWith("data:") ||
    path.startsWith("blob:")
  )
    return path;

  // Pastikan path diawali dengan satu slash
  const cleanPath = path.startsWith("/") ? path : `/${path}`;

  // Jika kita berada di domain s-bit2, arahkan ke backend s-bit (via proxy s-bit2)
  if (window?.location?.hostname === "s-bit2.muara.co.id") {
    return `https://s-bit2.muara.co.id${cleanPath}`;
  }

  // Selain itu, gunakan path absolut (root-relative)
  // Ini akan secara otomatis menggunakan origin saat ini dan
  // menghindari masalah path relatif seperti /status/isOnlyPreview/uploads/...
  return cleanPath;
};

export let siteKeyCloudflare = "0x4AAAAAABm0ajGlobtbdIIR";

export const APP_NAME = "S-BIT";
export const APP_DESC = "Sistem Perencanaan dan Pelacakan Kunjungan Pelanggan";
export const NAMAPERUSAHAAN = "PT. Catur Sukses Internasional";

export const initialTempSourceData = {
  title: "",
  desc: "",
  keys: [],
};

export const tipeInputs = [
  "text",
  "number",
  "date",
  "signature",
  "image",
  "pdf",
  "table",
  "select",
  "multipleCheckbox",
  "textArea",
  "helper",
  "putOrder",
  "star",
];

export const bulan = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
];

export const collectDataFromForCron = [
  "last_week",
  "last_month",
  "current month",
  "current week",
  "current day",
  "current year",
];
