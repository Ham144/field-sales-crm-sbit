import ApplicationSettings from "../models/ApplicationSettings.model.js";
import CustomerVisitBook from "../models/CustomerVisitBook.model.js";
import FlowInstance from "../models/FlowInstance.model.js";

const checkSameCustomerAgain = async ({ customerId, org, req }) => {
  let applicationSetting = await ApplicationSettings.findOne({ org }).populate(
    "whitelistCustomer",
    "specificUserIntervalDays"
  );

  // ⬇️ JIKA BELUM ADA, CREATE SEKALI SAJA
  if (!applicationSetting) {
    applicationSetting = await ApplicationSettings.findOneAndUpdate(
      { org },
      {
        $setOnInsert: {
          days: 7,
          SMDManagement: [],
          isCustomerAroundSectionShow: true,
          whitelistCustomer: [],
        },
      },
      { upsert: true, new: true }
    );
  }

  // ✅ whitelist pass
  const isWhitelisted = applicationSetting.whitelistCustomer.some((customer) =>
    customer._id.equals(customerId)
  );

  const visitDate = new Date();
  const dayStart = new Date(visitDate);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(visitDate);
  dayEnd.setHours(23, 59, 59, 999);
  const isAlreadyBooked = await CustomerVisitBook.findOne({
    customer: customerId,
    username: req.user.username,
    visitDate: {
      $gte: dayStart,
      $lte: dayEnd,
    },
    isVisited: false,
  });


  //kembalikan false(lulus) jika customer di whitelist atau emang sudah di book
  if (isWhitelisted || isAlreadyBooked) {
    return false;
  }

  //application preference section
  let days = applicationSetting.specificUserIntervalDays.find(
    (rule) => rule.username === req.user.username
  ).days || applicationSetting.days || 0;
  if(days === 0){
    return false;
  }

  console.log(days)
  
  const flowInstance = await FlowInstance.findOne({
    customer: customerId,
    createdAt: {
      $gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000),
    },
    org,
    "requestedBy._id": req.user._id,
  });

  return !!flowInstance;
};

export default checkSameCustomerAgain;
