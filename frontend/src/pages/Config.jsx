import React from "react";
import PengelolaSideBarMenu from "@/components/PengelolasSideBarMenu";
import { SOAP_CONFIG_URL, NODE_ENV } from "@/api/constant";
import { ExternalLink, Settings2 } from "lucide-react";

export default function Config() {
  return (
    <PengelolaSideBarMenu>
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-100 via-purple-100 to-blue-100" />
      <div className="relative z-10 p-6 max-w-2xl">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-purple-500 to-indigo-600 p-6 text-white">
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Settings2 className="w-7 h-7" />
              Config Manager
            </h1>
            <p className="opacity-90 mt-1">
              Konfigurasi SOAP sudah dipindahkan ke service terpisah
            </p>
          </div>

          <div className="p-6 space-y-4">
            <p className="text-gray-700">
              Pengaturan SOAP (URL, credentials, SOAPAction, XMLNS) tidak lagi
              dikelola di S-BIT. Silakan buka halaman konfigurasi SOAP sesuai
              environment.
            </p>

            <div className="rounded-lg border border-indigo-100 bg-indigo-50 p-4 text-sm text-indigo-900">
              <p>
                Environment saat ini:{" "}
                <span className="font-semibold">{NODE_ENV}</span>
              </p>
              <p className="mt-1 break-all text-indigo-700">{SOAP_CONFIG_URL}</p>
            </div>

            <a
              href={SOAP_CONFIG_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary bg-orange-500 border-0 text-white rounded-lg inline-flex items-center gap-2"
            >
              Buka Konfigurasi SOAP
              <ExternalLink className="w-4 h-4" />
            </a>

            <p className="text-xs text-gray-500">
              AD / SMTP organisasi tetap dikelola lewat SuperTenant atau
              registrasi organisasi.
            </p>
          </div>
        </div>
      </div>
    </PengelolaSideBarMenu>
  );
}
