import axiosInstance from "./axiosInstance";

const SalesOrderApi = {
  requestSalesOrder: async (body) => {
    const response = await axiosInstance.post(
      `/so/api/v1/salesOrder/new`,
      body
    );
    return response;
  },
  getAllSalesOrder: async (searchKey) => {
    const response = await axiosInstance.get(
      `/so/api/v1/salesOrder/list?searchKey=${searchKey}`
    );
    return response;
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
    return response;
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
    return response;
  },
};

export default SalesOrderApi;
