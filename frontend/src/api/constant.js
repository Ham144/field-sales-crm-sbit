// Set NODE_ENV berdasarkan kondisi
const hostname = window?.location?.hostname;

export const NODE_ENV =
  hostname === "s-bit.muara.co.id" ? "production" : "development";

// export const NODE_ENV = "development";

// export const NODE_ENV = "mobile"; //nyimpan token di cookie
// export const NODE_ENV = "mobile";//nyimpan token dengan localStorage
// const NODE_ENV = "production";

//Final BASE_URL - selalu gunakan IP server karena backend hanya ada di sana
export const BASE_URL = NODE_ENV == "production" ? "" : "";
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
