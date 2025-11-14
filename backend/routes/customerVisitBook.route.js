import { Router } from "express";
import CustomerVisitBook from "../models/CustomerVisitBook.model.js";
import MyCustomer from "../models/MyCustomer.model.js";
import Customer from "../models/Customer.model.js";
import mongoose from "mongoose";

const router = Router();

router.post("/toggle", async (req, res) => {
  const { customer, customerId, visitDate } = req.body;

  try {
    const customerRef = customerId || customer;
    if (!customerRef || !visitDate) {
      return res
        .status(400)
        .json({ message: "customerId and visitDate are required" });
    }

    // normalize target date to UTC day [00:00Z, next 00:00Z)
    const targetDate = new Date(`${visitDate}T00:00:00.000Z`);
    const nextDay = new Date(targetDate);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);

    // 1. Ubah ensureCapacity untuk mengembalikan pesan error (string) atau null
    const checkCapacity = async () => {
      // Helper: enforce capacity < 3 for the target day
      const totalForDay = await CustomerVisitBook.countDocuments({
        visitDate: {
          $gte: targetDate,
          $lt: nextDay,
        },
        customer: new mongoose.Types.ObjectId(customerId),
      });
      if (totalForDay >= 3) {
        return "Customer visit book penuh untuk tanggal ini";
      }

      // Cek apakah terlalu banyak book dari seharusnya (Target Number Limit)
      const customerDoc = await Customer.findById(customerRef);
      // Validasi: pastikan customerDoc ditemukan
      if (!customerDoc) {
        return "Customer tidak ditemukan.";
      }

      const differentDateBooked = await CustomerVisitBook.countDocuments({
        customer: customerRef,
        username: req.user.username,
      });

      const myCustomers = await MyCustomer.findOne({
        userId: req.user._id,
      }).select("target");

      // Validasi: pastikan myCustomers dan target ditemukan
      if (!myCustomers || !myCustomers.target) {
        // Asumsi default jika target tidak ditemukan
        console.warn(`Target not found for user ${req.user._id}`);
        return null;
      }

      const myCustomerTarget = myCustomers.target.find(
        (item) => item.customer == customerDoc.No // Menggunakan customerDoc.No (asumsi ini yang di-match dengan target)
      );

      // Validasi: pastikan target spesifik ditemukan
      if (
        myCustomerTarget &&
        differentDateBooked >= myCustomerTarget.targetNumber
      ) {
        return "rencana kunjungan untuk customer ini sudah cukup.";
      }

      return null; // Tidak ada error, lanjut
    };
    // Akhir fungsi checkCapacity

    // find existing booking for this user+customer (any date)
    const existing = await CustomerVisitBook.findOne({
      customer: customerRef,
      username: req.user.username,
      visitDate: { $gte: targetDate, $lt: nextDay },
    });

    // Simpan pesan error dari checkCapacity
    let capacityError = null;

    if (!existing) {
      // Aksi: CREATE
      capacityError = await checkCapacity();
      if (capacityError) {
        return res.status(400).json({ message: capacityError }); // Kirim error dan hentikan
      }

      const created = await CustomerVisitBook.create({
        customer: customerRef,
        visitDate: targetDate,
        username: req.user.username,
      });
      return res.json({
        message: "Customer visit book berhasil dibook",
        data: created,
      });
    }

    // Aksi: CANCEL (jika tanggal sama)
    const existingDay = new Date(existing.visitDate);
    const existingIso = existingDay.toISOString().slice(0, 10);
    const targetIso = targetDate.toISOString().slice(0, 10);
    if (existingIso === targetIso) {
      await CustomerVisitBook.findByIdAndDelete(existing._id);
      return res.json({ message: "Customer visit book berhasil dibatalkan" });
    }

    // Aksi: MOVE (jika tanggal berbeda)
    capacityError = await checkCapacity(); // Cek kapasitas untuk tanggal baru
    if (capacityError) {
      return res.status(400).json({ message: capacityError }); // Kirim error dan hentikan
    }

    existing.visitDate = targetDate;
    await existing.save();
    return res.json({
      message: "Customer visit book berhasil dipindahkan",
      data: existing,
    });
  } catch (error) {
    console.error("Book error:", error); // Gunakan console.error
    return res
      .status(500)
      .json({ message: error?.message || "Internal server error" });
  }
});

router.get("/show-customer-booked", async (req, res) => {
  const { customerId, year, month } = req.query;

  try {
    // compute target month range in UTC [start, nextMonthStart)
    const y = Number(year) || new Date().getUTCFullYear();
    const m = Number(month) || new Date().getUTCMonth() + 1; // 1-12
    const monthStart = new Date(Date.UTC(y, m - 1, 1));
    const nextMonthStart = new Date(Date.UTC(y, m, 1));

    // global per-day counts across all customers (capacity guard)
    const counts = await CustomerVisitBook.aggregate([
      {
        $match: {
          visitDate: { $gte: monthStart, $lt: nextMonthStart },
          customer: customerId,
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$visitDate" } },
          count: { $sum: 1 },
        },
      },
    ]);
    const visitCounts = Object.fromEntries(counts.map((x) => [x._id, x.count]));

    // user's booked dates for this customer in the month
    const userQuery = {
      username: req.user.username,
      visitDate: { $gte: monthStart, $lt: nextMonthStart },
    };
    if (customerId) {
      userQuery.customer = customerId;
    }
    const userBookings = await CustomerVisitBook.find(userQuery)
      .select("visitDate -_id ")
      .populate("customer", "Name No location");

    const bookedDates = userBookings.map((b) =>
      new Date(b.visitDate).toISOString().slice(0, 10)
    );

    return res.json({
      message: "Customer visit book sum berhasil dihitung",
      data: { visitCounts, bookedDates },
    });
  } catch (error) {
    console.log("Book error:", error);
    return res
      .status(500)
      .json({ message: error?.message || "Internal server error" });
  }
});

router.get("/bookings-by-date", async (req, res) => {
  const { date } = req.query;

  if (!date) {
    return res.status(400).json({ message: "Date is required" });
  }

  try {
    // Convert string date to Date object
    const visitDate = new Date(date);
    visitDate.setHours(0, 0, 0, 0);

    const nextDay = new Date(visitDate);
    nextDay.setDate(nextDay.getDate() + 1);

    // Get all bookings for this date
    const bookings = await CustomerVisitBook.aggregate([
      {
        $match: {
          visitDate: {
            $gte: visitDate,
            $lt: nextDay,
          },
        },
      },
      {
        $group: {
          _id: "$visitDate",
          totalVisits: { $sum: 1 },
          usernames: { $push: "$username" },
        },
      },
    ]);

    // Get current user's bookings for this date
    const userBookings = await CustomerVisitBook.find({
      username: req.user.username,
      visitDate: {
        $gte: visitDate,
        $lt: nextDay,
      },
    });

    const isBookedByUser = userBookings.length > 0;

    return res.json({
      message: "Bookings retrieved successfully",
      data: {
        date: visitDate,
        bookings:
          bookings.length > 0 ? bookings[0] : { totalVisits: 0, usernames: [] },
        isBookedByUser,
      },
    });
  } catch (error) {
    console.log("Get bookings by date error:", error);
    return res
      .status(500)
      .json({ message: error?.message || "Internal server error" });
  }
});

router.get("/today-to-visit", async (req, res) => {
  const date = new Date();
  const today = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  const customerVisitsBooks = await CustomerVisitBook.find({
    visitDate: {
      $gte: today,
      $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000),
    },
    isVisited: false,
    username: req.user.username,
  });

  const customersIds = customerVisitsBooks.map((d) => d.customer);
  const visit = await Customer.find({
    _id: {
      $in: customersIds, // ✅ BENAR: $in adalah operator yang diterapkan ke field _id
    },
  }).select("-recomendations -__v -kondisiToko");

  return res.json(visit);
});

export default router;
