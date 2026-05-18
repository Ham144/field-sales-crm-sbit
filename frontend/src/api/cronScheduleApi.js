import axiosInstance from "./axiosInstance";

const cronScheduleApi = {
  // GET semua jadwal
  getAll: async () => {
    const res = await axiosInstance.get("/api/cron-schedule");
    return res.data;
  },

  // GET satu jadwal
  getById: async (id) => {
    const res = await axiosInstance.get(`/api/cron-schedule/${id}`);
    return res.data;
  },

  // POST buat jadwal baru
  create: async (body) => {
    const res = await axiosInstance.post("/api/cron-schedule", body);
    return res.data;
  },

  // PUT update jadwal
  update: async (id, body) => {
    const res = await axiosInstance.put(`/api/cron-schedule/${id}`, body);
    return res.data;
  },

  // DELETE hapus jadwal
  remove: async (id) => {
    const res = await axiosInstance.delete(`/api/cron-schedule/${id}`);
    return res.data;
  },

  // POST trigger manual
  trigger: async (id) => {
    const res = await axiosInstance.post(`/api/cron-schedule/${id}/trigger`);
    return res.data;
  },
};

export default cronScheduleApi;
