import ApplicationSettings from "../models/ApplicationSettings.model.js";
import FlowInstance from "../models/FlowInstance.model.js";

const checkSameCustomerAgain = async ({ customerNo, org, req }) => {
  const applicationSetting = await ApplicationSettings.findOne({ org });

  const days = applicationSetting?.days ?? 7;

  // cari apakah ada flow instance dalam rentang 28 hari terakhir
  const flowInstance = await FlowInstance.findOne({
    customer: customerNo,
    createdAt: {
      $gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000),
    },
    org: org,
    "requestedBy._id": String(req.user._id),
  });

  return !!flowInstance; // true jika ditemukan, false jika tidak
};

export default checkSameCustomerAgain;
