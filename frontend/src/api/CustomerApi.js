import axiosInstance from "./axiosInstance";

/* Note: Customer standalone bukan didapat dari external backend.
 */
const CustomerApi = {
  createCustomer: async (body) => {
    try {
      const res = await axiosInstance.post(
        `/api/customer/createCustomer`,
        body,
      );
      return res.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },
  getAllCustomer: async (searchKey) => {
    const params = new URLSearchParams();
    if (searchKey) params.append("searchKey", searchKey);
    const res = await axiosInstance.get(`/api/customer/list`, { params });
    return res.data;
  },
  exportCustomer: async () => {
    const params = new URLSearchParams();
    const res = await axiosInstance.get(`/api/customer/export`);
    return res.data;
  },
  externalGetAllCustomers: async (searchKey, page = 1, limit = 10) => {
    const skip = (Number(page) - 1) * Number(limit);
    const params = new URLSearchParams();
    if (searchKey) params.set("searchKey", searchKey);
    params.set("skip", String(skip));
    params.set("limit", String(limit));
    const response = await axiosInstance.get(
      `/so/api/v1/customer/list?${params.toString()}`,
    );
    return response.data;
  },
  getCustomerQR: async (No) => {
    try {
      const res = await axiosInstance.get(
        `/api/customer/getQR/${encodeURIComponent(No)}`,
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
  externalGetByNo: async (no) => {
    const response = await axiosInstance.get(
      `/so/api/v1/customer/getByNo/${no}`,
    );
    return response.data;
  },
  // customer detail api's
  getCustomerDetailInfo: async (No) => {
    const res = await axiosInstance.get(`/api/customer/customer-detail/${No}`);
    return res.data;
  },
  customerGallery: async ({ No, page }) => {
    const params = new URLSearchParams();
    params.append("page", page);
    const res = await axiosInstance.get(
      `/api/customer/customer-gallery/${No}`,
      {
        params,
      },
    );
    return res?.data?.data;
  },
  laporanPush: async ({ No, laporan }) => {
    const res = await axiosInstance.post(`/api/customer/laporan/push/${No}`, {
      laporan,
    });
    return res.data;
  },
  historySoCustomer: async ({ No }) => {
    const res = await axiosInstance.get(
      `/api/customer/history-so-customer/${No}`,
    );
    return res.data;
  },
  // customer detail api's END
  printEscPos: async ({ No, ip, port, printerModel }) => {
    const res = await axiosInstance.post("/api/customer/print-esc-pos/" + No, {
      ip,
      port,
      printerModel,
    });
    return res.data;
  },
  printTSPL: async ({ Nos, ip, port }) => {
    const res = await axiosInstance.post("/api/customer/print-tspl", {
      Nos,
      ip,
      port,
    });
    return res.data;
  },
  printMasalEscPos: async ({ Nos, ip, port, printerModel = "EPSON" }) => {
    const res = await axiosInstance.post("/api/customer/print-esc-pos-bulk", {
      Nos,
      ip,
      port,
      printerModel,
    });
    return res.data;
  },
  registerNewGallery: async (body) => {
    const res = await axiosInstance.post(
      "/api/customer/customer-gallery",
      body,
    );
    return res.data;
  },
  updateOne: async (body) => {
    const res = await axiosInstance.put(`/api/customer/updateOne`, body);
    return res.data;
  },
  decideLocation: async (body) => {
    const res = await axiosInstance.post(
      `/api/customer/coordinates/decide`,
      body,
    );
    return res.data;
  },
  deleteCustomer: async ({ No }) => {
    const res = await axiosInstance.delete(`/api/customer/delete/${No}`);
    return res.data;
  },
};

export default CustomerApi;
