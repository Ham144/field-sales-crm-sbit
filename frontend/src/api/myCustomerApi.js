import axiosInstance from "./axiosInstance";

const myCustomerApi = {
  assign: async (data) => {
    const res = await axiosInstance.post(`/api/my-customer/assign`, data);
    return res.data;
  },

  getList: async ({ page = 0, searchKey = "" } = {}) => {
    const params = new URLSearchParams();
    if (page) params.append("page", page);
    if (searchKey) params.append("searchKey", searchKey);

    const res = await axiosInstance.get(
      `/api/my-customer/list?${params.toString()}`
    );
    return res.data;
  },

  getMyCustomer: async () => {
    const res = await axiosInstance.get(`/api/my-customer/my`);
    return res.data;
  },

  update: async (id, data) => {
    const res = await axiosInstance.put(`/api/my-customer/update/${id}`, data);
    return res.data;
  },

  delete: async (id) => {
    const res = await axiosInstance.delete(`/api/my-customer/delete/${id}`);
    return res.data;
  },
};

export default myCustomerApi;
