import axiosInstance from "./axiosInstance";

const configApi = {
  getAllConfig: async () => {
    const response = await axiosInstance.get(`/so/api/config/all`);
    return response.data;
  },
  updateAllConfig: async (body) => {
    const response = await axiosInstance.put(`/so/api/config/all`, body);
    return response.data;
  },
  testSMTP: async (body) => {
    const response = await axiosInstance.post(`/so/api/config/smtp/test`, body);
    return response.data;
  },
};

export default configApi;
