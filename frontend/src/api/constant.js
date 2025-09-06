const DEV_URL = "http://192.168.169.12:1990";
let PROD_URL = "production belum ada";

// Set NODE_ENV berdasarkan kondisi
export const NODE_ENV = "development"; //nyimpan token di localStorage
// export const NODE_ENV = "mobile"; //nyimpan token di cookie
// export const NODE_ENV = "mobile";//nyimpan token dengan localStorage
// const NODE_ENV = "production";

//Final BASE_URL - selalu gunakan IP server karena backend hanya ada di sana
export const BASE_URL = NODE_ENV === "production" ? PROD_URL : DEV_URL;
export let siteKeyCloudflare = "0x4AAAAAABm0ajGlobtbdIIR";

export const APP_NAME = "E-Form SNB";
export const APP_DESC = "Sistem Workflow tracking status SNB";
export const NAMAPERUSAHAAN = "PT. Catur Sukses Internasional";

export const initialTempSourceData = {
  title: "",
  desc: "",
  keys: [],
};
