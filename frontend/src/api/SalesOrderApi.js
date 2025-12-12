import axiosInstance from "./axiosInstance";

const SalesOrderApi = {
  requestSalesOrder: async (body) => {
    const response = await axiosInstance.post(
      `/so/api/v1/salesOrder/new`,
      body
    );
    return response;
  },
  getAllSalesOrder: async ({
    searchKey,
    page,
    isPending,
    return_valueType,
  }) => {
    const params = new URLSearchParams();
    if (searchKey) params.append("searchKey", searchKey);
    if (page) params.append("page", page);
    if (isPending) params.append("isPending", isPending);
    if (return_valueType) params.append("return_valueType", return_valueType);

    const response = await axiosInstance.get(`/so/api/v1/salesOrder/list`, {
      params,
    });
    return response.data;
  },
  createTempSO: async (body) => {
    const response = await axiosInstance.put(
      `/so/api/v1/salesOrder/temp/create`,
      body
    );
    return response;
  },
  getTempSO: async (customerId) => {
    const response = await axiosInstance.get(
      `/so/api/v1/salesOrder/temp/collect?customerId=${customerId}`
    );
    return response.data;
  },
  getById: async (id) => {
    const response = await axiosInstance.get(
      `/so/api/v1/salesOrder/getById/${id}`
    );
    return response;
  },
  SOHistoryByCustomerNo: async ({ no, from, to }) => {
    const searchParams = new URLSearchParams();

    searchParams.append("from", from);
    searchParams.append("to", to);

    const res = await axiosInstance.get(
      `/so/api/v1/salesOrder/SOHistoryByCustomerNo/${no}`,
      {
        params: searchParams,
      }
    );
    return res.data;
  },
  tempDeleteById: async (id) => {
    const response = await axiosInstance.delete(
      `/so/api/v1/salesOrder/temp/delete/${id}`
    );
    // Some backends return 204 No Content for DELETE, which axios exposes as ""
    // Normalize to a useful result so callers don't have to special-case empty strings
    if (response.status === 204 || response.data === "") {
      return { success: true, status: response.status };
    }
    return response.data;
  },
  getStatusNav: async (return_value) => {
    const params = new URLSearchParams();
    params.append("return_value", return_value);
    const response = await axiosInstance.get(
      "/so/api/v1/salesOrder/statusNav",
      {
        params,
      }
    );
    return response?.data;
  },
  getPreviewDownloadSO: async (month, return_valueType) => {
    const res = await axiosInstance.get("/so/api/v1/salesOrder/download", {
      params: { month, preview: true, return_valueType },
    });
    return res.data;
  },
  downloadSOperMonth: async (month, return_valueType) => {
    const res = await axiosInstance.get("/so/api/v1/salesOrder/download", {
      params: { month, return_valueType },
    });
    return res.data;
  },
  cancelSO: async (id) => {
    const params = new URLSearchParams();
    params.append("id", id);
    const response = await axiosInstance.delete(
      `/so/api/v1/salesOrder/delete`,
      { params }
    );
    return response;
  },
};

export default SalesOrderApi;
