import axios from "axios";
import "dotenv/config";

export const externalGetProductData = async (req, res) => {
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
  }/api/v1/product/sot`,
  headers: {
    "x-api-key": process.env.MIDCSI_API_KEY,
  },
});

export const productService = {
  // Find single user by ID
  async findById(id) {
    try {
      const res = await client.get(`/findById/${id}`);
      return res.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // Find single user by username
  async findByNo(no) {
    try {
      const res = await client.get(`/findByUsername/${no}`);
      return res.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // Find multiple users by IDs (bulk)
  async findByNos({ nos }) {
    try {
      if (nos.length === 0) {
        console.log("array required");
        return [];
      }
      const res = await client.post(`/findByNos`, { nos });
      return res.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
};
