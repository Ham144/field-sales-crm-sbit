import React, { useState, useEffect, useRef } from "react";
import { useUnfinishedList, useUserInfo } from "../store";
import flowInstanceApi from "../api/flowInstanceApi";
import { toast } from "sonner";
import {
  Rocket,
  X,
  RefreshCw,
  Calendar,
  BuildingIcon,
  Delete,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import individuTargetApi from "@/api/individuTargetApi";
import axiosInstance from "@/api/axiosInstance";
import AgendaDetailModal from "./AgendaDetailModal";
import myCustomerApi from "@/api/myCustomerApi";
import MyCustomerCard from "./MyCustomerCard";

const FloatingChat = () => {
  const { unfinished, setUnfinished, isOpen, setIsOpen } = useUnfinishedList();
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("kunjungan"); // "kunjungan"|"agenda"|"my-customer"
  const [selectedAgenda, setSelectedAgenda] = useState(null);
  const [showAgendaDetail, setShowAgendaDetail] = useState(false);
  const { userInfo } = useUserInfo();
  const navigate = useNavigate();
  const floatingRef = useRef(null);

  // tab kunjungan
  const fetchUnfinishedList = async () => {
    if (!userInfo) return;
    try {
      setIsLoading(true);
      const data = await flowInstanceApi.getUnfinishedList();
      setUnfinished(data?.data);
    } catch (error) {
      toast.error("Gagal mengambil data unfinished list");
    } finally {
      setIsLoading(false);
    }
  };

  const toggleChat = () => {
    setIsOpen(!isOpen);
    if (!isOpen) {
      fetchUnfinishedList();
    }
  };

  const { mutateAsync: handleDeleteKunjungan } = useMutation({
    mutationKey: ["flowInstance", "delete"],
    mutationFn: async (id) => await flowInstanceApi.delete(id),
    onSuccess: () => {
      toast.success("Flow instance berhasil dihapus");
      navigate("/kunjungan");
      window.location.reload();
    },
  });

  const handleItemClick = (item) => {
    navigate(
      `/request/create/${item.flowTemplate}?continue=true&instance=${item._id}`
    );
    setIsOpen(false);
  };

  const handleAgendaClick = (agenda) => {
    setSelectedAgenda(agenda);
    setShowAgendaDetail(true);
  };

  //tab agenda
  const {
    data: myAgendaToday,
    isPending: isMyAgendaTodayPending,
    refetch: refetchMyAgendaToday,
  } = useQuery({
    queryKey: ["my-agenda-today"],
    queryFn: async () => {
      const res = await axiosInstance.get(`/api/agenda/my-agenda-today`);
      return res.data;
    },
    enabled: !!userInfo,
  });

  //section bawah individu target
  const { data: individuTarget, refetchIndividuTarget } = useQuery({
    queryKey: ["individu-target"],
    queryFn: individuTargetApi.get,
    enabled: !!userInfo,
  });
  const { data: myCustomer, refetch: refecthMyCustomer } = useQuery({
    queryKey: ["my-agenda", activeTab],
    queryFn: myCustomerApi.getMyCustomer,
    enabled: activeTab == "my-customer",
  });

  useEffect(() => {
    fetchUnfinishedList();
  }, []);

  // Hook untuk menangani klik di luar area
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (floatingRef.current && !floatingRef.current.contains(event.target)) {
        setTimeout(() => {
          setIsOpen(false);
        }, 300);
      }
    };

    // Tambahkan event listener saat komponen mount
    document.addEventListener("mousedown", handleClickOutside);

    // Bersihkan (cleanup) event listener saat komponen unmount atau dependencies berubah
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [floatingRef]);

  if (!userInfo) return null;

  return (
    <>
      <div
        ref={floatingRef}
        className={`fixed max-md:bottom-24 bottom-5 ${
          isOpen ? "right-0" : "right-8"
        } mx-auto z-[9999]`}
      >
        <div
          className={`bg-white rounded-2xl shadow-2xl border border-blue-100 transition-all duration-300 ${
            isOpen ? "w-96 h-[500px]" : "w-16 h-16"
          }`}
        >
          {isOpen ? (
            <div className="h-full flex flex-col">
              {/* Header dengan gradient biru yang cantik */}
              <div className="bg-gradient-to-br from-blue-600 via-blue-500 to-blue-700 text-white rounded-t-2xl">
                <div className="p-4">
                  {/* Top Row - Title & Actions */}
                  <div className="flex justify-between items-center mb-4">
                    <div className="flex items-center gap-2">
                      <div className="bg-white/20 p-1.5 rounded-lg">
                        <Rocket className="w-4 h-4" />
                      </div>
                      <h3 className="text-sm font-semibold truncate">
                        Sales Dashboard
                      </h3>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          fetchUnfinishedList();
                          refetchMyAgendaToday();
                          refetchIndividuTarget();
                          refecthMyCustomer();
                        }}
                        disabled={isLoading}
                        className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-50 transition-colors"
                        title="Refresh"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${
                            isLoading ? "animate-spin" : ""
                          }`}
                        />
                      </button>
                      <button
                        onClick={toggleChat}
                        className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Tabs dengan efek glassmorphism */}
                  <div className="flex gap-1 bg-white/10 backdrop-blur-sm rounded-lg p-1">
                    <button
                      onClick={() => setActiveTab("kunjungan")}
                      className={`flex-1 flex items-center justify-center py-2 rounded-md text-xs font-medium transition-all duration-200 ${
                        activeTab === "kunjungan"
                          ? "bg-white text-blue-700 shadow-sm"
                          : "text-white/90 hover:bg-white/20"
                      }`}
                    >
                      <Rocket className="w-3.5 h-3.5 mr-1.5" />
                      Kunjungan
                    </button>

                    <button
                      onClick={() => setActiveTab("agenda")}
                      className={`flex-1 flex items-center justify-center py-2 rounded-md text-xs font-medium transition-all duration-200 ${
                        activeTab === "agenda"
                          ? "bg-white text-blue-700 shadow-sm"
                          : "text-white/90 hover:bg-white/20"
                      }`}
                    >
                      <Calendar className="w-3.5 h-3.5 mr-1.5" />
                      Agenda
                    </button>

                    <button
                      onClick={() => setActiveTab("my-customer")}
                      className={`flex-1 flex items-center justify-center py-2 rounded-md text-xs font-medium transition-all duration-200 ${
                        activeTab === "my-customer"
                          ? "bg-white text-blue-700 shadow-sm"
                          : "text-white/90 hover:bg-white/20"
                      }`}
                    >
                      <BuildingIcon className="w-3.5 h-3.5 mr-1.5" />
                      Customer
                    </button>
                  </div>
                </div>
              </div>

              {/* Content Area */}
              <div className="flex-1 overflow-hidden bg-gradient-to-b from-blue-50/30 to-white">
                {/* Kunjungan Tab */}
                {activeTab === "kunjungan" && (
                  <div className="h-full flex flex-col">
                    {/* Kunjungan Header */}
                    <div className="p-4 border-b border-blue-100 bg-white/80 backdrop-blur-sm">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-blue-800">
                          Kunjungan Belum Selesai
                        </h3>
                        {unfinished && unfinished.length > 0 && (
                          <span className="text-xs font-medium bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                            {unfinished.length} menunggu
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Kunjungan Content */}
                    <div className="flex-1 overflow-y-auto p-4">
                      {isLoading ? (
                        <div className="flex flex-col items-center justify-center h-full">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mb-3"></div>
                          <p className="text-sm text-blue-600">
                            Memuat data...
                          </p>
                        </div>
                      ) : unfinished && unfinished.length > 0 ? (
                        <div className="space-y-3">
                          {unfinished.map((item, index) => (
                            <div
                              key={index}
                              className="group bg-white border border-blue-100 rounded-xl p-4 hover:shadow-lg hover:border-blue-200 transition-all duration-200 cursor-pointer"
                              onClick={() => handleItemClick(item)}
                            >
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-2">
                                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                    <span className="text-xs font-medium text-blue-700 bg-blue-50 px-2 py-1 rounded">
                                      {item.overallStatus}
                                    </span>
                                  </div>
                                  <h4 className="font-semibold text-gray-800 group-hover:text-blue-600 transition-colors">
                                    {item.instanceTitle || "Tanpa Judul"}
                                  </h4>
                                  {item.requestData?.customerName && (
                                    <p className="text-sm text-gray-600 mt-2">
                                      👤 {item.requestData.customerName}
                                    </p>
                                  )}
                                </div>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const confirm = window.confirm(
                                      "Apakah Anda yakin ingin menghapus kunjungan ini?"
                                    );
                                    if (confirm)
                                      handleDeleteKunjungan(item?._id);
                                  }}
                                  className="ml-2 p-1.5 hover:bg-red-50 rounded-lg transition-colors"
                                >
                                  <Delete className="w-4 h-4 text-red-400 hover:text-red-600" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center h-full text-gray-400">
                          <div className="bg-blue-100 p-4 rounded-full mb-3">
                            <Rocket className="w-8 h-8 text-blue-400" />
                          </div>
                          <p className="font-medium text-blue-600">
                            Semua selesai!
                          </p>
                          <p className="text-sm text-gray-500">
                            Tidak ada kunjungan menunggu
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Agenda Tab */}
                {activeTab === "agenda" && (
                  <div className="h-full flex flex-col">
                    {/* Agenda Header */}
                    <div className="p-4 border-b border-blue-100 bg-white/80 backdrop-blur-sm">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-blue-800">
                          Agenda Bersama (hari ini)
                        </h3>
                        {!userInfo?.description.split("_")[1] && (
                          <button
                            type="button"
                            onClick={() => {
                              navigate("/agenda/create");
                              setIsOpen(false);
                            }}
                            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-colors"
                          >
                            + Buat Agenda
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Agenda Content */}
                    <div className="flex-1 overflow-y-auto p-4">
                      {isMyAgendaTodayPending ? (
                        <div className="flex flex-col items-center justify-center h-full">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mb-3"></div>
                          <p className="text-sm text-blue-600">
                            Memuat agenda...
                          </p>
                        </div>
                      ) : myAgendaToday?.data?.length > 0 ? (
                        <div className="space-y-3">
                          {myAgendaToday.data.map((agenda, index) => (
                            <div
                              key={index}
                              className="group bg-white border border-blue-100 rounded-xl p-4 hover:shadow-lg hover:border-blue-200 transition-all duration-200 cursor-pointer"
                              onClick={() => handleAgendaClick(agenda)}
                            >
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <h4 className="font-semibold text-gray-800 group-hover:text-blue-600 transition-colors">
                                    {agenda.highlight}
                                  </h4>
                                  <div className="mt-3 space-y-2">
                                    <div className="flex items-center gap-3 text-sm">
                                      <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 px-2 py-1 rounded">
                                        📋 {agenda.productWajib.length} wajib
                                      </span>
                                      <span className="inline-flex items-center gap-1 bg-green-50 text-green-700 px-2 py-1 rounded">
                                        💡 {agenda.productTawaran.length}{" "}
                                        tawaran
                                      </span>
                                    </div>
                                    {agenda.todo?.length > 0 && (
                                      <div className="flex items-center gap-1 text-sm text-gray-600">
                                        <CheckCircle className="w-4 h-4" />
                                        {agenda.todo.length} task
                                      </div>
                                    )}
                                  </div>
                                </div>
                                <div className="w-2 h-2 bg-blue-400 rounded-full mt-1 group-hover:scale-150 transition-transform"></div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center h-full text-gray-400">
                          <div className="bg-blue-100 p-4 rounded-full mb-3">
                            <Calendar className="w-8 h-8 text-blue-400" />
                          </div>
                          <p className="font-medium text-blue-600">
                            Belum ada agenda
                          </p>
                          <p className="text-sm text-gray-500 mb-4">
                            Buat agenda baru SMD
                          </p>
                          {!userInfo?.description.split("_")[1] && (
                            <button
                              onClick={() => {
                                navigate("/agenda/create");
                                setIsOpen(false);
                              }}
                              className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                            >
                              + Buat Agenda Baru
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* My Customer Tab */}
                {activeTab === "my-customer" && (
                  <div className="h-full flex flex-col">
                    <div className="flex-1 overflow-y-auto">
                      {/* Info Card */}
                      <div className="m-4 p-3 bg-blue-50 border border-blue-200 rounded-xl">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-blue-700">
                            💡 Yang terpenuhi akan dihilangkan
                          </span>
                          <button
                            onClick={() => {
                              navigate("/book-visit");
                              setIsOpen(false);
                            }}
                            className="text-xs font-medium text-blue-600 hover:text-blue-800 hover:underline"
                          >
                            Lihat semua →
                          </button>
                        </div>
                      </div>

                      {myCustomer?.data?.filter(
                        (c) => c.visitCount < c.targetNumber
                      ).length > 0 ? (
                        <div className="px-4 pb-4 space-y-3">
                          {myCustomer.data
                            .filter((c) => c.visitCount < c.targetNumber)
                            .map((customer) => (
                              <div
                                key={customer._id}
                                className="bg-white border border-blue-100 rounded-xl p-3 hover:shadow-md transition-shadow"
                              >
                                <MyCustomerCard
                                  customer={customer}
                                  onClick={() => setIsOpen(false)}
                                />
                              </div>
                            ))}
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center h-full text-gray-400 p-4">
                          <div className="bg-blue-100 p-4 rounded-full mb-3">
                            <BuildingIcon className="w-8 h-8 text-blue-400" />
                          </div>
                          <p className="font-medium text-blue-600">
                            Semua customer tercapai!
                          </p>
                          <p className="text-sm text-gray-500 text-center">
                            Semua target kunjungan telah terpenuhi
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer dengan progress bar */}
              <div className="p-4 border-t border-blue-100 bg-white/80 backdrop-blur-sm">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-blue-800">
                      Target Individu
                    </span>
                    {individuTarget?.data ? (
                      <span className="text-xs font-medium bg-blue-100 text-blue-700 px-2 py-1 rounded">
                        {individuTarget.data.mode === "byVisitQuantity"
                          ? `📅 ${individuTarget.data.targetNumber} kunjungan`
                          : `📦 ${individuTarget.data.targetNumber} produk`}
                      </span>
                    ) : (
                      <span className="text-xs text-gray-400">
                        Belum diatur
                      </span>
                    )}
                  </div>

                  {/* Progress bar */}
                  <div className="w-full h-2 bg-blue-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 to-blue-600 transition-all duration-700 rounded-full"
                      style={{
                        width: `${Math.min(
                          individuTarget?.data?.progress || 0,
                          100
                        )}%`,
                      }}
                    ></div>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-xs text-blue-600">
                      {individuTarget?.data
                        ? `${individuTarget.data.progress.toFixed(1)}% tercapai`
                        : "Belum ada progress"}
                    </span>
                    <button
                      onClick={toggleChat}
                      className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                    >
                      Tutup panel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <button
              onClick={toggleChat}
              className="w-full h-full bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700 hover:from-blue-600 hover:via-blue-700 hover:to-blue-800 text-white rounded-2xl flex items-center justify-center transition-all duration-300 hover:scale-110 shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-600/40 group"
            >
              <div className="relative">
                <Rocket className="w-6 h-6 group-hover:rotate-12 transition-transform" />

                {/* Notification Badge */}
                {unfinished && unfinished.length > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold animate-pulse shadow">
                    {unfinished.length}
                  </span>
                )}
              </div>

              {/* Tooltip */}
              <div className="absolute right-full mr-3 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white text-xs font-medium rounded-lg px-3 py-2 whitespace-nowrap shadow-lg">
                  🚀 Kunjungan & Agenda
                </div>
              </div>
            </button>
          )}
        </div>
      </div>

      {/* Agenda Detail Modal */}
      {showAgendaDetail && selectedAgenda && (
        <AgendaDetailModal
          selectedAgenda={selectedAgenda}
          setSelectedAgenda={setSelectedAgenda}
          setShowAgendaDetail={setShowAgendaDetail}
        />
      )}
    </>
  );
};

export default FloatingChat;
