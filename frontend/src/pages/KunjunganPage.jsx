import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import flowApi from "@/api/flowApi";
import ModalOption from "@/components/ModalOption";
import FlowStatusModal from "@/components/StatusPreviewModal";
import { Search, Info, Users, Eye, Zap, Layers, FileText} from "lucide-react"


export const initialFilterRequestPage = {
  forMe: true,
};

export default function KunjunganPage() {
  const [searchKey, setSearchKey] = useState("");
  const [selectedFlow, setSelectedFlow] = useState(null);
  const [filter, setFilter] = useState(initialFilterRequestPage);
  const [columns, setColumns] = useState(1);

  const { data: flowList } = useQuery({
    queryKey: ["flows", searchKey],
    queryFn: () => flowApi.getAllFlowNameAndDescForRequest(searchKey, filter),
  });

  const closeStatusModal = () => {
    setSelectedFlow(null);
  };


return (
    <div className="min-h-screen bg-gradient-to-b from-blue-900 to-blue-800">
      <div className="max-w-md mx-auto px-4 py-6 pb-28">
        {/* Area Pencarian dengan Ikon */}
        <div className="relative mb-6">
          <input
            type="text"
            placeholder="Cari alur berdasarkan judul atau deskripsi..."
            value={searchKey}
            onChange={(e) => setSearchKey(e.target.value)}
            className="w-full pl-12 pr-4 py-3.5 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-white/30 transition duration-200"
          />
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
        </div>

        {/* Pesan Informatif dengan Gaya Alert */}
        <div className="bg-blue-500/20 backdrop-blur-sm border-l-4 border-blue-400 text-blue-100 p-4 rounded-xl mb-6">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-blue-300 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-sm">Informasi Alur:</p>
              <p className="text-sm mt-1 text-blue-200">
                Ini adalah daftar alur permintaan yang tersedia untuk akun Anda.
                Beberapa flow mungkin disembunyikan
              </p>
            </div>
          </div>
        </div>

        {/* Filter dan Kolom */}
        <div className="flex items-center justify-between gap-3 mb-6">
          <button
            onClick={() => setFilter((prev) => ({ ...prev, forMe: true }))}
            className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all flex items-center gap-2 ${
              filter.forMe
                ? "bg-white text-blue-900 shadow-lg"
                : "bg-white/10 text-white/80 backdrop-blur-sm border border-white/20 hover:bg-white/20"
            }`}
          >
            <Users className="w-4 h-4" />
            Untuk saya
          </button>

          <div className="inline-flex bg-white/10 backdrop-blur-md rounded-xl border border-white/20 p-1 shadow-lg">
            {[1, 2, 3].map((col) => (
              <button
                key={col}
                onClick={() => setColumns(col)}
                className={`relative px-4 py-2 text-sm font-medium transition-all duration-300 rounded-lg ${
                  columns === col
                    ? "text-white bg-gradient-to-r from-blue-500 to-indigo-600 shadow-md"
                    : "text-white/60 hover:text-white hover:bg-white/10"
                }`}
              >
                {col} Kolom
                {columns === col && (
                  <>
                    <span className="absolute inset-x-1 -bottom-px h-px bg-gradient-to-r from-transparent via-blue-400 to-transparent" />
                    <span className="absolute -inset-1 rounded-lg bg-blue-400/10 pointer-events-none" />
                  </>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Grid Flow */}
        <div
          className={`grid pb-10 gap-3 ${
            columns === 1
              ? "grid-cols-1"
              : columns === 2
              ? "grid-cols-2"
              : "grid-cols-3"
          }`}
        >
          {flowList?.data?.length === 0 ? (
            <div className="col-span-full bg-white/10 backdrop-blur-sm rounded-xl p-10 border border-white/20 text-center">
              <FileText className="w-12 h-12 text-white/40 mx-auto mb-3" />
              <p className="text-lg font-semibold text-white">Tidak ada alur yang ditemukan.</p>
              <p className="text-white/60 mt-2">Coba kata kunci pencarian lain.</p>
            </div>
          ) : (
            flowList?.data?.map((flow) => (
              <div
                key={flow._id}
                className="relative bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl shadow-md hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 overflow-hidden group cursor-pointer"
              >
                {/* Hover Overlay */}
                <div className="absolute inset-0 bg-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl z-0"></div>
                
                <div className="relative z-10 p-4 space-y-4">
                  {/* Header */}
                  <div className="flex flex-col justify-between items-start gap-4">
                    <div className="flex-1 w-full">
                      <div className="flex max-md:flex-col items-start gap-x-5">
                        <h2 className="text-lg font-bold text-white leading-snug">
                          {flow.title}
                        </h2>
                        {flow.noApprovalNeeded && (
                          <div className="mt-1 md:mt-0">
                            <span className="px-2 py-1 bg-amber-500/20 text-amber-200 text-xs font-medium rounded-lg inline-block">
                              Auto Approval
                            </span>
                          </div>
                        )}
                      </div>
                      <p className="text-sm text-white/60 mt-1 italic">{flow.desc}</p>
                      
                      {/* Vendor */}
                      <div className="flex flex-wrap mt-2 gap-1.5">
                        {flow?.isAllowanceModeRequest ? (
                          flow.allowedVendorToRequest?.map((f) => (
                            <span
                              key={f._id}
                              className="bg-blue-500/20 text-blue-200 px-2 py-0.5 rounded-lg text-xs"
                            >
                              {f.name}
                            </span>
                          ))
                        ) : (
                          <span className="bg-blue-500/20 text-blue-200 px-2 py-0.5 rounded-lg text-xs">
                            All
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-start gap-2 w-full">
                      <div className="flex items-center text-sm text-white/60 font-medium">
                        <Layers className="w-4 h-4 text-blue-300 mr-1" />
                        {flow.status?.length || 0} Langkah
                      </div>
                      <span
                        className={`px-3 py-1 text-xs font-bold rounded-lg shadow-sm ${
                          flow.isAllowanceModeRequest
                            ? "bg-purple-500/20 text-purple-200"
                            : "bg-green-500/20 text-green-200"
                        }`}
                      >
                        {flow.isAllowanceModeRequest
                          ? "Allowance Mode"
                          : "Standard Mode"}
                      </span>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="flex flex-col justify-between items-start pt-4 border-t border-white/10 gap-4">
                    <div className="text-xs text-white/40 italic flex items-start gap-1">
                      <Users className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                      <span>
                        Diatur oleh:{" "}
                        {flow?.designedBy?.length === 0
                          ? "SISTEM"
                          : flow?.designedBy?.map((user, idx) => (
                              <span key={user._id} className="font-semibold text-white/60">
                                {user?.displayName || user?.username}
                                {idx < flow.designedBy.length - 1 ? ", " : ""}
                              </span>
                            ))}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 w-full">
                      <button
                        onClick={() => {
                          setSelectedFlow(flow);
                          document.getElementById("statusmodal")?.showModal();
                        }}
                        className="px-3 py-2.5 bg-indigo-500/20 text-indigo-200 rounded-xl text-sm font-medium hover:bg-indigo-500/30 transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Eye className="w-4 h-4" />
                        Lihat Alur
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedFlow(flow);
                          document.getElementById("modalactionrequestlist")?.showModal();
                        }}
                        className="px-3 py-2.5 bg-amber-500/20 text-amber-200 rounded-xl text-sm font-medium hover:bg-amber-500/30 transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Zap className="w-4 h-4" />
                        Aksi
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Modals */}
        <FlowStatusModal
          key="statusmodal"
          selectedFlow={selectedFlow}
          onClose={closeStatusModal}
        />
        
        <ModalOption
          key="modalactionrequestlist"
          selectedFlow={selectedFlow}
        />
      </div>
    </div>
  );
}
