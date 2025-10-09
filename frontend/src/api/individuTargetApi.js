import axiosInstance from "./axiosInstance";

const individuTargetApi = {
  create: async ({ mode, interval, targetNumber, expiredAt, userIds }) => {
    const res = await axiosInstance.post(`/api/individu-target/`, {
      mode,
      interval,
      targetNumber,
      expiredAt,
      userIds,
    });
    return res.data;
  },
  //my-target (berat)
  get: async ({ userId } = {}) => {
    const res = await axiosInstance.get(`/api/individu-target/`, {
      params: userId ? { userId } : undefined,
    });
    return res.data;
  },
  all: async ({ page = 1, searchKey = "" }) => {
    const params = new URLSearchParams();
    if (searchKey) params.append("searchKey", searchKey);
    params.append("page", page.toString());
    const res = await axiosInstance.get(`/api/individu-target/all`, {
      params,
    });
    return res.data;
  },
  myTargetCheck: async ({ userId } = {}) => {
    const res = await axiosInstance.get(`/api/individu-target/`, {
      params: userId ? { userId } : undefined,
    });
    return res.data;
  },
  delete: async ({ userIds } = {}) => {
    const res = await axiosInstance.delete(`/api/individu-target/`, {
      data: userIds ? { userIds } : undefined,
    });
    return res.data;
  },
};

export default individuTargetApi;
