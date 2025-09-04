const DEV_URL = "http://192.168.169.12:1990";
let PROD_URL = "production belum ada";

// Set NODE_ENV berdasarkan kondisi
const NODE_ENV = "development";
// const NODE_ENV = "production";

//Final BASE_URL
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
