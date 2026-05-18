import axios from "axios";

const client = axios.create({
  baseURL: `${
    process.env.NODE_ENV == "production"
      ? process.env.MIDCSI_BASE_URL_PROD
      : process.env.MIDCSI_BASE_URL_DEV
  }/api/v1/sot/organization`,
  headers: {
    "x-api-key": process.env.MIDCSI_API_KEY,
  },
});

export const organizationService = {
  // Find single organization by ID
  async findById(id) {
    try {
      const res = await client.get(`/findById/${id}`);
      return res.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // Find single organization by name
  async findByName(name) {
    try {
      const res = await client.get(`/findByName/${name}`);
      return res.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // Find multiple organizations by IDs (bulk)
  async findManyByIds(ids = []) {
    try {
      const res = await client.post(`/findManyByIds`, { ids });
      return res.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // Get organization owners
  async getOwners(orgId) {
    try {
      const res = await client.get(`/getOwners/${orgId}`);
      return res.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // Get organization members
  async getMembers(orgId) {
    try {
      const res = await client.get(`/getMembers/${orgId}`);
      return res.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  async findAll() {
    try {
      const res = await client.get(`/getAllOrg`);
      return res.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },
  async updateConfig(id, body) {
    try {
      const res = await client.put(`/updateConfig/${id}`, body);
      return res.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
};
