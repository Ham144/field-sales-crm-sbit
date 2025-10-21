import { Router } from "express";
import Vendor from "../models/Vendor.model.js";
import mongoose from "mongoose";
import { userService } from "../utils/userServices.js";

const router = Router();

router.post("/create", async (req, res) => {
  const { name, members } = req.body;
  if (!req.user || !req.user.org) {
    return res.status(401).json({ message: "Unauthorized or missing org" });
  }

  try {
    if (!name) {
      return res.status(400).json({ message: "Nama Vendor wajib diisi" });
    }

    const vendorNameUpper = name.toUpperCase();
    const isExistingVendor = await Vendor.findOne({
      name: vendorNameUpper,
      org: req.user.org,
    }).lean();

    if (isExistingVendor) {
      return res.status(400).json({ message: "Vendor already exists" });
    }

    //validasi semua members apakah valid
    const validMembers = await userService.findManyByIds(members);
    if (validMembers.length !== members.length) {
      return res.status(400).json({ message: "Beberapa userId tidak valid" });
    }

    // Convert member IDs to user objects
    const memberObjects = validMembers.map((user) => ({
      username: user.username,
      _id: user._id,
      email: user.email,
    }));

    //periksa member yang diikutsertakan apakah sudah terdaftar di Vendor lain
    // periksa apakah ada anggota yang sudah tergabung di Vendor lain dalam org ini
    const VendorsWithMembers = await Vendor.find({
      org: req.user.org,
      "members._id": { $in: members },
    }).lean();

    if (VendorsWithMembers.length > 0) {
      const usedMemberIds = new Set();
      VendorsWithMembers.forEach((ven) => {
        ven.members.forEach((m) => {
          if (members.includes(m.toString())) {
            usedMemberIds.add(m.toString());
          }
        });
      });

      const usedUsers = await userService.findManyByIds(
        Array.from(usedMemberIds)
      );

      return res.status(400).json({
        message: "Beberapa member sudah tergabung di Vendor lain",
        usedMembers: usedUsers,
      });
    }

    await Vendor.create({
      name: vendorNameUpper,
      org: req.user.org,
      members: memberObjects,
    });
    return res.json({ message: "Vendor berhasil dibuat" });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
});

router.get("/findById/:_id", async (req, res) => {
  const _id = req.params._id;

  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(400).json({ message: "ID tidak valid" });
  }

  const Vendor = await Vendor.findOne({
    _id,
    org: req.user.org,
  }).lean();

  if (!Vendor) {
    return res.status(404).json({ message: "Tidak ditemukan Vendor tersebut" });
  }

  return res.json({ data: Vendor });
});

router.get("/list", async (req, res) => {
  try {
    const Vendors = await Vendor.find({ org: req.user.org }).lean();

    // Fetch member details via service
    for (const ven of Vendors) {
      if (ven.members && ven.members.length > 0) {
        ven.members = await userService.findManyByIds(ven.members);
      }
    }
    return res.json({
      data: Vendors,
    });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ message: "Gagal, terjadi kesalahan di server" });
  }
});

router.put("/edit/:_id", async (req, res) => {
  const _id = req.params._id;
  const { name, members } = req.body;

  if (!req.user || !req.user.org) {
    return res.status(401).json({ message: "Unauthorized or missing org" });
  }

  try {
    const isExistingVendor = await Vendor.findOne({
      _id,
      org: req.user.org,
    });

    if (!isExistingVendor) {
      return res.status(404).json({ message: "Vendor tidak ditemukan" });
    }

    const vendorNameUpper = name.toUpperCase();

    // validasi semua members apakah valid
    const validMembers = await userService.findManyByIds(members);
    if (validMembers.length !== members.length) {
      return res
        .status(400)
        .json({ message: "Gagal, beberapa member dipilih tidak valid" });
    }

    // Convert member IDs to user objects
    const memberObjects = validMembers.map((user) => ({
      username: user.username,
      _id: user._id,
      email: user.email,
    }));

    // cek apakah ada member yang sudah tergabung di Vendor lain (selain Vendor ini)
    const VendorsWithMembers = await Vendor.find({
      org: req.user.org,
      _id: { $ne: _id }, // exclude Vendor yang sedang diedit
      "members._id": { $in: members },
    }).lean();

    if (VendorsWithMembers.length > 0) {
      const usedMemberIds = new Set();

      VendorsWithMembers.forEach((ven) => {
        ven.members.forEach((m) => {
          if (members.includes(m.toString())) {
            usedMemberIds.add(m.toString());
          }
        });
      });

      if (usedMemberIds.size > 0) {
        const usedUsers = await userService.findManyByIds(
          Array.from(usedMemberIds)
        );

        return res.status(400).json({
          message: "Beberapa member sudah tergabung di Vendor lain",
          usedMembers: usedUsers,
        });
      }
    }

    // update Vendor
    await Vendor.updateOne(
      { _id },
      {
        $set: {
          name: vendorNameUpper,
          members: memberObjects,
        },
      }
    );

    return res.json({ message: "Berhasil mengedit" });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ message: "Gagal mengedit: " + error.message });
  }
});

// router.delete("/delete/:id", async (req, res) => {
//   try {
//     await Vendor.deleteOne({ _id: req.params.id, org: req.user.org });
//     return res.json({ message: "Berhasil menghapus" });
//   } catch (error) {
//     console.log(error);
//     return res.status(500).json({ message: "Gagal mengahpsu" });
//   }
// });

export default router;
