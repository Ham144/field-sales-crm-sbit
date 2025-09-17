import React from "react";
import { Outlet } from "react-router";
import { Toaster } from "react-hot-toast";
import Navigation from "./components/Navigation";
import FloatingChat from "./components/FloatingChat";
import "antd/dist/reset.css"; // untuk Antd v5
import "leaflet/dist/leaflet.css";

function App() {
  return (
    <div className={`font-sans mx-auto h-full max-h-screen overflow-auto`}>
      <Toaster position="top-center z-[9999999]" />
      <main className="z-0">
        <Navigation children={<Outlet />} />
      </main>
      <FloatingChat />
    </div>
  );
}

export default App;
