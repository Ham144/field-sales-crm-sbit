import { Router } from "express";
import Customer from "../models/Customer.model.js";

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

export default router;
