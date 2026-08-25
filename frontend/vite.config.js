import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import tailwindcss from "tailwindcss";
import fs from "fs";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/api": {
        target: "http://192.168.169.12:1990",
        changeOrigin: true,
        secure: false,
      },
      "/so": {
        target: "http://192.168.169.12:1990",
        changeOrigin: false,
        secure: false,
      },
      "/uploads": {
        target: "http://192.168.169.12:1990",
        changeOrigin: false,
        secure: false,
      },
    },
    https: (() => {
      const keyPath = "./192.168.169.12-key.pem";
      const certPath = "./192.168.169.12.pem";
      if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
        return {
          key: fs.readFileSync(keyPath),
          cert: fs.readFileSync(certPath),
        };
      }
      const altKeyPath = "./certs/selfsigned.key";
      const altCertPath = "./certs/selfsigned.crt";
      if (fs.existsSync(altKeyPath) && fs.existsSync(altCertPath)) {
        return {
          key: fs.readFileSync(altKeyPath),
          cert: fs.readFileSync(altCertPath),
        };
      }
      return false; // Fallback to HTTP if certificates are missing
    })(),
    host: "0.0.0.0",
    port: "1991",
    historyApiFallback: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: [
            "react",
            "react-dom",
            "react-router-dom",
            "@tanstack/react-query",
            "zustand",
            "lucide-react",
          ],
          ui: [
            "tailwindcss",
            "daisyui",
            "class-variance-authority",
            "clsx",
            "tailwind-merge",
          ],
        },
        chunkFileNames: "assets/js/[name]-[hash].js",
        entryFileNames: "assets/js/[name]-[hash].js",
        assetFileNames: "assets/[ext]/[name]-[hash].[ext]",
      },
    },
    minify: "terser",
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      },
    },
  },
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-router-dom",
      "@tanstack/react-query",
      "zustand",
      "lucide-react",
    ],
  },
});
