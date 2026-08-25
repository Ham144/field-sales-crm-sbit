import axios from "axios";

const PUBLIC_REDIRECT_HOSTS = new Set([
  "s-bit.muara.co.id",
  "s-bit2.muara.co.id",
  "midcsi.muara.co.id",
]);

function normalizeEnvValue(v) {
  if (v == null) return "";
  const s = String(v).trim();
  if (
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'"))
  ) {
    return s.slice(1, -1).trim();
  }
  return s;
}

function isProductionEnv() {
  return normalizeEnvValue(process.env.NODE_ENV).toLowerCase() === "production";
}

export function getMidcsiBaseUrl() {
  const override = normalizeEnvValue(process.env.MIDCSI_BASE_URL);
  if (override) return override.replace(/\/$/, "");

  const prod = normalizeEnvValue(process.env.MIDCSI_BASE_URL_PROD);
  const dev = normalizeEnvValue(process.env.MIDCSI_BASE_URL_DEV);

  if (isProductionEnv()) return prod || dev;
  return dev || prod;
}

function rewritePublicRedirect(location, midcsiBaseUrl) {
  if (!location) return location;

  try {
    const parsed = new URL(location, midcsiBaseUrl);
    if (!PUBLIC_REDIRECT_HOSTS.has(parsed.hostname)) return location;

    const base = new URL(midcsiBaseUrl);
    parsed.protocol = base.protocol;
    parsed.hostname = base.hostname;
    parsed.port = base.port;
    return parsed.href;
  } catch {
    return location;
  }
}

function createMidcsiApi() {
  const midcsiBaseUrl = getMidcsiBaseUrl();
  const organizationBase = `${midcsiBaseUrl}/api/v1/sot/organization`;

  const client = axios.create({
    headers: {
      "x-api-key": process.env.MIDCSI_API_KEY,
    },
    timeout: 30000,
    maxRedirects: 0,
    validateStatus: () => true,
  });

  async function request(method, path, data) {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    let url = `${organizationBase}${normalizedPath}`;

    let res = await client.request({ method, url, data });

    if ([301, 302, 307, 308].includes(res.status) && res.headers?.location) {
      const nextUrl = rewritePublicRedirect(
        new URL(res.headers.location, url).href,
        midcsiBaseUrl
      );
      res = await client.request({ method, url: nextUrl, data });
    }

    if (res.status >= 400) {
      const err = new Error(
        typeof res.data === "string"
          ? res.data
          : res.data?.message || `MIDCSI HTTP ${res.status}`
      );
      err.response = res;
      throw err;
    }

    return res;
  }

  return {
    get: (path) => request("GET", path),
    post: (path, data) => request("POST", path, data),
    put: (path, data) => request("PUT", path, data),
  };
}

const CONFIG_UPDATE_BLOCKLIST = new Set([
  "_id",
  "organizationName",
  "owners",
  "members",
  "createdBy",
  "isDisabled",
  "createdAt",
  "updatedAt",
  "__v",
]);

const api = createMidcsiApi();

function filterConfigPayload(body) {
  return Object.fromEntries(
    Object.entries(body || {}).filter(
      ([key, value]) =>
        !CONFIG_UPDATE_BLOCKLIST.has(key) &&
        value !== "" &&
        value !== null &&
        value !== undefined
    )
  );
}

function formatMidcsiError(err) {
  if (err.code === "ENOTFOUND" && /muara\.co\.id/.test(err.hostname || "")) {
    return new Error(
      `Gagal menghubungi MIDCSI: redirect ke ${err.hostname} tidak dapat di-resolve. Pastikan MIDCSI_BASE_URL mengarah ke IP internal.`
    );
  }

  const data = err.response?.data;
  if (typeof data === "string" && data.includes("Cannot PUT")) {
    return new Error(
      "Endpoint updateConfig belum tersedia di server MIDCSI. Deploy ulang service MIDCSI (ninth) terbaru."
    );
  }
  if (data?.message) return new Error(data.message);
  if (typeof data === "string" && data.length < 200) return new Error(data);
  if (err.message) return new Error(err.message);
  return err;
}

function isSmtpConfigRouteMissing(err) {
  const status = err.response?.status;
  const body = err.response?.data;
  return (
    status === 404 ||
    (typeof body === "string" &&
      body.includes("Cannot GET") &&
      body.includes("smtpConfig"))
  );
}

function normalizeOrgId(id) {
  if (id == null) return "";
  if (typeof id === "object" && id._id != null) return String(id._id);
  return String(id);
}

function unwrapOrgPayload(payload) {
  if (typeof payload === "string") {
    try {
      payload = JSON.parse(payload);
    } catch {
      return null;
    }
  }

  if (payload == null || typeof payload !== "object" || Array.isArray(payload)) {
    return null;
  }
  
  if (
    payload.data &&
    typeof payload.data === "object" &&
    !Array.isArray(payload.data)
  ) {
    return payload.data;
  }

  return payload;
}

const SMTP_FIELD_KEYS = [
  "EMAIL_HOST",
  "EMAIL_PORT",
  "EMAIL_SECURE",
  "EMAIL_USER",
  "EMAIL_PASS",
];

function pickSmtpFields(source = {}) {
  return Object.fromEntries(
    SMTP_FIELD_KEYS.filter(
      (key) => source[key] !== undefined && source[key] !== null && source[key] !== ""
    ).map((key) => [key, source[key]])
  );
}

export const organizationService = {
  async findById(id) {
    try {
      const res = await api.get(`/findById/${normalizeOrgId(id)}`);
      return unwrapOrgPayload(res.data);
    } catch (err) {
      throw formatMidcsiError(err);
    }
  },

  /** Ambil SMTP langsung dari DB MIDCSI (smtpConfig + findById). */
  async getSmtpConfig(id) {
    const orgId = normalizeOrgId(id);
    let smtpFields = {};
    let orgFields = {};

    try {
      const smtpRes = await api.get(`/smtpConfig/${orgId}`);
      smtpFields = pickSmtpFields(unwrapOrgPayload(smtpRes.data) || {});
    } catch (err) {
      if (!isSmtpConfigRouteMissing(err)) {
        throw formatMidcsiError(err);
      }
    }

    try {
      const findRes = await api.get(`/findById/${orgId}`);
      const raw = unwrapOrgPayload(findRes.data);
      if (raw) orgFields = raw;
    } catch (err) {
      throw formatMidcsiError(err);
    }

    if (!orgFields._id && !smtpFields.EMAIL_HOST && !orgFields.EMAIL_HOST) {
      throw new Error(
        `Organisasi ${orgId} tidak ditemukan di MIDCSI (${getMidcsiBaseUrl()}).`
      );
    }

    // smtpConfig menang untuk kredensial; findById melengkapi sisanya
    return { ...orgFields, ...smtpFields, _id: orgFields._id || orgId };
  },

  async findByName(name) {
    try {
      const res = await api.get(`/findByName/${name}`);
      return res.data;
    } catch (err) {
      throw formatMidcsiError(err);
    }
  },

  async findManyByIds(ids = []) {
    try {
      const res = await api.post(`/findManyByIds`, { ids });
      return res.data;
    } catch (err) {
      throw formatMidcsiError(err);
    }
  },

  async getOwners(orgId) {
    try {
      const res = await api.get(`/getOwners/${orgId}`);
      return res.data;
    } catch (err) {
      throw formatMidcsiError(err);
    }
  },

  async getMembers(orgId) {
    try {
      const res = await api.get(`/getMembers/${orgId}`);
      return res.data;
    } catch (err) {
      throw formatMidcsiError(err);
    }
  },

  async findAll() {
    try {
      const res = await api.get(`/getAllOrg`);
      return res.data;
    } catch (error) {
      throw formatMidcsiError(error);
    }
  },

  async updateConfig(id, body) {
    const filteredData = filterConfigPayload(body);

    if (!Object.keys(filteredData).length) {
      throw new Error("Tidak ada field konfigurasi yang diperbarui.");
    }

    try {
      const res = await api.put(`/updateConfig/${id}`, filteredData);
      return res.data?.data ?? res.data;
    } catch (err) {
      throw formatMidcsiError(err);
    }
  },
};
