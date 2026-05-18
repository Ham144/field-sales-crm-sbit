import { createRoot } from "react-dom/client";
import "./index.css";
import { Route, RouterProvider, createRoutesFromElements } from "react-router";
import React from "react";
import { createBrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import Login from "./pages/Login.jsx";
import Home from "./pages/Home.jsx";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Profile from "./pages/Profile.jsx";
import NotFound from "./pages/not-found.jsx";
import LevelWrapper from "./components/LevelWrapper";
import Config from "./pages/Config";
import InventoryManagement from "./pages/InventoryManagement";
import KunjunganPage from "./pages/KunjunganPage";
import FlowManagement from "./pages/FlowManagement";
import RequestStartCreatePage from "./pages/RequestStartCreatePage";
import FlowDesignEdit from "./pages/FlowDesignEdit";
import FlowDesignCreate from "./pages/FlowDesignCreate";
import SourceDataOption from "./pages/SourceDataOption";
import ProcessPage from "./pages/ProcessPage";
import StatusFullfillmentPage from "./components/StatusFullfillmentPage";
import RequestEditPage from "./pages/RequestEditPage";
import OnlyPreview from "./pages/OnlyPreview";
import SuperTenantPage from "./pages/SuperTenantPage";
import LibraryManagement from "./pages/LibraryManagement";
import DownloadProcessPage from "./pages/DownloadProcessPage";
import CustomerManagement from "./pages/CustomerManagement";
import AbsensiPage from "./pages/AbsensiPage";
import VerifyOtp from "./pages/VerifyOtppage";
import WhatsappSession from "./pages/WhatsappSession";
import CustomerDetailPage from "./pages/CustomerDetailPage";
import AgendaPage from "./pages/AgendaPage";
import Verification2Fa from "./pages/Verification2Fa";
import ManagemenProduct from "./pages/ProductManagement";
import ManagemenAccount from "./pages/AccountManagement";
import DeveloperPage from "./pages/DeveloperPage";
import StockCheckPage from "./pages/StockCheckPage";
import SoLangsungPage from "./pages/SoLangsungPage";
import SoTerkirimPage from "./pages/SoTerkirimPage";
import OverduePage from "./pages/OverduePage";
import OverdueStatistics from "./pages/OverdueStatistics";
import DownloadSoPage from "./pages/DownloadSoPage";
import OverdueDownloader from "./pages/OverdueDownloader";
import ApplicationPreference from "./pages/ApplicationPreference";
import IndividuTargetPage from "./pages/IndividuTargetPage";
import MyCustomerManagePage from "./pages/MyCustomerManagePage";
import VendorManagement from "./pages/VendorManagement";
import BookVisitPage from "./pages/BookVisitPage";
import CronSchedulePage from "./pages/CronSchedulePage";
// import RegisterPage from "./pages/RegisterPage";

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route path="/" element={<App />}>
      <Route path="/" element={<LevelWrapper />}>
        <Route index={true} path="/" element={<Home />} />
        <Route
          path="/pengelolaan/inventory"
          element={<InventoryManagement />}
        />
        {/* menu User awam */}
        <Route path="/kunjungan" element={<KunjunganPage />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/process/:instanceId?" element={<ProcessPage />} />
        <Route path="/book-visit" element={<BookVisitPage />} />

        <Route
          path="/request/create/:id" //templateId
          element={<RequestStartCreatePage />}
        />
        <Route path="/individu-target" element={<IndividuTargetPage />} />
        <Route
          path="/my-customer-management"
          element={<MyCustomerManagePage />}
        />
        <Route
          path="/request/absensi/:id" //templateId
          element={<AbsensiPage />}
        />
        <Route
          path="/customer-detail/:no" //customer No
          element={<CustomerDetailPage />}
        />
        <Route
          path="/request/edit/:instanceId" //instanceId
          element={<RequestEditPage />}
        />
        <Route
          path="/status/fulfillment/:instanceId"
          element={<StatusFullfillmentPage />}
        />
        <Route
          index={true}
          path="/status/isOnlyPreview/:instanceId"
          element={<OnlyPreview />}
        />{" "}
        <Route index={true} path="/agenda/create" element={<AgendaPage />} />
        <Route
          index={true}
          path="/process/download"
          element={<DownloadProcessPage />}
        />
        {/* dari sales order Pink midcsi */}
        <Route path="/developer.integration" element={<DeveloperPage />} />
        <Route path="/management/product" element={<ManagemenProduct />} />
        <Route path="/management/account" element={<ManagemenAccount />} />
        <Route path="/2fa/verification" element={<Verification2Fa />} />
        <Route path="/stockCheck" element={<StockCheckPage />} />
        <Route path="/so-langsung" element={<SoLangsungPage />} />
        <Route path="/so-terkirim" element={<SoTerkirimPage />} />
        <Route path="/overdue/list" element={<OverduePage />} />
        <Route path="/overdue/statistics" element={<OverdueStatistics />} />
        <Route path="/overdue/downloader" element={<OverdueDownloader />} />
        <Route path="/download/so/data" element={<DownloadSoPage />} />
        {/* menu IT and admin */}
        <Route path="/management/customer" element={<CustomerManagement />} />
        <Route path="/management/config/app" element={<Config />} />
        <Route
          path="/management/app/preference"
          element={<ApplicationPreference />}
        />
        <Route path="/management/flow" element={<FlowManagement />} />
        <Route path="/management/vendor" element={<VendorManagement />} />
        <Route path="/supertenant/management" element={<SuperTenantPage />} />
        <Route
          path="/management/sourceData/options"
          element={<SourceDataOption />}
        />
        <Route path="/management/flow/edit/:id" element={<FlowDesignEdit />} />
        <Route
          path="/management/config/whatsapp/session"
          element={<WhatsappSession />}
        />
        <Route
          path="/management/flow/create/design"
          element={<FlowDesignCreate />}
        />
        <Route
          path="/management/LibraryManagement"
          element={<LibraryManagement />}
        />
        <Route
          path="/management/cron-schedule"
          element={<CronSchedulePage />}
        />
      </Route>
      <Route index={true} path="/login" element={<Login />} />
      <Route index={true} path="/verify-otp-wa" element={<VerifyOtp />} />
      {/* <Route index={true} path="/register" element={<RegisterPage />} /> */}

      <Route path="*" element={<NotFound />} />
    </Route>
  )
);

const queryClient = new QueryClient();

createRoot(document.getElementById("root")).render(
  <QueryClientProvider client={queryClient}>
    <RouterProvider router={router} />
  </QueryClientProvider>
);
