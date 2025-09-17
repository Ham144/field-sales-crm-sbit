import axiosInstance from "./axiosInstance";
import { NODE_ENV } from "./constant";

//login LDAP
export const loginLdap = async (body) => {
  const response = await axiosInstance.post(`/api/auth/login/ldap`, body);
  return response; // ✅ Return full response
};

export const loginApp = async (body) => {
  const response = await axiosInstance.post(`/api/auth/login/app`, body);
  return response; // ✅ Return full response
};

export const register = async (body) => {
  const response = await axiosInstance.post(
    "/api/auth/multi-tenant/register",
    body
  );
  return response?.data;
};

export const createAppUser = async (body) => {
  const response = await axiosInstance.post("/api/auth/createAppUser", body);
  return response.data;
};

export const getUserInfo = async () => {
  try {
    const response = await axiosInstance.get(`/api/auth/getUserInfo`);
    return response?.data;
  } catch (error) {
    // Jangan log error jika 401 karena itu normal saat user belum login
    if (error.response?.status !== 401) {
      console.log("getUserInfo error:", error);
    }
    return null; // Return null instead of false untuk konsistensi
  }
};

export const getAllAccount = async () => {
  const response = await axiosInstance.get(`/api/auth/getAllAccount`);
  return response.data;
};

//mostly update role
export const updateUser = async (body) => {
  const response = await axiosInstance.put(`/api/auth/updateUser`, body);
  return response.data;
};

export const getUserById = async (id) => {
  const response = await axiosInstance.get(`/api/auth/getUserById/${id}`);
  return response?.data;
};

export const takeOverUser = async (body) => {
  const res = await axiosInstance.put(`/api/auth/takeOverUser`, body);
  return res.data;
};

export const switchOrg = async (body) => {
  const res = await axiosInstance.post(`/api/auth/switchOrg`, body);
  return res.data;
};

export const resetPassword = async (body) => {
  const res = await axiosInstance.put(`/api/auth/resetPassword`, body);
  return res.data;
};

export const deleteAppUser = async (id) => {
  const response = await axiosInstance.delete(`/api/auth/deleteAppUser/${id}`);
  return response.data;
};

export const verifyOTPwhatsapp = async (body) => {
  const response = await axiosInstance.post(`/api/auth/verify/whatsapp`, body);
  return response.data;
};

export const resendOtpWhatsapp = async (body) => {
  const response = await axiosInstance.post(
    "/api/auth/resendOtpWhatsapp",
    body
  );
  return response.data;
};

export const logout = async () => {
  // Hapus token dari localStorage juga (hanya untuk mode mobile/development)
  if (NODE_ENV === "mobile" || NODE_ENV === "development") {
    localStorage.removeItem("authToken");
    console.log("🗑️ Token dihapus dari localStorage");
  }

  const response = await axiosInstance.delete(`/api/auth/logout`);
  return response.data;
};
