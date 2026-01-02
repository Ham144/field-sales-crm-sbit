import { Router } from "express";
import MyCustomer from "../models/MyCustomer.model.js";
import { userService } from "../utils/userServices.js";
import Customer from "../models/Customer.model.js";
import FlowInstance from "../models/FlowInstance.model.js";
import { toISOStringFlexible } from "../utils/toISOstringFlexible.js";
import CustomerVisitBook from "../models/CustomerVisitBook.model.js";

const router = Router();

router.post("/assign", async (req, res) => {
  const { highlight, userId, interval, startDate, expiredAt, target } =
    req.body;

  try {
    // Validasi input
    if (
      !highlight ||
      !userId ||
      !interval ||
      !startDate ||
      !expiredAt ||
      !target ||
      !Array.isArray(target)
    ) {
      return res.status(400).json({
        message:
          "Missing required fields: highlight, userId, interval, startDate, expiredAt, target",
      });
    }

    // Validasi user
    const user = await userService.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User tersebut gagal ditemukan" });
    }

    // Validasi customer
    const custIds = target.map((c) => c.customer);
    const customers = await Customer.find({ No: { $in: custIds } });
    if (customers.length !== target.length) {
      return res.status(404).json({ message: "Beberapa customer tidak valid" });
    }

    // Transform target data untuk memastikan format yang benar
    const transformedTarget = target.map((t) => ({
      customer: t.customer, // Customer number (String)
      targetNumber: Number(t.targetNumber) || 1, // Ensure it's a number
    }));

    // Create or update MyCustomer
    const myCustomer = await MyCustomer.findOneAndUpdate(
      { userId: user._id, org: req.user.org },
      {
        highlight: highlight,
        interval: interval,
        startDate: new Date(startDate),
        expiredAt: new Date(expiredAt),
        target: transformedTarget,
        org: req.user.org,
      },
      { new: true, upsert: true }
    );

    return res.json({
      message: "Customer berhasil di-assign",
      data: myCustomer,
    });
  } catch (error) {
    console.log("Assign error:", error);
    return res
      .status(500)
      .json({ message: error?.message || "Internal server error" });
  }
});

router.get("/list", async (req, res) => {
  const { page = 0, searchKey } = req.query;

  try {
    let query = {
      org: req.user.org,
    };

    if (searchKey) {
      query = {
        ...query,
        $or: [
          { highlight: { $regex: searchKey, $options: "i" } },
          { userId: { $regex: searchKey, $options: "i" } },
        ],
      };
    }

    const pageNum = parseInt(page) || 0;
    const limit = 20;
    const skip = pageNum * limit;

    const myCustomers = await MyCustomer.find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip)
      .lean();
    await Promise.all(
      myCustomers.map(async (myCustomer) => {
        const userIdObj = await userService
          .findById(myCustomer.userId)
          .catch(() => null);
        myCustomer.userIdObj = userIdObj;
      })
    );

    const total = await MyCustomer.countDocuments(query);

    return res.json({
      data: myCustomers,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limit),
      hasNext: (pageNum + 1) * limit < total,
      hasPrev: pageNum > 0,
    });
  } catch (error) {
    console.log("List error:", error);
    return res
      .status(500)
      .json({ message: error?.message || "Internal server error" });
  }
});

router.get("/my", async (req, res) => {
  try {
    const myCustomer = await MyCustomer.findOne({
      userId: req.user._id,
      org: req.user.org,
      startDate: { $lte: new Date() },
      expiredAt: { $gte: new Date() },
    }).populate("userId", "username email");

    if (!myCustomer) {
      return res.status(404).json({
        message: "myCustomer belum di set untuk akun anda",
      });
    }

    // Ambil daftar No customer dari target
    const targetNos = (myCustomer?.target || []).map((t) => String(t.customer));
    if (!targetNos.length) {
      return res.json({ message: "success", data: [] });
    }

    // Map targetNumber per No
    const targetNumberMap = new Map(
      myCustomer.target.map((t) => [
        String(t.customer),
        Number(t.targetNumber) || 0,
      ])
    );

    // Ambil dokumen customer berdasarkan No
    const customers = await Customer.find({
      No: { $in: targetNos },
    }).lean();

    // Tentukan deadline berdasarkan interval untuk menghitung visit
    let createdAtFilter = undefined;
    if (myCustomer.interval === "day") {
      createdAtFilter = { $gt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) };
    } else if (myCustomer.interval === "week") {
      createdAtFilter = { $gt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) };
    } else if (myCustomer.interval === "month") {
      createdAtFilter = {
        $gt: new Date(new Date().setMonth(new Date().getMonth() - 1)),
      };
    } else if (myCustomer.interval === "year") {
      createdAtFilter = {
        $gt: new Date(new Date().setFullYear(new Date().getFullYear() - 1)),
      };
    }

    // Siapkan daftar ObjectId customer untuk aggregate visit
    const customerIds = customers.map((c) => c._id);

    // Hitung visitCount per customer (FlowInstance.customer adalah ObjectId ref ke Customer)
    const visitAgg = await FlowInstance.aggregate([
      {
        $match: {
          org: req.user.org,
          isRequestFinished: true,
          ...(createdAtFilter ? { createdAt: createdAtFilter } : {}),
          "requestedBy._id": req.user._id,
          customer: { $in: customerIds },
        },
      },
      {
        $group: {
          _id: "$customer",
          count: { $sum: 1 },
        },
      },
    ]);

    const visitCountMap = new Map(
      visitAgg.map((v) => [String(v._id), v.count])
    );

    // Kumpulkan status booking visit per customer secara dinamis
    const visitBookDocs = await CustomerVisitBook.find({
      username: req.user.username,
      customer: { $in: customerIds },
      visitDate: {
        $gte: myCustomer.startDate,
        $lte: myCustomer.expiredAt,
      },
    }).select("customer");

    const visitBookSet = new Set(
      visitBookDocs.map((doc) => String(doc.customer))
    );

    // Gabungkan customer doc dengan targetNumber dan visitCount
    const data = customers.map((c) => ({
      ...c,
      targetNumber: targetNumberMap.get(String(c.No)) || 0,
      visitCount: visitCountMap.get(String(c._id)) || 0,
      highlight: myCustomer.highlight,
      visitBook: visitBookSet.has(String(c._id)),
    }));

    return res.json({ message: "success", data });
  } catch (error) {
    return res.status(500).json({
      message: error?.message || "Internal server error",
    });
  }
});

// Update MyCustomer assignment
router.put("/update/:id", async (req, res) => {
  const { id } = req.params;
  const { highlight, interval, startDate, expiredAt, target } = req.body;

  try {
    // Validasi input
    if (
      !highlight ||
      !interval ||
      !startDate ||
      !expiredAt ||
      !target ||
      !Array.isArray(target)
    ) {
      return res.status(400).json({
        message:
          "Missing required fields: highlight, interval, startDate, expiredAt, target",
      });
    }

    // Validasi customer
    const custIds = target.map((c) => c.customer);
    const customers = await Customer.find({ No: { $in: custIds } });
    if (customers.length !== target.length) {
      return res.status(404).json({ message: "Beberapa customer tidak valid" });
    }

    // Transform target data
    const transformedTarget = target.map((t) => ({
      customer: t.customer,
      targetNumber: Number(t.targetNumber) || 1,
    }));

    const myCustomer = await MyCustomer.findOneAndUpdate(
      { _id: id, org: req.user.org },
      {
        highlight,
        interval,
        startDate: new Date(startDate),
        expiredAt: new Date(expiredAt),
        target: transformedTarget,
      },
      { new: true }
    );

    if (!myCustomer) {
      return res.status(404).json({ message: "MyCustomer tidak ditemukan" });
    }

    return res.json({
      message: "MyCustomer berhasil diupdate",
      data: myCustomer,
    });
  } catch (error) {
    console.log("Update error:", error);
    return res
      .status(500)
      .json({ message: error?.message || "Internal server error" });
  }
});

router.post("/bulk-mutation", async (req, res) => {
  const data = req.body;
  try {
    for (const item of data) {
      const highlight = item[0];
      const username = item[3];
      const interval = item[4];
      const startDate = item[6];
      const expiredAt = item[7];
      const target_customer_no = item[1];
      const target_customer_number = item[5];

      const userObj = await userService
        .findByUsername(username)
        .catch((err) => {
          throw new Error(`${username} : ${err.message}`);
        });

      await Customer.findOne({ No: target_customer_no }).catch((err) => {
        throw new Error(`${target_customer_no} : ${err.message}`);
      });

      // 1️⃣ Update targetNumber jika customer sudah ada
      const updated = await MyCustomer.updateOne(
        {
          userId: userObj._id,
          "target.customer": target_customer_no,
        },
        {
          $set: {
            "target.$.targetNumber": target_customer_number,
            highlight,
            interval,
            startDate: startDate ? toISOStringFlexible(startDate) : null,
            expiredAt: expiredAt ? toISOStringFlexible(expiredAt) : null,
            org: req.user.org,
          },
        }
      );

      // 2️⃣ Kalau tidak ada (matchedCount = 0), push target baru
      if (updated.matchedCount === 0) {
        await MyCustomer.updateOne(
          { userId: userObj._id },
          {
            $set: {
              highlight,
              interval,
              startDate: startDate ? toISOStringFlexible(startDate) : null,
              expiredAt: expiredAt ? toISOStringFlexible(expiredAt) : null,
              org: req.user.org,
            },
            $addToSet: {
              target: {
                customer: target_customer_no,
                targetNumber: target_customer_number,
              },
            },
          },
          { upsert: true }
        );
      }
    }

    return res.json({
      message: "success",
    });
  } catch (error) {
    console.log(error?.message);
    return res
      .status(500)
      .json({ message: error?.message || "Internal server error" });
  }
});

// Delete MyCustomer assignment
router.delete("/delete/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const myCustomer = await MyCustomer.findOneAndDelete({
      _id: id,
      org: req.user.org,
    });

    if (!myCustomer) {
      return res.status(404).json({ message: "MyCustomer tidak ditemukan" });
    }

    return res.json({
      message: "MyCustomer berhasil dihapus",
    });
  } catch (error) {
    console.log("Delete error:", error);
    return res
      .status(500)
      .json({ message: error?.message || "Internal server error" });
  }
});

export default router;
