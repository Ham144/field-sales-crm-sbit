import axios from "axios";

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

const client = axios.create({
  baseURL: `${
    process.env.NODE_ENV == "production"
      ? process.env.MIDCSI_BASE_URL_PROD
      : process.env.MIDCSI_BASE_URL_DEV
  }/api/v1/sot/organization`,
  headers: {
    "x-api-key": process.env.MIDCSI_API_KEY,
  },
  timeout: 30000,
});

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
  const data = err.response?.data;
  if (typeof data === "string" && data.includes("Cannot PUT")) {
    return new Error(
      "Endpoint updateConfig belum tersedia di server MIDCSI. Deploy ulang service MIDCSI (ninth) terbaru."
    );
  }
  if (data?.message) return new Error(data.message);
  if (typeof data === "string" && data.length < 200) return new Error(data);
  return err;
}

export const organizationService = {
  async findById(id) {
    try {
      const res = await client.get(`/findById/${id}`);
      return res.data;
    } catch (err) {
      throw formatMidcsiError(err);
    }
  },

  async findByName(name) {
    try {
      const res = await client.get(`/findByName/${name}`);
      return res.data;
    } catch (err) {
      throw formatMidcsiError(err);
    }
  },

  async findManyByIds(ids = []) {
    try {
      const res = await client.post(`/findManyByIds`, { ids });
      return res.data;
    } catch (err) {
      throw formatMidcsiError(err);
    }
  },

  async getOwners(orgId) {
    try {
      const res = await client.get(`/getOwners/${orgId}`);
      return res.data;
    } catch (err) {
      throw formatMidcsiError(err);
    }
  },

  async getMembers(orgId) {
    try {
      const res = await client.get(`/getMembers/${orgId}`);
      return res.data;
    } catch (err) {
      throw formatMidcsiError(err);
    }
  },

  async findAll() {
    try {
      const res = await client.get(`/getAllOrg`);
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
      const res = await client.put(`/updateConfig/${id}`, filteredData);
      return res.data?.data ?? res.data;
    } catch (err) {
      throw formatMidcsiError(err);
    }
  },
};
