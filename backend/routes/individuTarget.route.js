import { Router } from "express";
import IndividuTarget from "../models/IndividuTarget.model.js";
import FlowInstance from "../models/FlowInstance.model.js";
import { userService } from "../utils/userServices.js";
import { toISOStringFlexible } from "../utils/toISOstringFlexible.js";

const router = Router();

// Create (upsert per user). Supports multiple users via userIds array
router.post("/", async (req, res) => {
  try {
    const org = req.user?.org;
    const { mode, interval, targetNumber, expiredAt, userIds } = req.body;

    if (!expiredAt) {
      return res.status(400).json({ message: "expiredAt diperlukan" });
    }

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ message: "userIds array diperlukan" });
    }

    const results = [];
    const errors = [];

    // Loop through each userId
    for (const userId of userIds) {
      try {
        // Check if user already has an active target
        const existing = await IndividuTarget.findOne({
          userId: String(userId),
          org: String(org),
          expiredAt: { $gt: new Date() },
        });

        const payload = {
          userId: String(userId),
          org: String(org),
          mode: mode || "byVisitQuantity",
          interval: interval || "day",
          targetNumber: Number(targetNumber ?? 6),
          expiredAt: new Date(expiredAt),
        };

        // If existing target found, update it; otherwise create new one
        const doc = await IndividuTarget.findOneAndUpdate(
          { userId: payload.userId, org: payload.org },
          { $set: payload },
          { new: true, upsert: true }
        );

        results.push({
          userId: String(userId),
          action: existing ? "updated" : "created",
          data: doc,
        });
      } catch (error) {
        errors.push({
          userId: String(userId),
          error: error.message,
        });
      }
    }

    if (errors.length > 0 && results.length === 0) {
      return res.status(400).json({
        message: "Gagal membuat target untuk semua user",
        errors,
      });
    }

    return res.json({
      message: `Berhasil membuat target untuk ${results.length} user`,
      data: results,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

// Get (by current user or specific user via ?userId=...)
router.get("/", async (req, res) => {
  try {
    const authUserId = req.user?.id || req.user?._id || req.user?.username;
    const userId = String(req.query?.userId || authUserId);
    if (!userId)
      return res.status(400).json({ message: "user tidak tersedia" });

    const doc = await IndividuTarget.findOne({
      userId,
      org: req.user.org,
      expiredAt: { $gte: new Date(Date.now()) },
    }).lean();

    if (!doc) {
      return res
        .status(404)
        .json({ message: "Target individu tidak ditemukan" });
    }

    // Tentukan deadline berdasarkan interval
    let dateFilter = {};
    if (doc.interval === "day") {
      dateFilter = { $gt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) };
    } else if (doc.interval === "week") {
      dateFilter = { $gt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) };
    } else if (doc.interval === "month") {
      dateFilter = {
        $gt: new Date(new Date().setMonth(new Date().getMonth() - 1)),
      };
    } else if (doc.interval === "year") {
      dateFilter = {
        $gt: new Date(new Date().setFullYear(new Date().getFullYear() - 1)),
      };
    }

    // ===============================
    // MODE 1: byProductQuantity
    // ===============================
    if (doc.mode === "byProductQuantity") {
      const flowInstances = await FlowInstance.find({
        overallStatus: "completed",
        org: req.user.org,
        "requestedBy._id": userId,
        ...(Object.keys(dateFilter).length ? { createdAt: dateFilter } : {}),
      })
        .select("requestData instanceTitle createdAt")
        .lean();

      const mapByItemNo = new Map();
      let totalQty = 0;

      for (const inst of flowInstances) {
        const rd = inst?.requestData;
        if (!rd || typeof rd !== "object") continue;

        for (const inputId of Object.keys(rd)) {
          const raw = rd[inputId];
          if (!raw) continue;

          let rows = [];
          if (Array.isArray(raw)) {
            rows = raw.filter((r) => r && Array.isArray(r.values));
          } else if (typeof raw === "object") {
            if (Array.isArray(raw.tableData)) {
              rows = raw.tableData.filter((r) => r && Array.isArray(r.values));
            } else {
              rows = Object.values(raw).filter(
                (r) => r && Array.isArray(r.values)
              );
            }
          }

          for (const row of rows) {
            const values = row.values || [];
            const itemNo = values[0];
            const brand = values[1];
            const description = values[2];
            const qtyNum = Number(values[3]) || 0;

            if (!itemNo || qtyNum === 0) continue;

            const agg = mapByItemNo.get(itemNo) || {
              itemNo,
              brand,
              description,
              qty: 0,
            };
            agg.qty += qtyNum;
            mapByItemNo.set(itemNo, agg);
            totalQty += qtyNum;
          }
        }
      }

      const target = Number(doc.targetNumber) || 1; // hindari divide by zero
      doc.progress = (totalQty / target) * 100;
      doc.totalQty = totalQty;

      return res.json({ message: "success", data: doc });
    }

    // ===============================
    // MODE 2: byVisitQuantity
    // ===============================
    else {
      const visitCount = await FlowInstance.countDocuments({
        "requestedBy._id": userId,
        org: req.user.org,
        ...(Object.keys(dateFilter).length ? { createdAt: dateFilter } : {}),
      });

      const target = Number(doc.targetNumber) || 1;
      doc.progress = (visitCount / target) * 100;
      doc.visitCount = visitCount;

      return res.json({ message: "success", data: doc });
    }
  } catch (error) {
    console.error(error);
    return res.status(400).json({ message: error.message });
  }
});

router.get("/all", async (req, res) => {
  try {
    const { page = 1, searchKey } = req.query;
    const org = req.user?.org;
    let query = { org: String(org) };

    if (searchKey) {
      //konversi username to userId

      const userRaw = await userService.findByUsername(searchKey);

      const userIds = userRaw?.map((user) => user._id) || [];
      if (userIds?.length) {
        query.userId = { $in: userIds };
      } else {
        // Jika tidak ada user yang ditemukan, return empty result
        return res.status(200).json({
          data: [],
          total: 0,
          page: parseInt(page),
          totalPages: 0,
        });
      }
    }

    const limit = 20;
    const skip = (parseInt(page) - 1) * limit;

    const [individuTargets, total] = await Promise.all([
      IndividuTarget.find(query)
        .limit(limit)
        .skip(skip)
        .sort({ createdAt: -1 })
        .lean(),
      IndividuTarget.countDocuments(query),
    ]);

    //ambilkan nama
    for (const target of individuTargets) {
      if (!target?.userId) continue;
      const user = await userService.findById(target?.userId);
      target.username = user?.username;
    }

    const totalPages = Math.ceil(total / limit);

    return res.status(200).json({
      data: individuTargets,
      total,
      page: parseInt(page),
      totalPages,
      hasNext: parseInt(page) < totalPages,
      hasPrev: parseInt(page) > 1,
    });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

router.post("/bulk-mutation", async (req, res) => {
  const data = req?.body;
  try {
    for (const item of data) {
      const username = item[0];
      const expiredAt = item[1];
      const interval = item[2];
      const mode = item[3];
      const targetNumber = item[4];

      console.log("first");
      const userObj = await userService
        .findByUsername(username)
        .catch((err) => {
          throw new Error(`User tidak ditemukan dengan username ${username}`);
        });

      if (!userObj) {
        throw "user tidak ditemukan dengan username " + username;
      }

      if (!mode) {
        throw "mode required for user " + username;
      }

      if (!targetNumber) throw "targetNumber required for user " + username;

      await IndividuTarget.updateOne(
        {
          userId: userObj._id,
          org: req.user?.org,
        },
        {
          $set: {
            targetNumber: targetNumber,
            interval: interval,
            mode: mode,
            expiredAt: expiredAt
              ? toISOStringFlexible(expiredAt)
              : new Date() + 30 * 24 * 60 * 60 * 60 * 1000, // 90 days
          },
        },
        {
          upsert: true,
          new: true,
        }
      );
    }
    return res.status(200).json({ message: "success" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: error.message,
    });
  }
});

// Delete (by current user, specific user via ?userId=..., or multiple users via userIds in body)
router.delete("/", async (req, res) => {
  try {
    const authUserId = req.user?.id || req.user?._id || req.user?.username;
    const org = req.user?.org;

    // Check if userIds is provided in body for multiple users
    const { userIds } = req.body;

    if (userIds && Array.isArray(userIds) && userIds.length > 0) {
      // Delete multiple users
      const results = [];
      const errors = [];

      for (const userId of userIds) {
        try {
          const result = await IndividuTarget.findOneAndDelete({
            userId: String(userId),
            org: String(org),
          });

          results.push({
            userId: String(userId),
            deleted: !!result,
            message: result
              ? "Target berhasil dihapus"
              : "Target tidak ditemukan",
          });
        } catch (error) {
          errors.push({
            userId: String(userId),
            error: error.message,
          });
        }
      }

      if (errors.length > 0 && results.length === 0) {
        return res.status(400).json({
          message: "Gagal menghapus target untuk semua user",
          errors,
        });
      }

      return res.json({
        message: `Berhasil menghapus target untuk ${
          results.filter((r) => r.deleted).length
        } user`,
        data: results,
        errors: errors.length > 0 ? errors : undefined,
      });
    } else {
      // Single user delete (backward compatibility)
      const userId = String(req.query?.userId || authUserId);
      if (!userId)
        return res.status(400).json({ message: "user tidak tersedia" });

      const result = await IndividuTarget.findOneAndDelete({
        userId,
        org: String(org),
      });

      if (!result) {
        return res.status(404).json({ message: "Target tidak ditemukan" });
      }

      return res.json({ message: "Target berhasil dihapus" });
    }
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

export default router;
