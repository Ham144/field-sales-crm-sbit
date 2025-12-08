import React, { useEffect } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  HomeIcon,
  UserCheck,
  Rocket,
  TextSearch,
  CheckCircle2,
} from "lucide-react";
import Background from "./Backround";
import { useCoordinate, useUserInfo } from "@/store";
import WarningLocationPermission from "./WarningLocationPermission";
import { toast } from "sonner";

const SideDrawer = ({ children }) => {
  const navigate = useNavigate();
  const path = useLocation();
  const { userInfo } = useUserInfo();
  const { setUserPos } = useCoordinate();

  const menuItem = [
    {
      name: "Home",
      icon: <HomeIcon className="w-6 h-6" />,
      path: "/",
      isHidden: false,
    },
    {
      name: "Kunjungan",
      icon: <Rocket className="w-6 h-6" />,
      path: "/kunjungan",
      isHidden: userInfo?.description == "PROCUREMENT" ? true : false,
    },
    {
      name: "Proses",
      icon: <TextSearch className="w-6 h-6" />,
      path: "/process",
      isHidden: false,
    },
    {
      name: "SO Terkirim",
      icon: <CheckCircle2 className="w-6 h-6" />,
      path: "/so-terkirim",
      isHidden: false,
    },
    {
      name: "Profile",
      icon: <UserCheck className="w-6 h-6" />,
      path: "/profile",
      isHidden: false,
    },
  ];

  const location = useLocation();
  useEffect(() => {
    const getLocation = () => {
      if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const { latitude, longitude } = pos.coords;
            setUserPos([latitude, longitude]);
          },
          (err) => {
            if (userInfo.description != "PROCUREMENT") {
              document.getElementById("WarningLocationPermission").showModal();
            }
          }
        );
      } else {
        toast.error("Browser tidak mendukung geolocation");
      }
    };
    getLocation();
  }, [path]);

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
                   bg-gradient-to-l from-blue-100 to-blue-200 text-white"
            >
              {menuItem
                .filter((item) => !item.isHidden)
                .map((item) => {
                  const isActive = location.pathname === item.path;
                  return (
                    <button
                      key={item.name}
                      onClick={() => navigate(item.path)}
                      className={`flex flex-col items-center justify-center w-full h-full transition-all duration-300 ${
                        isActive
                          ? "text-blue-600 scale-105"
                          : "text-gray-600 hover:text-blue-500"
                      }`}
                    >
                      <div
                        className={`p-1.5 rounded-full ${
                          isActive ? "bg-blue-100/80" : ""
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
      <WarningLocationPermission key={"WarningLocationPermission"} />
    </div>
  );
};

export default SideDrawer;
