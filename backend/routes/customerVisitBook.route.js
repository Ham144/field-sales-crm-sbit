import { Router } from "express";
import CustomerVisitBook from "../models/CustomerVisitBook.model.js";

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

    // find existing booking for this user+customer (any date)
    const existing = await CustomerVisitBook.findOne({
      customer: customerRef,
      username: req.user.username,
    });

    // helper: enforce capacity < 3 for the target day
    const ensureCapacity = async () => {
      const totalForDay = await CustomerVisitBook.countDocuments({
        visitDate: { $gte: targetDate, $lt: nextDay },
      });
      if (totalForDay >= 3) {
        return false;
      }
      return true;
    };

    if (!existing) {
      const ok = await ensureCapacity();
      if (!ok) return res.status(400).json({ message: "Date fully booked" });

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

    // if same date => cancel (delete)
    const existingDay = new Date(existing.visitDate);
    const existingIso = existingDay.toISOString().slice(0, 10);
    const targetIso = targetDate.toISOString().slice(0, 10);
    if (existingIso === targetIso) {
      await CustomerVisitBook.findByIdAndDelete(existing._id);
      return res.json({ message: "Customer visit book berhasil dibatalkan" });
    }

    // move to new date if capacity allows
    const ok = await ensureCapacity();
    if (!ok) return res.status(400).json({ message: "Date fully booked" });

    existing.visitDate = targetDate;
    await existing.save();
    return res.json({
      message: "Customer visit book berhasil dipindahkan",
      data: existing,
    });
  } catch (error) {
    console.log("Book error:", error);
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

    // global per-day counts across all customers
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
    const userBookings = await CustomerVisitBook.find(userQuery).select(
      "visitDate -_id"
    );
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

export default router;
