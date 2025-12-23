import React from "react";
const LoadingBannerTop = () => {
  return (
    <div className="fixed top-0 left-0 right-0 z-50">
      <div className="bg-blue-500/90 py-1 px-4 backdrop-blur-sm">
        <div className="flex items-center justify-center gap-2">
          <div className="animate-spin h-3 w-3 border border-white border-t-transparent rounded-full" />
          <span className="text-xs text-white font-medium">
            Mengupload gambar...
          </span>
        </div>
      </div>
      {/* Progress bar */}
      <div className="h-0.5 w-full bg-blue-200">
        <div
          className="h-full bg-blue-500 animate-pulse"
          style={{ width: "30%" }}
        />
      </div>
    </div>
  );
};
export default LoadingBannerTop;
