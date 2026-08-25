import axiosInstance from "./axiosInstance";

export const IntegrationAPI = {
  list: async () => {
    const res = await axiosInstance.get("/so/api/asThirdParty/integration");
    return res.data;
  },
  delete: async (id) => {
    const res = await axiosInstance.delete(
      `/so/api/asThirdParty/integration/${id}`,
    );
    return res;
  },
  generate: async (formData) => {
    const res = await axiosInstance.post(
      "/so/api/asThirdParty/integration",
      formData,
    );
    return res.data;
  },
};
