import React from "react";

const LoadingLebay = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex justify-center items-center">
      <div className="text-center space-y-8">
        {/* Animated Logo/Icon */}
        <div className="relative">
          <div className="w-20 h-20 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto shadow-2xl shadow-blue-500/30 animate-pulse">
            <svg
              className="w-10 h-10 text-white"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 10V3L4 14h7v7l9-11h-7z"
              />
            </svg>
          </div>

          {/* Pulsing Rings */}
          <div className="absolute inset-0 border-4 border-blue-500/30 rounded-2xl animate-ping"></div>
          <div className="absolute inset-0 border-4 border-purple-500/20 rounded-2xl animate-pulse"></div>
        </div>

        {/* Loading Text */}
        <div className="max-w-md mx-auto space-y-4">
          <div className="text-center space-y-2">
            <p className="text-gray-800 font-semibold">
              Sedang memeriksa sistem
            </p>
            <div className="w-24 h-1 bg-gray-200 rounded-full mx-auto overflow-hidden">
              <div className="h-full bg-gradient-to-r from-blue-500 to-purple-600 rounded-full animate-pulse w-3/4"></div>
            </div>
          </div>

          <div className="grid gap-3">
            {[
              "Memeriksa update template",
              "Mengambil authorized approval",
              "Mengambil data instance",
              "Mengambil data request",
              "memeriksa status anda",
            ].map((item, index) => (
              <div
                key={index}
                className="flex items-center gap-3 p-3 bg-gradient-to-r from-white to-gray-50 rounded-xl border border-gray-200/60 shadow-sm"
              >
                <div className="flex items-center justify-center w-6 h-6 bg-blue-100 rounded-full">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-ping"></div>
                </div>
                <span className="text-gray-700 font-medium flex-1">{item}</span>
                <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin"></div>
              </div>
            ))}
          </div>
        </div>
        {/* Animated Dots */}
        <div className="flex justify-center space-x-2">
          <div
            className="w-3 h-3 bg-blue-500 rounded-full animate-bounce"
            style={{ animationDelay: "0ms" }}
          ></div>
          <div
            className="w-3 h-3 bg-blue-500 rounded-full animate-bounce"
            style={{ animationDelay: "150ms" }}
          ></div>
          <div
            className="w-3 h-3 bg-blue-500 rounded-full animate-bounce"
            style={{ animationDelay: "300ms" }}
          ></div>
        </div>
      </div>
    </div>
  );
};

export default LoadingLebay;
