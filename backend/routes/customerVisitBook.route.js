import { Router } from "express";
import CustomerVisitBook from "../models/CustomerVisitBook.model.js";
import MyCustomer from "../models/MyCustomer.model.js";
import Customer from "../models/Customer.model.js";
import { toZonedTime, fromZonedTime } from "date-fns-tz";
import { addDays, set } from "date-fns";

const router = Router();

router.post("/toggle", async (req, res) => {
  try {
    const { customer, visitDate } = req.body;
    const customerRef = customer;

    if (!customerRef || !visitDate) {
      return res
        .status(400)
        .json({ message: "customerId dan visitDate wajib diisi" });
    }

    const user = req.user.username;
    const userId = req.user._id;

    // Normalisasi tanggal (awal dan akhir hari)
    const dayStart = new Date(visitDate);
    dayStart.setHours(0, 0, 0, 0);

    const dayEnd = new Date(visitDate);
    dayEnd.setHours(23, 59, 59, 999);

    // 1. Cek apakah user sudah booking customer ini di tanggal tersebut (toggle)
    const existing = await CustomerVisitBook.findOne({
      customer: customerRef,
      username: user,
      visitDate: { $gte: dayStart, $lte: dayEnd },
    });

    if (existing) {
      // UN-TOGGLE
      await CustomerVisitBook.findByIdAndDelete(existing._id);
      return res.json({ message: "Booking berhasil dibatalkan" });
    }

    // 2. Cek kapasitas hari tersebut (maksimal 3 booking total)
    const totalForDay = await CustomerVisitBook.countDocuments({
      customer: customerRef,
      username: user,
      visitDate: {
        $gte: dayStart,
        $lte: dayEnd,
      },
    });

    if (totalForDay >= 3) {
      return res
        .status(400)
        .json({ message: "Kuota booking untuk tanggal ini sudah penuh" });
    }

    // 3. Cek targetNumber (limit booking user terhadap customer ini)
    const customerDoc = await Customer.findById(customerRef).lean();

    const myCustomer = await MyCustomer.findOne({
      userId,
      startDate: { $lte: dayStart },
      endDate: { $gte: dayEnd },
    }).lean();
    // console.log(myCustomer.target[0].customer, customerDoc.No);
    if (myCustomer && myCustomer.target) {
      const customerMatched = myCustomer.target.find((t) => {
        return t.customer == customerDoc.No;
      });

      if (customerMatched) {
        const bookedCount = await CustomerVisitBook.countDocuments({
          customer: customerRef,
          username: user,
        });

        if (bookedCount >= customerMatched.targetNumber) {
          return res.status(400).json({
            message: "Target booking untuk customer ini sudah tercapai",
          });
        }
      }
    }

    // 4. CREATE booking baru
    const created = await CustomerVisitBook.create({
      customer: customerRef,
      visitDate: new Date(visitDate),
      username: user,
    });

    return res.json({
      message: "Booking berhasil dibuat",
      data: created,
    });
  } catch (error) {
    console.error("Toggle error:", error);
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

    // Build match query for visit counts
    const matchQuery = {
      visitDate: { $gte: monthStart, $lt: nextMonthStart },
    };

    // Only filter by customer if customerId is provided
    if (customerId) {
      matchQuery.customer = customerId;
    }

    // Count bookings per day for this customer (all users)
    const counts = await CustomerVisitBook.aggregate([
      {
        $match: matchQuery,
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$visitDate",
              timezone: "UTC",
            },
          },
          count: { $sum: 1 },
        },
      },
    ]);

    // Convert to object with date as key and count as value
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
      .select("visitDate -_id")
      .populate("customer", "Name No location");

    // Format dates consistently as YYYY-MM-DD
    const bookedDates = userBookings.map((b) => {
      const date = new Date(b.visitDate);
      const year = date.getUTCFullYear();
      const month = String(date.getUTCMonth() + 1).padStart(2, "0");
      const day = String(date.getUTCDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    });

    return res.json({
      message: "Customer visit book sum berhasil dihitung",
      data: { visitCounts, bookedDates },
    });
  } catch (error) {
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
  const now = new Date();

  // 1. Convert current UTC → waktu Jakarta
  const nowJakarta = toZonedTime(now, "Asia/Jakarta");

  // 2. Ambil start-of-day Jakarta
  const todayStartJakarta = set(nowJakarta, {
    hours: 0,
    minutes: 0,
    seconds: 0,
    milliseconds: 0,
  });

  // 3. Konversi kembali ke UTC untuk query MongoDB
  const startUtc = fromZonedTime(todayStartJakarta, "Asia/Jakarta");
  const endUtc = fromZonedTime(addDays(todayStartJakarta, 1), "Asia/Jakarta");

  const customerVisitsBooks = await CustomerVisitBook.find({
    visitDate: {
      $gte: startUtc,
      $lt: endUtc,
    },
    isVisited: false,
    username: req.user.username,
  });

  const customersIds = customerVisitsBooks.map((d) => d.customer);

  const visit = await Customer.find({
    _id: { $in: customersIds },
  }).select("-recomendations -__v -kondisiToko");

  return res.json(visit);
});

export default router;
