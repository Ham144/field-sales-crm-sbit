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
      const url = `${
        process.env.NODE_ENV == "production"
          ? process.env.MIDCSI_BASE_URL_PROD
          : process.env.MIDCSI_BASE_URL_DEV
      }/api/v1/salesOrder/new`;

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
        },
      );
      if (response.status < 300) {
        return { success: true, data: response.data };
      } else {
        console.log(response.data);
        return { success: false, error: " response.data" };
      }
    } catch (error) {
      return { success: false, error: error.message };
    }
  },
  confirmSalesOrder: async (id, userInfo) => {
    const url = `${
      process.env.NODE_ENV == "production"
        ? process.env.MIDCSI_BASE_URL_PROD
        : process.env.MIDCSI_BASE_URL_DEV
    }/api/v1/salesOrder/confirm`;

    const response = await axios.post(
      url,
      {
        id,
      },
      {
        headers: {
          "x-api-key": process.env.MIDCSI_API_KEY,
          "Content-Type": "application/json",
          "user-info": JSON.stringify(userInfo || {}),
        },
      },
    );
    if (response.status < 300) {
      return { success: true, data: response.data };
    } else {
      return { success: false, error: response.data };
    }
  },
  myStatsSo: async (startDate, endDate, userInfo) => {
    const url = `${
      process.env.NODE_ENV == "production"
        ? process.env.MIDCSI_BASE_URL_PROD
        : process.env.MIDCSI_BASE_URL_DEV
    }/api/v1/salesOrder/my-stats-so`;
    const response = await axios.get(url, {
      params: {
        startDate,
        endDate,
      },
      headers: {
        "x-api-key": process.env.MIDCSI_API_KEY,
        "Content-Type": "application/json",
        "user-info": JSON.stringify(userInfo || {}),
      },
    });
    if (response.status < 300) {
      return { success: true, data: response.data };
    } else {
      return { success: false, error: response.data };
    }
  },
};

export default salesOrderService;
