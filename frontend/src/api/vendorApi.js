import axiosInstance from "./axiosInstance";

const vendorApi = {
  getAllvendor: async () => {
    const res = await axiosInstance.get("/api/vendor/list");
    return res.data.data;
  },
  getById: async (id) => {
    const res = axiosInstance.get(`/api/vendor/findById/${id}`);
    return res.data;
  },
  create: async (data) => {
    const res = await axiosInstance.post("/api/vendor/create", data);
    return res.data;
  },
  edit: async (id, data) => {
    try {
      const res = await axiosInstance.put(`/api/vendor/edit/${id}`, data);
      return res.data;
    } catch (error) {
      throw error;
    }
  },
  delete: async (id) => {
    const res = axiosInstance.delete(`/api/vendor/delete/${id}`);
    return res.data;
  },
};

export default vendorApi;
