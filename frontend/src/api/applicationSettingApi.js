import axiosInstance from "./axiosInstance";

const ApplicationSettingsApi = {
  get: async () => {
    const res = await axiosInstance.get(`/api/applicationSettings`);
    return res.data;
  },
  update: async (data) => {
    const res = await axiosInstance.put(
      `/api/applicationSettings/updateSetting`,
      data
    );
    return res.data;
  },
};

export default ApplicationSettingsApi;
