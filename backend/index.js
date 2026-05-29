import express from "express";
import "dotenv/config";
import { connectDB } from "./utils/connectDB.js";
import cors from "cors";
import authenticate from "./middlewares/authenticate.js";
import cookieParser from "cookie-parser";
import path from "path";
import FlexSourceDataRoutes from "./routes/flexSourceData.route.js";
import flowAndPointRoutes from "./routes/flowAndPoint.route.js";
import flowInstanceroutes from "./routes/flowInstance.route.js";
import fileRoutes from "./routes/file.route.js";
import customerRoutes from "./routes/customer.route.js";
import whatappRoute from "./routes/whatsapp.route.js";
import fs from "fs";
import agendaRoute from "./routes/agenda.route.js";
import productRoute from "./routes/product.route.js";
import externalRoutesSo from "./routes/externalSO.route.js";
import summaryRoute from "./routes/summary.route.js";
import applicationSetttingsRoutes from "./routes/ApplicationSettings.route.js";
import IndividuTargetRoutes from "./routes/individuTarget.route.js";
import myCustomerRoutes from "./routes/myCustomer.route.js";
import vendorRoutes from "./routes/vendor.route.js";
import customerVisitBookRoutes from "./routes/customerVisitBook.route.js";
import cronScheduleRoutes, {
  initializeCronSchedules,
} from "./routes/cronSchedule.route.js";
import configRoutes from "./routes/config.route.js";

//initilize /uploads dir because its needed
const uploadPath = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadPath)) {
  fs.mkdirSync(uploadPath, { recursive: true });
}

const isProduction = process.env.NODE_ENV === "production";

const corsOrigin = isProduction
  ? [process.env.FRONTEND_BASE_URL_PROD]
  : ["https://192.168.169.12", "https://192.168.169.12:1991"];

const app = express();

//midlerwares
app.use(express.json({ limit: "100mb" }));
app.use(express.urlencoded({ extended: true, limit: "100mb" }));
app.use(cookieParser());
app.use(
  cors({
    origin: corsOrigin,
    credentials: true,
  }),
);

//database
connectDB().then(() => {
  // Initialize cron schedules setelah DB siap
  initializeCronSchedules();
});

//public seutuhnya || kalau sebagian, tambah ke noAuthOriginalUrl js
app.get("/", async (req, res) => {
  return res.send("BACKEND : SMD");
});

//routes
app.use("/so/api", externalRoutesSo);
app.use("/api/flexSourceData", authenticate, FlexSourceDataRoutes);
app.use("/api/flow", authenticate, flowAndPointRoutes); //ini untuk designernya
app.use("/api/flowInstance", authenticate, flowInstanceroutes); //ini untuk user
app.use("/api/file", authenticate, fileRoutes);
app.use("/api/vendor", authenticate, vendorRoutes);
app.use("/api/customer", authenticate, customerRoutes);
app.use("/api/whatsapp", authenticate, whatappRoute);
app.use("/api/agenda", authenticate, agendaRoute);
app.use("/api/product", authenticate, productRoute);
app.use("/api/summary", authenticate, summaryRoute);
app.use("/api/applicationSettings", authenticate, applicationSetttingsRoutes);
app.use("/api/individu-target", authenticate, IndividuTargetRoutes);
app.use("/api/my-customer", authenticate, myCustomerRoutes);
app.use("/api/customer-book", authenticate, customerVisitBookRoutes);
app.use("/api/cron-schedule", authenticate, cronScheduleRoutes);
app.use("/api/config", authenticate, configRoutes);

// Izinkan CORS untuk static uploads (jika frontend beda origin/port)
app.use("/uploads", (req, res, next) => {
  res.header("Access-Control-Allow-Origin", req.headers.origin || "*");
  res.header("Access-Control-Allow-Credentials", "true");
  next();
});

// Serve folder uploads sebagai static files
app.use(
  "/uploads",
  express.static(uploadPath, {
    maxAge: "1d",
    setHeaders: (res) => {
      // Optional: kalau gambar di-embed dari origin lain
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    },
  }),
);

const port = process.env.PORT;
app.listen(port, "0.0.0.0", () =>
  console.log(`Server Berjalan di port ${port} pada semua interface`),
);
