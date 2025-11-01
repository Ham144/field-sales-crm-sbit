import axios from "axios";
import "dotenv/config";

export const externalGetUserInfo = async (req, res) => {
  if (!req?.user._id) {
    return res.status(401).json({
      success: false,
      message: "Akses tidak sah. User ID tidak ditemukan.",
    });
  }

  //ambil data user dari source of truth  external
  const response = await axios({
    method: "GET",
    url: `${
      process.env.NODE_ENV == "production"
        ? process.env.MIDCSI_BASE_URL_PROD
        : process.env.MIDCSI_BASE_URL_DEV
    }/api/auth/getUserInfo`,
    headers: {
      ...req.headers,
      host: undefined, // jangan kirim header host
    },
    data: req.body, // body ikut diteruskan
    validateStatus: () => true, // biar error juga tetap diterusin
  });

  if (response.status > 299) {
    return res.status(response.status).json(response.data);
  }
  const { userInfo } = response?.data;
  return userInfo;
};

const client = axios.create({
  baseURL: `${
    process.env.NODE_ENV == "production"
      ? process.env.MIDCSI_BASE_URL_PROD
      : process.env.MIDCSI_BASE_URL_DEV
  }/api/v1/sot/user`,
  headers: {
    "x-api-key": process.env.MIDCSI_API_KEY,
  },
});

export const userService = {
  // Find single user by ID
  async findById(id) {
    try {
      const res = await client.get(`/findById/${String(id)}`);
      return res.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // Find single user by username
  async findByUsername(username) {
    if (!username) {
      return null;
    }
    try {
      const res = await client.get(`/findByUsername/${username}`);
      return res.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // Find multiple users by IDs (bulk)
  async findManyByIds(ids = []) {
    try {
      const res = await client.post(`/findManyByIds`, { ids });
      return res.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // Find users by organization
  async findByOrganization(orgId) {
    try {
      const res = await client.get(`/findByOrganization/${orgId}`);
      return res.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // Find users by department
  // async findByDepartment(deptId) {
  //   try {
  //     const res = await client.get(`/findByDepartment/${deptId}`);
  //     return res.data;
  //   } catch (err) {
  //     throw err.response?.data || err;
  //   }
  // },
};
