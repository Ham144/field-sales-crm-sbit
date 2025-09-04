import React from "react";

const Background = ({ children }) => {
  return (
    <div className="relative flex flex-col min-h-screen w-full overflow-hidden">
      {/* Main background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-900 via-indigo-800 to-indigo-900" />

      {/* Floating blurred blobs */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-indigo-500 rounded-full filter blur-3xl opacity-30 animate-float-slow" />
      <div className="absolute top-1/3 right-1/4 w-80 h-80 bg-purple-500 rounded-full filter blur-3xl opacity-30 animate-float-medium animation-delay-2000" />
      <div className="absolute bottom-1/4 left-1/3 w-72 h-72 bg-cyan-400 rounded-full filter blur-3xl opacity-20 animate-float-fast animation-delay-4000" />
      <div className="absolute -bottom-40 -right-40 w-[30rem] h-[30rem] bg-pink-500 rounded-full filter blur-3xl opacity-20 animate-float-slow animation-delay-6000" />

      {/* Light reflection effect */}
      <div className="absolute top-0 left-0 right-0 h-40 bg-gradient-to-b from-white/10 to-transparent pointer-events-none" />
      <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-white/5 to-transparent pointer-events-none" />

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
