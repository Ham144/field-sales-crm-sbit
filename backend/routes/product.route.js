import { Router } from "express";
import axios from "axios";

const router = Router();

//external
router.get("/list", async (req, res) => {
  const { searchKey, skip = 0, limit = 10 } = req.query;

  try {
    const products = await axios.get(
      process.env.NODE_ENV == "production" ? process.env.MIDCSI_BASE_URL_PROD : process.env.MIDCSI_BASE_URL_DEV + "/api/v1/product/list",
      {
        params: {
          searchKey,
          skip,
          limit,
        },
        headers: {
          "x-api-key": process.env.MIDCSI_API_KEY,
        },
      }
    );
    console.log(products);
    // Return the upstream JSON payload directly (not the Axios response wrapper)
    return res.json({ data: products.data });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Internal server error",
    });
  }
});

export default router;
