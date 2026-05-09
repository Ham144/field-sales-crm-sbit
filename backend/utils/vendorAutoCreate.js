import Vendor from "../models/Vendor.model.js";

const vendorAutoCreate = async (userInfo) => {
  if (!userInfo) return true;
  const vendorUpperCase = userInfo?.description?.split("_")[1]
    ? userInfo?.description?.split("_")[1].toUpperCase()
    : userInfo?.description?.toUpperCase();

  if (!vendorUpperCase) {
    console.log("Vendor name tidak ditemukan di description");
    return true;
  }

  const vendor = await Vendor.findOne({
    name: vendorUpperCase,
    org: userInfo.org,
  });
  if (!vendor) {
    const newVendor = new Vendor({
      name: vendorUpperCase,
      org: userInfo.org,
      members: [userInfo],
    });
    await newVendor.save();
  }
  return true;
};

export default vendorAutoCreate;
