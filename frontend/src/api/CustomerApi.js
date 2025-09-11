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
    try {
      const res = await axiosInstance.get(`/api/customer/getAllCustomer`);
      return res.data;
    } catch (error) {
      throw error.response?.data || error;
    }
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
};

export default CustomerApi;
