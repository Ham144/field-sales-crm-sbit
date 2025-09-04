import React from "react";
import { useLocation, useNavigate } from "react-router";
import {
  HomeIcon,
  UserCheck,
  ShoppingCartIcon,
  ArrowDownUp,
} from "lucide-react";
import Background from "./Backround";

const SideDrawer = ({ children }) => {
  const navigate = useNavigate();

  const menuItem = [
    {
      name: "Home",
      icon: <HomeIcon className="w-6 h-6" />,
      path: "/",
    },
    {
      name: "New Request",
      icon: <ShoppingCartIcon className="w-6 h-6" />,
      path: "/request",
    },
    {
      name: "process",
      icon: <ArrowDownUp className="w-6 h-6" />,
      path: "/process",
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
      <div className="fixed bottom-0 left-0 right-0 border-t bg-white/50 backdrop-blur-sm shadow-lg z-50">
        <div className="flex justify-around items-center h-16 px-2">
          {menuItem.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.name}
                onClick={() => navigate(item.path)}
                className={`flex flex-col items-center justify-center w-full h-full transition-colors duration-200 ${
                  isActive ? "text-indigo-800" : "text-white"
                }`}
              >
                {item.icon}
                <span className="text-xs mt-1 font-medium">{item.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SideDrawer;
