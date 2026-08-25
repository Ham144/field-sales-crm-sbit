import { Router } from "express";
import Customer from "../models/Customer.model.js";
import crypto from "node:crypto";
import FlowInstance from "../models/FlowInstance.model.js";
import { printImage } from "../utils/printerUtilEscPOS.js";
import bingkaiQR from "../utils/bingkaiQR.js";
import axios from "axios";
import { cancelUpload } from "./file.route.js";
import { error } from "node:console";
import { normalizeCoordinates } from "../utils/parseCoords.js";

const router = Router();

function getMidcsiBaseUrl() {
  return process.env.NODE_ENV === "production"
    ? process.env.MIDCSI_BASE_URL_PROD
    : process.env.MIDCSI_BASE_URL_DEV;
}

function buildMidcsiHeaders(user) {
  return {
    "x-api-key": process.env.MIDCSI_API_KEY,
    "user-info": JSON.stringify(user || {}),
  };
}

function buildCustomerListQuery(searchKey) {
  const query = { isDeleted: { $ne: true } };
  if (!searchKey) return query;
  query.$or = [
    { Name: { $regex: searchKey, $options: "i" } },
    { No: { $regex: searchKey, $options: "i" } },
  ];
  return query;
}

/** Sync customer dari MIDCSI ke collection lokal s-bit (upsert by No). */
async function syncCustomersFromMidcsi({ searchKey, skip, limit, user }) {
  const response = await axios.get(
    `${getMidcsiBaseUrl()}/api/v1/customer/list`,
    {
      params: {
        searchKey: searchKey || "",
        skip,
        limit,
      },
      headers: buildMidcsiHeaders(user),
      validateStatus: () => true,
    },
  );

  if (response.status >= 400) {
    throw new Error(
      response.data?.message ||
        `Gagal mengambil customer dari MIDCSI (HTTP ${response.status})`,
    );
  }

  const externalCustomers = Array.isArray(response.data?.data)
    ? response.data.data
    : [];

  if (!externalCustomers.length) return 0;

  // Filter out customers that are marked as deleted locally
  const externalNos = externalCustomers.filter(c => c?.No).map(c => String(c.No).trim());
  const deletedLocally = await Customer.find({
    No: { $in: externalNos },
    isDeleted: true,
  }).select("No").lean();
  const deletedNos = new Set(deletedLocally.map((c) => c.No));

  const activeExternalCustomers = externalCustomers.filter(
    (c) => c?.No && !deletedNos.has(String(c.No).trim())
  );

  if (!activeExternalCustomers.length) return 0;

  await Customer.bulkWrite(
    activeExternalCustomers
      .map((c) => ({
        updateOne: {
          filter: { No: String(c.No).trim() },
          update: {
            $set: { Name: c.Name?.trim() || "" },
            $setOnInsert: {
              No: String(c.No).trim(),
              location: {
                type: "Point",
                coordinates: [0, 0],
              },
            },
          },
          upsert: true,
        },
      })),
    { ordered: false },
  );

  return activeExternalCustomers.length;
}

async function attachVisitedToday(customers, orgId) {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  await Promise.all(
    customers.map(async (c) => {
      const isVisited = await FlowInstance.findOne({
        org: orgId,
        customer: c._id,
        createdAt: { $gte: startOfDay, $lt: endOfDay },
      }).lean();

      if (isVisited) {
        c.visited = true;
      }
    }),
  );
}
router.post("/create", async (req, res) => {
  try {
    const newCustomers = req.body;

    const isvalidNoIdx = newCustomers.findIndex(
      (c) => c.no === undefined || c.no == "",
    );

    if (isvalidNoIdx != -1) {
      return res.status(400).json({
        message: `No ${isvalidNoIdx + 1} tidak valid`,
      });
    }

    const ops = newCustomers.map((customer, idx) => {
      const coords = Array.isArray(customer?.location?.coordinates)
        ? customer.location.coordinates
        : Array.isArray(customer?.coordinates)
          ? customer.coordinates
          : [
              customer?.lng ?? customer?.longtitude,
              customer?.lat ?? customer?.lattitude,
            ];

      const [rawLng, rawLat] = coords || [];
      const lng = Number(rawLng);
      const lat = Number(rawLat);

      if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
        throw new Error(
          `Baris ${
            idx + 1
          }: koordinat tidak valid (lng='${rawLng}', lat='${rawLat}')`,
        );
      }

      return {
        updateOne: {
          filter: { No: customer.no?.trim() }, // identifikasi berdasarkan No
          update: {
            $set: {
              Name: customer.name?.trim() ?? "",
              location: {
                type: "Point",
                coordinates: [lng, lat], // GeoJSON: [lng, lat]
              },
            },
          },
          upsert: true, // kalau tidak ada, buat baru
        },
      };
    });

    await Customer.bulkWrite(ops);

    return res.json({ message: "success", data: newCustomers });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: error.message, error: err.message });
  }
});

router.get("/list", async (req, res) => {
  try {
    const { searchKey } = req.query;
    const skip = Number(req.query.skip) || 0;
    const limit = Number(req.query.limit) || 25;
    const query = buildCustomerListQuery(searchKey);

    let count = await Customer.countDocuments(query);

    if (count === 0) {
      await syncCustomersFromMidcsi({
        searchKey,
        skip,
        limit,
        user: req.user,
      });
      count = await Customer.countDocuments(query);
    }

    const customer = await Customer.find(query).skip(skip).limit(limit).lean();

    await attachVisitedToday(customer, req.user.org);

    return res.json({
      message: "berhasil data koordinat customer",
      data: customer,
      total: count,
    });
  } catch (err) {
    console.error("GET /api/customer/list error:", err?.message || err);
    return res.status(500).json({
      message: err?.message || "Gagal mengambil data customer",
    });
  }
});

router.get("/export", async (req, res) => {
  try {
    const data = await Customer.find({ isDeleted: { $ne: true } }).sort({ updatedAt: -1 }).lean();

    return res.json(data);
  } catch (error) {
    console.log(error);
    return res.status(400).json({
      message: error.message,
    });
  }
});

router.post("/getByNo", async (req, res) => {
  try {
    // Terima bentuk body { No } atau { no }
    let { No, no } = req.body;
    No = No ?? no;

    if (!No) {
      return res.status(400).json({
        message: "No customer diperlukan",
      });
    }

    // Normalisasi input: pastikan string dan hilangkan spasi berlebih
    No = String(No).trim();

    // Coba exact match terlebih dahulu
    let customer = await Customer.findOne({ No, isDeleted: { $ne: true } });

    // Jika tidak ditemukan, coba regex toleran spasi/whitespace tak terlihat
    if (!customer) {
      const escaped = No.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
      const flexible = new RegExp(`^\\s*${escaped}\\s*$`, "i");
      customer = await Customer.findOne({ No: { $regex: flexible }, isDeleted: { $ne: true } });
    }

    if (!customer) {
      return res.status(404).json({
        message: "Customer tidak ditemukan",
      });
    }

    return res.json({
      message: "Customer ditemukan",
      data: customer,
    });
  } catch (error) {
    console.error("Error in getByNo:", error);
    return res.status(500).json({
      message: "Gagal mengambil data customer",
      error: error.message,
    });
  }
});

router.post("/register-external", async (req, res) => {
  try {
    const { No, Name } = req.body;
    if (!No || !Name) {
      return res.status(400).json({ message: "No dan Name customer diperlukan" });
    }

    const customer = await Customer.findOneAndUpdate(
      { No: String(No).trim() },
      {
        $set: {
          Name: String(Name).trim(),
          isDeleted: false,
        },
        $setOnInsert: {
          location: {
            type: "Point",
            coordinates: [0, 0],
          },
        },
      },
      { upsert: true, new: true }
    );

    return res.json({
      message: "Customer berhasil diregistrasi",
      data: customer,
    });
  } catch (error) {
    console.error("Error in register-external:", error);
    return res.status(500).json({
      message: "Gagal meregistrasi customer",
      error: error.message,
    });
  }
});

router.get("/getByCoordinates", async (req, res) => {
  const { longtitude, lattitude } = req.params;
  const customer = Customer.find({
    isDeleted: { $ne: true },
    location: {
      $near: {
        $geometry: {
          type: "Point",
          coordinates: [longtitude, lattitude],
        },
        $maxDistance: 1000, // radius 1 km (overidden)
      },
    },
  });

  return customer;
});

router.put("/updateOne", async (req, res) => {
  try {
    const { No, Name, location } = req.body;
    const customer = await Customer.findOne({ No, isDeleted: { $ne: true } });

    if (!customer) {
      return res.status(404).json({ message: "Customer not found" });
    }

    if (Name) customer.Name = Name;

    if (location?.unconfirmCoordinates) {
      customer.location.unconfirmCoordinates = normalizeCoordinates(
        location.unconfirmCoordinates,
      );
    }

    await customer.save();
    return res.json(customer);
  } catch (err) {
    return res.status(400).json({
      message: err.message || "Invalid payload",
    });
  }
});

// Generate QR payload (optionally encrypted) and a QR image URL
router.get("/getQR/:No", async (req, res) => {
  try {
    const { No } = req.params;
    if (!No) {
      return res.status(400).json({ message: "No customer diperlukan" });
    }

    const customer = await Customer.findOne({ No, isDeleted: { $ne: true } }).select("_id No Name");
    if (!customer) {
      return res.status(404).json({ message: "Customer tidak ditemukan" });
    }

    // Build QR payload
    // compact payload keys to reduce length
    const basePayload = {
      t: "c", // type: customer
      n: customer.No,
      nm: customer.Name,
      ts: Date.now(),
    };

    let payload = JSON.stringify(basePayload);

    // Optional encryption using CUSTOMER_QR_ENCRYPT (symmetric key)
    const secret = process.env.CUSTOMER_QR_ENCRYPT;
    if (secret && typeof secret === "string" && secret.length > 0) {
      // Derive a 32-byte key from secret (sha256)
      const key = crypto.createHash("sha256").update(secret).digest();
      const iv = crypto.randomBytes(12); // GCM 96-bit IV
      const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
      const encrypted = Buffer.concat([
        cipher.update(payload, "utf8"),
        cipher.final(),
      ]);
      const authTag = cipher.getAuthTag();
      // Pack as base64 to shorten
      const packed = Buffer.concat([iv, authTag, encrypted]).toString("base64");
      payload = `encb64:${packed}`;
    } else {
      // base64 for shorter URL length
      const b64 = Buffer.from(payload, "utf8").toString("base64");
      payload = `plainb64:${b64}`;
    }

    // Build QR image URL using a reliable public QR service
    const encoded = encodeURIComponent(payload);
    const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encoded}`;

    return res.json({
      message: "QR generated",
      data: {
        No: customer.No,
        Name: customer.Name,
        payload,
        qrImageUrl,
      },
    });
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ message: "Failed to generate QR", error: err.message });
  }
});

// Resolve QR payload → customer
router.post("/scanQr", async (req, res) => {
  try {
    const { payload } = req.body;
    if (!payload || typeof payload !== "string") {
      return res.status(400).json({ message: "payload diperlukan" });
    }

    const secret = process.env.CUSTOMER_QR_ENCRYPT;
    let jsonStr = "";

    if (payload.startsWith("encb64:")) {
      if (!secret) {
        return res
          .status(400)
          .json({ message: "Server tidak mengaktifkan enkripsi QR" });
      }
      const packedB64 = payload.slice("encb64:".length);
      const packed = Buffer.from(packedB64, "base64");
      if (packed.length < 12 + 16 + 1) {
        return res.status(400).json({ message: "payload tidak valid" });
      }
      const iv = packed.subarray(0, 12);
      const authTag = packed.subarray(12, 28);
      const cipherText = packed.subarray(28);

      const key = crypto.createHash("sha256").update(secret).digest();
      const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
      decipher.setAuthTag(authTag);
      const decrypted = Buffer.concat([
        decipher.update(cipherText),
        decipher.final(),
      ]);
      jsonStr = decrypted.toString("utf8");
    } else if (payload.startsWith("plainb64:")) {
      const b64 = payload.slice("plainb64:".length);
      jsonStr = Buffer.from(b64, "base64").toString("utf8");
    } else {
      // fallback: assume plain json
      jsonStr = payload;
    }

    let obj;
    try {
      obj = JSON.parse(jsonStr);
    } catch {
      return res.status(400).json({ message: "payload json tidak valid" });
    }

    if (!obj || obj.t !== "c" || !obj.n) {
      return res.status(400).json({ message: "payload tidak dikenali" });
    }

    const customer = await Customer.findOne({ No: obj.n, isDeleted: { $ne: true } }).select(
      "_id No Name location",
    );
    if (!customer) {
      return res.status(404).json({ message: "Customer tidak ditemukan" });
    }

    return res.json({
      message: "QR resolved",
      data: {
        _id: customer._id,
        No: customer.No,
        Name: customer.Name,
        location: customer.location,
      },
    });
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ message: "Gagal memproses QR", error: err.message });
  }
});

router.get("/collectCustomerAround", async (req, res) => {
  try {
    const { latitude, longitude, maxDistance = 1000 } = req.query;

    // Validasi parameter
    if (!latitude || !longitude) {
      return res.status(400).json({
        message: "latitude dan longitude diperlukan",
      });
    }

    const lat = Number(latitude);
    const lng = Number(longitude);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({
        message: "latitude dan longitude harus berupa angka yang valid",
      });
    }

    // Query untuk mencari customer dalam radius tertentu dengan perhitungan jarak
    const customersAround = await Customer.aggregate([
      {
        $geoNear: {
          near: {
            type: "Point",
            coordinates: [lng, lat], // MongoDB GeoJSON: [longitude, latitude]
          },
          distanceField: "distance", // Field untuk menyimpan jarak dalam meter
          maxDistance: Number(maxDistance), // dalam meter
          spherical: true, // Menggunakan spherical calculation untuk akurasi yang lebih baik
          query: { isDeleted: { $ne: true } }, // Filter tambahan jika diperlukan
        },
      },
      {
        $project: {
          _id: 1,
          No: 1,
          Name: 1,
          location: 1,
          distance: 1, // Jarak dalam meter
          distanceKm: { $divide: ["$distance", 1000] }, // Jarak dalam kilometer
          distanceFormatted: {
            $cond: {
              if: { $lt: ["$distance", 1000] },
              then: { $concat: [{ $toString: { $round: "$distance" } }, " m"] },
              else: {
                $concat: [
                  { $toString: { $round: { $divide: ["$distance", 1000] } } },
                  " km",
                ],
              },
            },
          },
        },
      },
      {
        $sort: { distance: 1 }, // Urutkan berdasarkan jarak terdekat
      },
    ]);

    // Hitung kunjungan untuk setiap customer dalam 7 hari terakhir
    const visitHistoryPromises = customersAround.map(async (customer) => {
      const now = new Date();
      // Ambil tanggal 7 hari terakhir (termasuk hari ini) mulai dari 6 hari lalu pukul 00:00:00 UTC
      const sevenDaysAgo = new Date(
        Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth(),
          now.getUTCDate() - 6,
          0,
          0,
          0,
          0,
        ),
      );

      // Ambil data kunjungan customer dalam 7 hari terakhir
      // Catatan: jangan batasi hanya yang selesai; hitung juga yang masih berjalan
      const visits = await FlowInstance.find({
        customer: customer._id,
        $or: [
          { createdAt: { $gte: sevenDaysAgo } },
          { timeClockIn: { $gte: sevenDaysAgo } },
        ],
      }).select("createdAt timeClockIn overallStatus isRequestFinished");

      // Kelompokkan berdasarkan hari (7 hari terakhir)
      const dailyVisits = Array(7).fill(0);

      visits.forEach((visit) => {
        // Gunakan timeClockIn jika ada, fallback ke createdAt
        const dateSource = visit.timeClockIn || visit.createdAt;
        const visitDate = new Date(dateSource);
        // Normalisasi ke tanggal UTC tanpa jam
        const visitUTC = Date.UTC(
          visitDate.getUTCFullYear(),
          visitDate.getUTCMonth(),
          visitDate.getUTCDate(),
          0,
          0,
          0,
          0,
        );
        const nowUTC = Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth(),
          now.getUTCDate(),
          0,
          0,
          0,
          0,
        );

        const daysDiff = Math.floor(
          (nowUTC - visitUTC) / (24 * 60 * 60 * 1000),
        );

        // Jika dalam 7 hari terakhir (0-6 hari yang lalu)
        if (daysDiff >= 0 && daysDiff < 7) {
          dailyVisits[6 - daysDiff]++; // Index 6 = hari ini, index 0 = 6 hari lalu
        }
      });

      return {
        ...customer,
        lastSevenDays: dailyVisits,
      };
    });

    const customersWithVisits = await Promise.all(visitHistoryPromises);

    return res.json({
      message: "Berhasil mendapatkan customer di sekitar",
      data: customersWithVisits,
      total: customersWithVisits.length,
      userLocation: {
        latitude: lat,
        longitude: lng,
      },
      searchRadius: Number(maxDistance),
    });
  } catch (error) {
    console.error("Error in collectCustomerAround:", error);
    return res.status(500).json({
      message: "Gagal mendapatkan customer di sekitar",
      error: error.message,
    });
  }
});

router.post("/print-esc-pos/:No", async (req, res) => {
  const { No } = req.params;
  console.log("print esc-pos feature");
  try {
    const { ip, port, printerModel } = req.body;

    // Validate required parameters
    if (!ip || !port || !printerModel) {
      return res.status(400).json({
        message: "IP, port, dan printer model diperlukan",
      });
    }
    const customer = await Customer.findOne({ No, isDeleted: { $ne: true } }).select("_id No Name");
    if (!customer) {
      return res.status(404).json({ message: "Customer tidak ditemukan" });
    }

    // Build QR payload
    // compact payload keys to reduce length
    const basePayload = {
      t: "c", // type: customer
      n: customer.No,
      nm: customer.Name,
      ts: Date.now(),
    };

    let payload = JSON.stringify(basePayload);

    // Optional encryption using CUSTOMER_QR_ENCRYPT (symmetric key)
    const secret = process.env.CUSTOMER_QR_ENCRYPT;
    if (secret && typeof secret === "string" && secret.length > 0) {
      // Derive a 32-byte key from secret (sha256)
      const key = crypto.createHash("sha256").update(secret).digest();
      const iv = crypto.randomBytes(12); // GCM 96-bit IV
      const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
      const encrypted = Buffer.concat([
        cipher.update(payload, "utf8"),
        cipher.final(),
      ]);
      const authTag = cipher.getAuthTag();
      // Pack as base64 to shorten
      const packed = Buffer.concat([iv, authTag, encrypted]).toString("base64");
      payload = `encb64:${packed}`;
    } else {
      // base64 for shorter URL length
      const b64 = Buffer.from(payload, "utf8").toString("base64");
      payload = `plainb64:${b64}`;
    }

    //Oper payload hasil ke bingkaiQR util untuk jadikan QR yang cantik
    const polishedQR = await bingkaiQR(payload, customer);

    const isSuccess = await printImage({
      ip,
      port,
      printerModel,
      img: polishedQR,
    });

    if (!isSuccess) {
      return res.status(400).json({ message: "Gagal mencetak QR" });
    } else {
      return res.json({ message: "Berhasil" });
    }
  } catch (error) {
    console.error("Error in /print endpoint:", error);
    return res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
});

// Print multiple customer QR codes using ESC/POS printer
router.post("/print-esc-pos-bulk", async (req, res) => {
  try {
    const { Nos, ip, port, printerModel } = req.body;

    // Validate required parameters
    if (!Nos || !Array.isArray(Nos) || Nos.length === 0) {
      return res.status(400).json({
        message: "Nos array diperlukan dan tidak boleh kosong",
      });
    }

    if (!ip || !port || !printerModel) {
      return res.status(400).json({
        message: "IP, port, dan printer model diperlukan",
      });
    }

    console.log("print esc-pos bulk feature for customers:", Nos);

    const customers = await Customer.find({
      No: { $in: Nos },
    }).select("_id No Name");

    if (customers.length === 0) {
      return res.status(404).json({
        message: "Customer tidak ditemukan",
      });
    }

    // Sequential processing to avoid printer connection conflicts
    const printResults = [];
    for (const customer of customers) {
      try {
        // Build QR payload
        // compact payload keys to reduce length
        const basePayload = {
          t: "c", // type: customer
          n: customer.No,
          nm: customer.Name,
          ts: Date.now(),
        };

        let payload = JSON.stringify(basePayload);

        // Optional encryption using CUSTOMER_QR_ENCRYPT (symmetric key)
        const secret = process.env.CUSTOMER_QR_ENCRYPT;
        if (secret && typeof secret === "string" && secret.length > 0) {
          // Derive a 32-byte key from secret (sha256)
          const key = crypto.createHash("sha256").update(secret).digest();
          const iv = crypto.randomBytes(12); // GCM 96-bit IV
          const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
          const encrypted = Buffer.concat([
            cipher.update(payload, "utf8"),
            cipher.final(),
          ]);
          const authTag = cipher.getAuthTag();
          // Pack as base64 to shorten
          const packed = Buffer.concat([iv, authTag, encrypted]).toString(
            "base64",
          );
          payload = `encb64:${packed}`;
        } else {
          // base64 for shorter URL length
          const b64 = Buffer.from(payload, "utf8").toString("base64");
          payload = `plainb64:${b64}`;
        }

        // Oper payload hasil ke bingkaiQR util untuk jadikan QR yang cantik
        const polishedQR = await bingkaiQR(payload, customer);

        console.log(`Printing QR for customer ${customer.No}...`);
        const isSuccess = await printImage({
          ip,
          port,
          printerModel,
          img: polishedQR,
        });

        printResults.push({
          customerNo: customer.No,
          customerName: customer.Name,
          success: isSuccess,
          error: isSuccess ? null : "Failed to print to ESC/POS printer",
        });

        // Add delay between prints to ensure printer is ready
        if (customers.indexOf(customer) < customers.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 1000)); // 1 second delay
        }
      } catch (error) {
        console.error(
          `ESC/POS Print error for customer ${customer.No}:`,
          error.message,
        );
        printResults.push({
          customerNo: customer.No,
          customerName: customer.Name,
          success: false,
          error: error.message,
        });
      }
    }

    const successCount = printResults.filter((result) => result.success).length;
    const failedCount = printResults.length - successCount;

    return res.json({
      message: `ESC/POS Print completed: ${successCount} success, ${failedCount} failed`,
      data: printResults,
      summary: {
        total: printResults.length,
        success: successCount,
        failed: failedCount,
      },
    });
  } catch (error) {
    console.error("Error in /print-esc-pos-bulk endpoint:", error);
    return res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
});

//Deprecated
router.post("/print-tspl", async (req, res) => {
  try {
    const { Nos } = req.body;

    // Validate print-server URL
    if (!process.env.PRINTER_SERVICE_BASE_URL) {
      return res.status(500).json({
        message: "PRINTER_SERVICE_BASE_URL tidak dikonfigurasi",
      });
    }

    const customers = await Customer.find({
      No: { $in: Nos },
    }).select("_id No Name");

    if (customers.length === 0) {
      return res.status(404).json({
        message: "Customer tidak ditemukan",
      });
    }

    const printResults = await Promise.all(
      customers.map(async (customer) => {
        try {
          // Build QR payload
          const basePayload = {
            t: "c", // type: customer
            n: customer.No,
            nm: customer.Name,
            ts: Date.now(),
          };

          let payload = JSON.stringify(basePayload);

          // Optional encryption using CUSTOMER_QR_ENCRYPT (symmetric key)
          const secret = process.env.CUSTOMER_QR_ENCRYPT;
          if (secret && typeof secret === "string" && secret.length > 0) {
            // Derive a 32-byte key from secret (sha256)
            const key = crypto.createHash("sha256").update(secret).digest();
            const iv = crypto.randomBytes(12); // GCM 96-bit IV
            const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
            const encrypted = Buffer.concat([
              cipher.update(payload, "utf8"),
              cipher.final(),
            ]);
            const authTag = cipher.getAuthTag();
            // Pack as base64 to shorten
            const packed = Buffer.concat([iv, authTag, encrypted]).toString(
              "base64",
            );
            payload = `encb64:${packed}`;
          } else {
            // base64 for shorter URL length
            const b64 = Buffer.from(payload, "utf8").toString("base64");
            payload = `plainb64:${b64}`;
          }

          const printData = {
            // qrData: polishedQR,
            customerName: customer.Name,
            customerNo: customer.No,
            // Add any additional label data if needed
            label: {
              title: "Customer QR Code",
              customerName: customer.Name,
              customerNo: customer.No,
              timestamp: new Date().toISOString(),
            },
            //langsung
            payload,
            customer,
          };

          // Send to external print-server
          const printRes = await axios.post(
            `${process.env.PRINTER_SERVICE_BASE_URL}/api/tsc-200/print`,
            {
              data: printData, // Gunakan struktur yang sama dengan print-tspl-single
            },
            {
              timeout: 10000, // 10 second timeout
              headers: {
                "Content-Type": "application/json",
              },
            },
          );

          const isSuccess = printRes.status === 200 && printRes.data?.success;

          return {
            customerNo: customer.No,
            customerName: customer.Name,
            success: isSuccess,
            error: isSuccess
              ? null
              : printRes.data?.message || "Failed to print",
            response: printRes.data,
          };
        } catch (error) {
          console.error(
            `Print error for customer ${customer.No}:`,
            error.message,
          );
          return {
            customerNo: customer.No,
            customerName: customer.Name,
            success: false,
            error: error.response?.data?.message || error.message,
            details: error.response?.data || null,
          };
        }
      }),
    );

    const successCount = printResults.filter((result) => result.success).length;
    const failedCount = printResults.length - successCount;

    return res.json({
      message: `Print completed: ${successCount} success, ${failedCount} failed`,
      data: printResults,
      summary: {
        total: printResults.length,
        success: successCount,
        failed: failedCount,
      },
    });
  } catch (error) {
    console.error("Error in /print-tspl endpoint:", error);
    return res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
});

// Print single customer QR code using external print-server
router.post("/print-tspl-single/:No", async (req, res) => {
  try {
    const { No } = req.params;
    const { ip, port, printerModel = "TSC-200" } = req.body;

    // Validate required parameters
    if (!ip || !port) {
      return res.status(400).json({
        message: "IP, port, diperlukan",
      });
    }

    // Validate print-server URL
    if (!process.env.PRINTER_SERVICE_BASE_URL) {
      return res.status(500).json({
        message: "PRINTER_SERVICE_BASE_URL tidak dikonfigurasi",
      });
    }

    const customer = await Customer.findOne({ No }).select("_id No Name");
    if (!customer) {
      return res.status(404).json({
        message: "Customer tidak ditemukan",
      });
    }

    // Build QR payload
    const basePayload = {
      t: "c", // type: customer
      n: customer.No,
      nm: customer.Name,
      ts: Date.now(),
    };

    let payload = JSON.stringify(basePayload);

    // Optional encryption using CUSTOMER_QR_ENCRYPT (symmetric key)
    const secret = process.env.CUSTOMER_QR_ENCRYPT;
    if (secret && typeof secret === "string" && secret.length > 0) {
      // Derive a 32-byte key from secret (sha256)
      const key = crypto.createHash("sha256").update(secret).digest();
      const iv = crypto.randomBytes(12); // GCM 96-bit IV
      const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
      const encrypted = Buffer.concat([
        cipher.update(payload, "utf8"),
        cipher.final(),
      ]);
      const authTag = cipher.getAuthTag();
      // Pack as base64 to shorten
      const packed = Buffer.concat([iv, authTag, encrypted]).toString("base64");
      payload = `encb64:${packed}`;
    } else {
      // base64 for shorter URL length
      const b64 = Buffer.from(payload, "utf8").toString("base64");
      payload = `plainb64:${b64}`;
    }

    // Prepare data for external print-server
    const printData = {
      qrData: payload,
      customerName: customer.Name,
      customerNo: customer.No,
      label: {
        title: "Customer QR Code",
        customerName: customer.Name,
        customerNo: customer.No,
        timestamp: new Date().toISOString(),
      },
    };

    // Send to external print-server
    const printRes = await axios.post(
      `${process.env.PRINTER_SERVICE_BASE_URL}/api/tsc-200/print`,
      {
        data: printData,
        printerConfig: {
          ip: ip,
          port: port,
          model: printerModel,
        },
      },
      {
        timeout: 10000, // 10 second timeout
        headers: {
          "Content-Type": "application/json",
        },
      },
    );

    const isSuccess = printRes.status === 200 && printRes.data?.success;

    if (isSuccess) {
      return res.json({
        message: "QR code berhasil dicetak",
        data: {
          customerNo: customer.No,
          customerName: customer.Name,
          success: true,
          response: printRes.data,
        },
      });
    } else {
      return res.status(500).json({
        message: "Gagal mencetak QR code",
        data: {
          customerNo: customer.No,
          customerName: customer.Name,
          success: false,
          error: printRes.data?.message || "Failed to print",
          response: printRes.data,
        },
      });
    }
  } catch (error) {
    console.error("Error in /print-tspl-single endpoint:", error);
    return res.status(500).json({
      message: "Internal server error",
      error: error.response?.data?.message || error.message,
      details: error.response?.data || null,
    });
  }
});

router.get("/customer-gallery/:No", async (req, res) => {
  const { No } = req.params;
  const { page = 1 } = req.query;
  try {
    // First, find the customer by No
    const customer = await Customer.findOne({ No })
      .select("_id No Name")
      .populate({
        path: "galleries",
      });
    if (!customer) {
      return res.json({
        message: "Customer not found",
        customerNo: No,
        total: 0,
        page: parseInt(page),
      });
    }

    // Then find FlowInstances using the customer's _id
    const flowInstances = await FlowInstance.find({
      customer: customer._id,
    })
      .populate({
        path: "flowTemplate",
        select: "inputs", // Get the flow template inputs
      })
      .skip((page - 1) * 20)
      .limit(20)
      .lean();

    // Extract images from all flow instances
    let allImages = [];

    flowInstances.forEach((flowInstance) => {
      // Get the flow template inputs to understand the structure
      const flowTemplateInputs = flowInstance.flowTemplate?.inputs || [];

      // Check requestData for images
      if (flowInstance.requestData) {
        Object.keys(flowInstance.requestData).forEach((inputId) => {
          const inputData = flowInstance.requestData[inputId];

          // Find matching template input
          const templateInput = flowTemplateInputs.find(
            (input) => input._id.toString() === inputId,
          );
          if (!templateInput) {
            // If no template found, try to detect image data anyway

            // Check if inputData contains image data
            if (Array.isArray(inputData)) {
              inputData.forEach((item, index) => {
                if (item.values && Array.isArray(item.values)) {
                  item.values.forEach((value, valueIndex) => {
                    if (
                      value &&
                      typeof value === "string" &&
                      (value.startsWith("data:image/") ||
                        value.startsWith("http"))
                    ) {
                      allImages.push({
                        src: value,
                        title: `Gambar ${index + 1} - ${valueIndex + 1}`,
                        flowInstanceTitle: flowInstance.instanceTitle,
                        statusTitle: "Request Data",
                        createdAt: flowInstance.createdAt,
                        timeClockIn: flowInstance.timeClockIn,
                      });
                    }
                  });
                }
              });
            }
            return; // Skip template-based processing
          }

          // Check if this input contains image data
          if (templateInput && templateInput.tipe === "image" && inputData) {
            console.log("Processing image input:", templateInput.title);

            // Handle direct image data - check if it's array format
            if (Array.isArray(inputData)) {
              inputData.forEach((item, index) => {
                console.log(`Processing array item ${index}:`, item);

                if (item.values && Array.isArray(item.values)) {
                  // Look for image data in values array
                  item.values.forEach((value, valueIndex) => {
                    console.log(
                      `Checking value ${valueIndex}:`,
                      typeof value,
                      value?.substring(0, 50),
                    );

                    if (
                      value &&
                      typeof value === "string" &&
                      (value.startsWith("data:image/") ||
                        value.startsWith("http"))
                    ) {
                      console.log("Found image data!");
                      allImages.push({
                        src: value,
                        title: `${templateInput.title || "Gambar"} - ${
                          index + 1
                        }`,
                        flowInstanceTitle: flowInstance.instanceTitle,
                        statusTitle: "Request Data",
                        createdAt: flowInstance.createdAt,
                        timeClockIn: flowInstance.timeClockIn,
                      });
                    }
                  });
                }
              });
            } else if (
              typeof inputData === "string" &&
              (inputData.startsWith("data:image/") ||
                inputData.startsWith("http"))
            ) {
              console.log("Found direct string image data!");
              // Direct string image data
              allImages.push({
                src: inputData,
                title: templateInput.title || "Gambar",
                flowInstanceTitle: flowInstance.instanceTitle,
                statusTitle: "Request Data",
                createdAt: flowInstance.createdAt,
                timeClockIn: flowInstance.timeClockIn,
              });
            }
          } else if (
            templateInput &&
            templateInput.tipe === "table" &&
            templateInput.table?.keysType?.includes("image") &&
            inputData
          ) {
            console.log("Processing table input:", templateInput.title);

            // Table with image columns
            if (Array.isArray(inputData)) {
              inputData.forEach((row, rowIndex) => {
                console.log(`Processing table row ${rowIndex}:`, row);

                if (row.values && Array.isArray(row.values)) {
                  templateInput.table.keys.forEach((key, keyIndex) => {
                    if (
                      templateInput.table.keysType[keyIndex] === "image" &&
                      row.values[keyIndex] &&
                      typeof row.values[keyIndex] === "string" &&
                      (row.values[keyIndex].startsWith("data:image/") ||
                        row.values[keyIndex].startsWith("http"))
                    ) {
                      console.log("Found table image data!");
                      allImages.push({
                        src: row.values[keyIndex],
                        title: `${
                          templateInput.title || "Gambar"
                        } - ${key} - Row ${rowIndex + 1}`,
                        flowInstanceTitle: flowInstance.instanceTitle,
                        statusTitle: "Request Data",
                        createdAt: flowInstance.createdAt,
                        timeClockIn: flowInstance.timeClockIn,
                      });
                    }
                  });
                }
              });
            }
          }
        });
      }

      // Also check statuses for any additional images
      flowInstance.statuses?.forEach((status) => {
        if (status.requirementsData) {
          flowTemplateInputs.forEach((templateInput) => {
            const inputData = status.requirementsData[templateInput._id];

            if (templateInput.tipe === "image" && inputData) {
              // Direct image data
              allImages.push({
                src: inputData,
                title: `${templateInput.title || "Gambar"} (${
                  status.statusTitle
                })`,
                flowInstanceTitle: flowInstance.instanceTitle,
                statusTitle: status.statusTitle,
                createdAt: flowInstance.createdAt,
                timeClockIn: flowInstance.timeClockIn,
              });
            } else if (
              templateInput.tipe === "table" &&
              templateInput.table?.keysType?.includes("image") &&
              inputData
            ) {
              // Table with image columns
              if (Array.isArray(inputData)) {
                inputData.forEach((row, rowIndex) => {
                  templateInput.table.keys.forEach((key, keyIndex) => {
                    if (
                      templateInput.table.keysType[keyIndex] === "image" &&
                      row[key]
                    ) {
                      allImages.push({
                        src: row[key],
                        title: `${templateInput.title} - ${key} - Row ${
                          rowIndex + 1
                        } (${status.statusTitle})`,
                        flowInstanceTitle: flowInstance.instanceTitle,
                        statusTitle: status.statusTitle,
                        createdAt: flowInstance.createdAt,
                        timeClockIn: flowInstance.timeClockIn,
                      });
                    }
                  });
                });
              }
            }
          });
        }
      });
    });
    // Sort by creation date (newest first)
    allImages.sort(
      (a, b) =>
        new Date(b.createdAt || b.timeClockIn) -
        new Date(a.createdAt || a.timeClockIn),
    );

    //gabungakan dengan customer.galleries
    allImages = [...allImages, ...customer.galleries];

    return res.json({
      message: "Gallery data retrieved successfully",
      data: allImages,
      total: allImages.length,
      page: parseInt(page),
    });
  } catch (error) {
    console.error("Error in customer-gallery:", error);
    return res.status(400).json({ message: error.message });
  }
});

router.post("/customer-gallery", async (req, res) => {
  const { url, title, No } = req.body;
  try {
    if (!url || !title || !No) {
      await cancelUpload(url);
      return res
        .status(400)
        .json({ message: "Data tidak lengkap, !url || !title || !No" });
    }
    const customer = await Customer.findOne({ No });
    if (!customer) {
      return res.status(404).json({ message: "Customer tidak ditemukan" });
    }
    customer.galleries.push({ url, title });
    await customer.save();
    return res.status(200).json({ message: "Data berhasil disimpan" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.post("/laporan/push/:No", async (req, res) => {
  try {
    const { No } = req.params;
    const { laporan } = req.body;

    if (!laporan || typeof laporan !== "string") {
      return res.status(400).json({ message: "laporan harus string" });
    }

    const customer = await Customer.findOne({ No });
    if (!customer) {
      return res.status(404).json({ message: "Customer tidak ditemukan" });
    }

    // Pastikan kondisiToko selalu berupa array
    if (!Array.isArray(customer.kondisiToko)) {
      customer.kondisiToko = customer.kondisiToko
        ? [String(customer.kondisiToko)]
        : [];
    }

    const exists = customer.kondisiToko.includes(laporan);
    if (exists) {
      customer.kondisiToko = customer.kondisiToko.filter((k) => k !== laporan);
    } else {
      customer.kondisiToko.push(laporan);
    }

    await customer.save();

    return res.json({
      message: "success",
      data: customer.kondisiToko,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

//yang ringan saja, pisahkan yang berat
router.get("/customer-detail/:no", async (req, res) => {
  const { no } = req.params;
  const customer = await Customer.findOne({ No: no, isDeleted: { $ne: true } });

  if (!customer) {
    return res.status(404).json({
      message: "Customer tidak ditemukan",
    });
  }

  const aggregate = await FlowInstance.aggregate([
    {
      $match: {
        "customer.No": no,
      },
    },
    {
      $group: {
        _id: null,
        totalVisit: { $sum: 1 },
        totalClockIn: { $sum: 1 },
        totalClockOut: { $sum: 1 },
      },
    },
  ]);

  const customerDetail = {
    customerData: customer,
    overview: aggregate,
  };

  return res.json(customerDetail);
});

//collect so dari be .24 & putOrder tipe. dan aggregate berapa qty nya
router.get("/history-so-customer/:No", async (req, res) => {
  const { No } = req.params;
  try {
    // 1) Resolve customer by No
    const customer = await Customer.findOne({ No }).select("_id No Name");
    if (!customer) {
      return res.status(404).json({ message: "Customer tidak ditemukan" });
    }

    // 2) Find completed FlowInstances for this customer (lean for speed)
    const flowInstances = await FlowInstance.find({
      customer: customer._id,
      overallStatus: "completed",
    })
      .select("requestData instanceTitle createdAt")
      .lean();

    // 3) Parse requestData like customer-gallery style (without relying on template)
    const mapByItemNo = new Map(); // key: values[0]
    let totalQty = 0;

    for (const inst of flowInstances) {
      const rd = inst?.requestData;
      if (!rd || typeof rd !== "object") continue;

      for (const inputId of Object.keys(rd)) {
        const raw = rd[inputId];
        if (!raw) continue;

        // Normalize to rows: array of { values: [...] }
        let rows = [];
        if (Array.isArray(raw)) {
          rows = raw.filter((r) => r && Array.isArray(r.values));
        } else if (raw && typeof raw === "object") {
          if (Array.isArray(raw.tableData)) {
            rows = raw.tableData.filter((r) => r && Array.isArray(r.values));
          } else {
            rows = Object.values(raw).filter(
              (r) => r && Array.isArray(r.values),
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

    const data = Array.from(mapByItemNo.values()).sort((a, b) =>
      a.itemNo.localeCompare(b.itemNo),
    );

    return res.json({
      message: "success",
      data,
      total: data.length,
      totalQty,
    });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

router.post("/coordinates/decide", async (req, res) => {
  const { _id, decide } = req.body;
  console.log(req.body);
  try {
    const customer = await Customer.findById(_id);
    if (!customer)
      return res.status(404).json({ message: "Customer tidak ditemukan" });

    if (!customer.location.unconfirmCoordinates) {
      return res
        .status(400)
        .json({ message: "Tidak ada koordinat yang belum dikonfirmasi" });
    }

    if (decide === "true") {
      customer.location.coordinates = customer.location.unconfirmCoordinates;
      customer.location.unconfirmCoordinates = null;
    } else {
      customer.location.unconfirmCoordinates = [];
    }
    await customer.save();
    return res.json({ message: "success" });
  } catch (error) {
    console.log(error);
    return res.status;
  }
});

router.delete("/delete/:No", async (req, res) => {
  try {
    const { No } = req.params;
    if (!No) return res.status(400).json({ message: "No: is required" });
    console.log(No);
    const customer = await Customer.findOne({ No, isDeleted: { $ne: true } });
    if (!customer)
      return res.status(404).json({ message: "Customer tidak ditemukan" });
    customer.isDeleted = true;
    await customer.save();
    return res.json({ message: "success" });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
});

export default router;
