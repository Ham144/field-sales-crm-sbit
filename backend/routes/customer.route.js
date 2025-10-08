import { Router } from "express";
import Customer from "../models/Customer.model.js";
import crypto from "node:crypto";
import FlowInstance from "../models/FlowInstance.model.js";
import { printImage } from "../utils/printerUtilEscPOS.js";
import bingkaiQR from "../utils/bingkaiQR.js";
import axios from "axios";

const router = Router();
router.post("/create", async (req, res) => {
  try {
    const newCustomers = req.body;

    const isvalidNoIdx = newCustomers.findIndex(
      (c) => c.no === undefined || c.no == ""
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
          }: koordinat tidak valid (lng='${rawLng}', lat='${rawLat}')`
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
    return res.status(500).json({ message: "error", error: err.message });
  }
});

router.get("/list", async (req, res) => {
  const { searchKey, skip, limit } = req.query;

  let query = {};
  if (searchKey) {
    query = {
      $or: [
        { Name: { $regex: searchKey, $options: "i" } },
        { No: { $regex: searchKey, $options: "i" } },
      ],
    };
  }
  const [count, customer] = await Promise.all([
    Customer.countDocuments(query),
    Customer.find(query)
      .skip(skip || 0)
      .limit(limit || 25)
      .lean(),
  ]);

  //dapatin data apakah sudah dikunjungi hari ini
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  await Promise.all(
    customer.map(async (c) => {
      const isVisited = await FlowInstance.findOne({
        org: req.user.org,
        customer: c._id,
        createdAt: { $gte: startOfDay, $lt: endOfDay },
      }).lean();

      if (isVisited) {
        c.visited = true;
      }
    })
  );

  return res.json({
    message: "berhasil data koordinat customer",
    data: customer,
    total: count,
  });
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
    let customer = await Customer.findOne({ No });

    // Jika tidak ditemukan, coba regex toleran spasi/whitespace tak terlihat
    if (!customer) {
      const escaped = No.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
      const flexible = new RegExp(`^\\s*${escaped}\\s*$`, "i");
      customer = await Customer.findOne({ No: { $regex: flexible } });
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

router.get("/getByCoordinates", async (req, res) => {
  const { longtitude, lattitude } = req.params;
  const customer = Customer.find({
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
  const { No, Name, location } = req.body;
  const customer = await Customer.findOneAndUpdate(
    { No },
    { Name, location },
    { new: true }
  );
  return res.json(customer);
});

// Generate QR payload (optionally encrypted) and a QR image URL
router.get("/getQR/:No", async (req, res) => {
  try {
    const { No } = req.params;
    if (!No) {
      return res.status(400).json({ message: "No customer diperlukan" });
    }

    const customer = await Customer.findOne({ No }).select("_id No Name");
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

    const customer = await Customer.findOne({ No: obj.n }).select(
      "_id No Name location"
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
    const customers = await Customer.aggregate([
      {
        $geoNear: {
          near: {
            type: "Point",
            coordinates: [lng, lat], // MongoDB GeoJSON: [longitude, latitude]
          },
          distanceField: "distance", // Field untuk menyimpan jarak dalam meter
          maxDistance: Number(maxDistance), // dalam meter
          spherical: true, // Menggunakan spherical calculation untuk akurasi yang lebih baik
          query: {}, // Filter tambahan jika diperlukan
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

    // Hitung kunjungan untuk setiap customer dalam 5 hari terakhir
    const visitHistoryPromises = customers.map(async (customer) => {
      const now = new Date();
      // Ambil tanggal 5 hari terakhir (termasuk hari ini). Mulai dari 4 hari lalu pukul 00:00:00 UTC
      const fiveDaysAgo = new Date(
        Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth(),
          now.getUTCDate() - 4,
          0,
          0,
          0,
          0
        )
      );

      // Ambil data kunjungan customer dalam 5 hari terakhir
      // Catatan: jangan batasi hanya yang selesai; hitung juga yang masih berjalan
      const visits = await FlowInstance.find({
        customer: customer._id,
        $or: [
          { createdAt: { $gte: fiveDaysAgo } },
          { timeClockIn: { $gte: fiveDaysAgo } },
        ],
      }).select("createdAt timeClockIn overallStatus isRequestFinished");

      // Kelompokkan berdasarkan hari (5 hari terakhir)
      // Index 0 = 4 hari lalu, ..., Index 4 = hari ini
      const dailyVisits = [0, 0, 0, 0, 0];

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
          0
        );
        const nowUTC = Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth(),
          now.getUTCDate(),
          0,
          0,
          0,
          0
        );

        const daysDiff = Math.floor(
          (nowUTC - visitUTC) / (24 * 60 * 60 * 1000)
        );

        // Jika dalam 5 hari terakhir (0-4 hari yang lalu)
        if (daysDiff >= 0 && daysDiff < 5) {
          dailyVisits[4 - daysDiff]++; // Index 4 = hari ini, index 0 = 4 hari lalu
        }
      });

      return {
        ...customer,
        lastFiveDays: dailyVisits, // [4 hari lalu, 3, 2, 1, hari ini]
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
    const customer = await Customer.findOne({ No }).select("_id No Name");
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
              "base64"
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
            }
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
            error.message
          );
          return {
            customerNo: customer.No,
            customerName: customer.Name,
            success: false,
            error: error.response?.data?.message || error.message,
            details: error.response?.data || null,
          };
        }
      })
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
      }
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

router.get("/customer-detail/:no", async (req, res) => {
  const { no } = req.params;
  const customer = await Customer.findOne({ No: no });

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

export default router;
