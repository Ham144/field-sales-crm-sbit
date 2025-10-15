import { Router } from "express";
import MyCustomer from "../models/MyCustomer.model.js";
import { userService } from "../utils/userServices.js";
import Customer from "../models/Customer.model.js";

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
      .populate("userId", "username email")
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip);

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
    }).populate("userId", "username email");

    if (!myCustomer) {
      return res.status(404).json({
        message: "myCustomer belum di set untuk akun anda",
      });
    }

    return res.json({ data: myCustomer });
  } catch (error) {
    console.log("My customer error:", error);
    return res.status(500).json({
      message: error.message,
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
