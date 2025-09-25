import React from "react";
import { useLocation, useNavigate } from "react-router";
import {
  HomeIcon,
  UserCheck,
  Rocket,
  TextSearch,
  CheckCircle2,
} from "lucide-react";
import Background from "./Backround";

const SideDrawer = ({ children }) => {
  const navigate = useNavigate();
  const path = useLocation();

  const menuItem = [
    {
      name: "Home",
      icon: <HomeIcon className="w-6 h-6" />,
      path: "/",
    },
    {
      name: "Kunjungan",
      icon: <Rocket className="w-6 h-6" />,
      path: "/kunjungan",
    },
    {
      name: "Proses",
      icon: <TextSearch className="w-6 h-6" />,
      path: "/process",
    },
    {
      name: "SO Terkirim",
      icon: <CheckCircle2 className="w-6 h-6" />,
      path: "/so-terkirim",
    },
    {
      name: "Profile",
      icon: <UserCheck className="w-6 h-6" />,
      path: "/profile",
    },
  ];

  const location = useLocation();

  return (
    <div className="flex flex-col ">
      <Background>{children}</Background>
      {/* Main content container */}

      {/* Bottom Navigation Bar */}

      {path.pathname !== "/login" &&
        path.pathname !== "/2fa/verification" &&
        path.pathname !== "/developer.integration" && (
          <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 w-[calc(100%-2rem)] max-w-md z-20">
            <div
              className="flex justify-around items-center h-16 px-4 rounded-xl
                   bg-gradient-to-l from-blue-100 to-indigo-200 text-white"
            >
              {menuItem.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <button
                    key={item.name}
                    onClick={() => navigate(item.path)}
                    className={`flex flex-col items-center justify-center w-full h-full transition-all duration-300 ${
                      isActive
                        ? "text-indigo-600 scale-105"
                        : "text-gray-600 hover:text-indigo-500"
                    }`}
                  >
                    <div
                      className={`p-1.5 rounded-full ${
                        isActive ? "bg-indigo-100/80" : ""
                      }`}
                    >
                      {item.icon}
                    </div>
                    <span className="text-xs mt-0.5 font-medium">
                      {item.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
    </div>
  );
};

export default SideDrawer;
