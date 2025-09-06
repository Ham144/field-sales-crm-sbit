import React from "react";
import { Outlet } from "react-router";
import { Toaster } from "react-hot-toast";
import Navigation from "./components/Navigation";
import "antd/dist/reset.css"; // untuk Antd v5
import "leaflet/dist/leaflet.css";

function App() {
  return (
    <div className={`font-sans mx-auto h-full`}>
      <Toaster position="top-center z-[9999999] " />
      <main className="z-0">
        <Navigation children={<Outlet />} />
      </main>
    </div>
  );
}

export default App;
