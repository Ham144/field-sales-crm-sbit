import axiosInstance from "./axiosInstance";

const CustomerApi = {
  createCustomer: async (body) => {
    try {
      const res = await axiosInstance.post(
        `/api/customer/createCustomer`,
        body
      );
      return res.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },
  getAllCustomer: async () => {
    const res = await axiosInstance.get(`/api/customer/list`);
    return res.data;
  },
  getCustomerQR: async (No) => {
    try {
      const res = await axiosInstance.get(
        `/api/customer/getQR/${encodeURIComponent(No)}`
      );
      return res.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },
  scanQr: async (payload) => {
    try {
      const res = await axiosInstance.post(`/api/customer/scanQr`, { payload });
      return res.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },
  PostCustomerDetailByNo: async (No) => {
    const res = await axiosInstance.post("/api/customer/getByNo", { No });
    return res.data;
  },
};

export default CustomerApi;
