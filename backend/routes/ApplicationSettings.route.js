import { Router } from "express";
import ApplicationSettings from "../models/ApplicationSettings.model.js";

const router = Router();

router.put("/updateSetting", async (req, res) => {
  const {
    days,
    SMDManagement,
    isCustomerAroundSectionShow,
    selectedCustomerWhiteListed,
    specificUserIntervalDays,
  } = req.body;

  try {
    let applicationSetting = await ApplicationSettings.findOne({
      org: req.user.org,
    });

    // Jika tidak ada setting, buat baru
    if (!applicationSetting) {
      applicationSetting = await ApplicationSettings.create({
        org: req.user.org,
        days: 28,
        SMDManagement: [],
      });
    }

    if (typeof days === "number") {
      applicationSetting.days = days;
    }

    if (typeof SMDManagement === "object") {
      applicationSetting.SMDManagement = SMDManagement;
    }

    if (typeof isCustomerAroundSectionShow === "boolean") {
      applicationSetting.isCustomerAroundSectionShow =
        isCustomerAroundSectionShow;
    }
    if (typeof selectedCustomerWhiteListed === "object") {
      applicationSetting.whitelistCustomer = selectedCustomerWhiteListed;
    }
    if(typeof specificUserIntervalDays == "object"){
      applicationSetting.specificUserIntervalDays = specificUserIntervalDays
    }

    await applicationSetting.save();
    return res.status(200).json({ message: "Setting berhasil diupdate" });
  } catch (error) {
    console.log(error);
    return res.status(400).json({
      message: error.message,
    });
  }
});

router.get("/", async (req, res) => {
  let applicationSetting = await ApplicationSettings.findOne({
    org: req.user.org,
  }).populate("whitelistCustomer");

  if (!applicationSetting) {
    //initialize
    applicationSetting = await ApplicationSettings.create({
      org: req.user.org,
      SMDManagement: [],
    });
  }

  return res.status(200).json({
    data: applicationSetting,
  });
});

export default router;
