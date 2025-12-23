import React from "react";
import { Outlet } from "react-router";
import { Toaster } from "sonner";
import Navigation from "./components/Navigation";
import FloatingChat from "./components/FloatingChat";
import "antd/dist/reset.css"; // untuk Antd v5
import "leaflet/dist/leaflet.css";
import { useUploadPhoto } from "./store";
import LoadingBannerTop from "./components/LoadingBannerTop";

function App() {
  const { isUploading } = useUploadPhoto();

  return (
    <div className={`font-sans mx-auto h-full max-h-screen overflow-auto`}>
      <Toaster position="top-center" />
      <main className="z-0">
        {isUploading && <LoadingBannerTop />}
        <Navigation children={<Outlet />} />
      </main>
      <FloatingChat />
    </div>
  );
}

export default App;
