const DEV_URL = "";
let PROD_URL = "production belum ada";

// Set NODE_ENV berdasarkan kondisi
export const NODE_ENV = "development"; //nyimpan token di localStorage
// export const NODE_ENV = "mobile"; //nyimpan token di cookie
// export const NODE_ENV = "mobile";//nyimpan token dengan localStorage
// const NODE_ENV = "production";

//Final BASE_URL - selalu gunakan IP server karena backend hanya ada di sana
export const BASE_URL = NODE_ENV === "production" ? PROD_URL : DEV_URL;
export let siteKeyCloudflare = "0x4AAAAAABm0ajGlobtbdIIR";

export const APP_NAME = "SMD Web-app";
export const APP_DESC = "Sistem Workflow Distribusi builder & SMD logs";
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
  "put order",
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
