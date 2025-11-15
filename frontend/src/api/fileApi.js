import axiosInstance from "./axiosInstance";

const FileApi = {
  uploadImage: async (formData) => {
    const res = await axiosInstance.post("/api/file/upload/img", formData);
    return res.data;
  },
  cancelImage: async (url) => {
    const params = new URLSearchParams();
    params.append("url", url);
    const res = await axiosInstance.delete(`/api/file/upload/cancel`, {
      params,
    });
    return res.data;
  },
};

export default FileApi;
