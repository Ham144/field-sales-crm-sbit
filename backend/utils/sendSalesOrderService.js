import axios from "axios";

const salesOrderService = {
  sendSalesOrder: async ({
    customerNo,
    keterangan,
    products,
    userInfo,
    requestDeliveryDate,
  }) => {
    try {
      const url = `${process.env.NODE_ENV == "production" ? process.env.MIDCSI_BASE_URL_PROD : process.env.MIDCSI_BASE_URL_DEV}/api/v1/salesOrder/new`;
      const response = await axios.post(
        url,
        {
          customer: customerNo,
          products,
          keterangan,
          requestDeliveryDate,
        },
        {
          headers: {
            "x-api-key": process.env.MIDCSI_API_KEY,
            "Content-Type": "application/json",
            "user-info": JSON.stringify(userInfo || {}),
          },
        }
      );
      if (response.status < 300) {
        return true;
      } else {
        console.log("gagal mengirim SO ", customerNo);
        console.log(response.data);
        return false;
      }
    } catch (error) {
      console.log(error);
      return false;
    }
  },
};

export default salesOrderService;
