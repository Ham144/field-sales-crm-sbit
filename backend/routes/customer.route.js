import { Router } from "express";
import Customer from "../models/Customer.model.js";
import crypto from "node:crypto";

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
      .limit(limit || 25),
  ]);

  return res.json({
    message: "berhasil data koordinat customer",
    data: customer,
    total: count,
  });
});

router.post("/getByNo", async (req, res) => {
  const { No } = req.params;
  const customer = await Customer.findOne({ No });
  return customer;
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
        $maxDistance: 1000,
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

export default router;
