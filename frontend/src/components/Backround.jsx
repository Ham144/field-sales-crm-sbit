import React from "react";

const Background = ({ children }) => {
  return (
    <div className="relative flex flex-col min-h-screen w-full overflow-hidden">
      {/* Main background gradient */}
      {/* Main blue background - medium tone */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-800 via-blue-700 to-slate-800" />

      {/* Floating blurred blobs dengan opacity lebih tinggi */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-blue-600 rounded-full filter blur-3xl opacity-25 animate-float-slow" />
      <div className="absolute top-1/3 right-1/4 w-80 h-80 bg-cyan-500 rounded-full filter blur-3xl opacity-20 animate-float-medium animation-delay-2000" />
      <div className="absolute bottom-1/4 left-1/3 w-72 h-72 bg-orange-400 rounded-full filter blur-3xl opacity-15 animate-float-fast animation-delay-4000" />
      <div className="absolute -bottom-40 -right-40 w-[30rem] h-[30rem] bg-blue-700 rounded-full filter blur-3xl opacity-20 animate-float-slow animation-delay-6000" />

      {/* Additional accent blobs */}
      <div className="absolute top-1/2 left-1/4 w-64 h-64 bg-cyan-600 rounded-full filter blur-3xl opacity-15 animate-float-medium animation-delay-3000" />

      {/* Light reflection effects */}
      <div className="absolute top-0 left-0 right-0 h-40 bg-gradient-to-b from-white/10 to-transparent pointer-events-none" />
      <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-blue-800/25 to-transparent pointer-events-none" />

      {/* Subtle grid pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.1)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_50%,black,transparent)]" />

      {/* Main content */}
      <div className="relative h-full w-full z-10 p-6">{children}</div>

      {/* CSS styles */}
      <style jsx>{`
        @keyframes float {
          0%,
          100% {
            transform: translateY(0) translateX(0) scale(1);
          }
          33% {
            transform: translateY(-15px) translateX(10px) scale(1.05);
          }
          66% {
            transform: translateY(8px) translateX(-10px) scale(0.95);
          }
        }

        .animate-float-slow {
          animation: float 30s infinite ease-in-out;
        }

        .animate-float-medium {
          animation: float 25s infinite ease-in-out;
        }

        .animate-float-fast {
          animation: float 20s infinite ease-in-out;
        }

        .animation-delay-2000 {
          animation-delay: 2s;
        }

        .animation-delay-4000 {
          animation-delay: 4s;
        }

        .animation-delay-6000 {
          animation-delay: 6s;
        }
      `}</style>
    </div>
  );
};

export default Background;
