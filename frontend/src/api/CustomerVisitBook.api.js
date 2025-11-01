import axiosInstance from "./axiosInstance";

export const CustomerVisitBookApi = {
  bookToggle: async ({ customerId, visitDate }) => {
    const res = await axiosInstance.post("/api/customer-book/toggle", {
      customer: customerId,
      visitDate,
    });
    return res.data;
  },
  showCustomer: async (customerId, year, month) => {
    const res = await axiosInstance.get(
      "/api/customer-book/show-customer-booked",
      {
        params: {
          customerId,
          year,
          month,
        },
      }
    );
    return res.data;
  },
  getBookingsByDate: async (date) => {
    const res = await axiosInstance.get("/api/customer-book/bookings-by-date", {
      params: {
        date,
      },
    });
    return res.data;
  },
  getTodayToVisit: async () => {
    const res = await axiosInstance.get("/api/customer-book/today-to-visit");
    return res.data;
  },
};
