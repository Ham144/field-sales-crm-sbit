import React, { useState, useEffect } from "react";
import { useUnfinishedList, useUserInfo } from "../store";
import flowInstanceApi from "../api/flowInstanceApi";
import toast from "react-hot-toast";
import { Rocket, X, RefreshCw, Calendar } from "lucide-react";
import { useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";

const FloatingChat = () => {
  const { unfinished, setUnfinished, isOpen, setIsOpen } = useUnfinishedList();
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("kunjungan"); // "kunjungan" atau "agenda"
  const { userInfo } = useUserInfo();
  const navigate = useNavigate();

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

  const handleItemClick = (item) => {
    navigate(
      `/request/create/${item.flowTemplate}?continue=true&instance=${item._id}`
    );
    setIsOpen(false);
  };

  const { data: myAgendaToday, isPending: isMyAgendaTodayPending } = useQuery({
    queryKey: ["my-agenda-today"],
    queryFn: async () => {
      const res = await axiosInstance.get(`/api/agenda/my-agenda-today`);
      return res.data;
    },
    enabled: !!userInfo,
  });

  useEffect(() => {
    fetchUnfinishedList();
  }, []);

  if (!userInfo) return null;
  if (!myAgendaToday) {
    <div className="flex justify-center items-center">
      <span className="loading loading-ring loading-lg"></span>
    </div>;
  }

  return (
    <div className="fixed bottom-20 right-4 z-[9999]">
      <div
        className={`bg-white rounded-xl shadow-2xl border transition-all duration-300 ${
          isOpen ? "w-96 h-[500px]" : "w-16 h-16"
        }`}
      >
        {isOpen ? (
          <div className="h-full flex flex-col">
            {/* Header dengan tabs */}
            <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-t-xl">
              <div className="flex justify-between items-center p-4">
                <div className="flex space-x-4">
                  <button
                    onClick={() => setActiveTab("kunjungan")}
                    className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                      activeTab === "kunjungan"
                        ? "bg-white bg-opacity-20"
                        : "hover:bg-white hover:bg-opacity-10"
                    }`}
                  >
                    <Rocket className="w-4 h-4 inline mr-1" />
                    Kunjungan
                  </button>
                  <button
                    onClick={() => setActiveTab("agenda")}
                    className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                      activeTab === "agenda"
                        ? "bg-white bg-opacity-20"
                        : "hover:bg-white hover:bg-opacity-10"
                    }`}
                  >
                    <Calendar className="w-4 h-4 inline mr-1" />
                    Agenda
                  </button>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={fetchUnfinishedList}
                    disabled={isLoading}
                    className="p-2 rounded-lg hover:bg-white hover:bg-opacity-10 disabled:opacity-50 transition-colors"
                    title="Refresh"
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`}
                    />
                  </button>
                  <button
                    onClick={toggleChat}
                    className="p-2 rounded-lg hover:bg-white hover:bg-opacity-10 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-hidden">
              {activeTab === "kunjungan" ? (
                <div className="h-full flex flex-col">
                  {/* Kunjungan Header */}
                  <div className="p-4 border-b bg-gray-50">
                    <h3 className="font-semibold text-gray-800">
                      Kunjungan Belum Selesai
                    </h3>
                    {unfinished && unfinished.length > 0 && (
                      <p className="text-sm text-gray-600 mt-1">
                        {unfinished.length} kunjungan menunggu
                      </p>
                    )}
                  </div>

                  {/* Kunjungan Content */}
                  <div className="flex-1 overflow-y-auto p-4">
                    {isLoading ? (
                      <div className="flex justify-center items-center h-full">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
                      </div>
                    ) : unfinished && unfinished.length > 0 ? (
                      <div className="space-y-3">
                        {unfinished.map((item, index) => (
                          <div
                            key={index}
                            className="bg-gradient-to-r from-orange-50 to-yellow-50 p-4 rounded-lg border-l-4 border-orange-400 hover:shadow-md transition-all duration-200 cursor-pointer group"
                            onClick={() => handleItemClick(item)}
                          >
                            <div className="flex justify-between items-start">
                              <div className="flex-1">
                                <h4 className="font-medium text-gray-800 group-hover:text-orange-600 transition-colors">
                                  {item.instanceTitle || "Tanpa Judul"}
                                </h4>
                                <div className="mt-2 space-y-1">
                                  <div className="flex items-center space-x-2">
                                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                                      {item.overallStatus}
                                    </span>
                                  </div>
                                  {item.requestData && (
                                    <p className="text-sm text-gray-600">
                                      <span className="font-medium">
                                        Customer:
                                      </span>{" "}
                                      {item.requestData.customerName || "N/A"}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="ml-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                <div className="w-2 h-2 bg-orange-400 rounded-full"></div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full text-gray-500">
                        <Rocket className="w-12 h-12 mb-4 text-gray-300" />
                        <p className="text-lg font-medium">Semua selesai!</p>
                        <p className="text-sm">
                          Tidak ada kunjungan yang menunggu
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col">
                  {/* Agenda Header */}
                  <div className="p-4 border-b bg-gray-50">
                    <h3 className="font-semibold text-gray-800">
                      Agenda Hari Ini
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">
                      Rencana kunjungan dan aktivitas
                    </p>
                  </div>

                  {/* Agenda Content */}
                  <div className="flex-1 overflow-y-auto p-4">
                    <div className="flex flex-col items-center justify-center h-full text-gray-500">
                      <Calendar className="w-12 h-12 mb-4 text-gray-300" />
                      <p className="text-lg font-medium">Belum ada agenda</p>
                      <p className="text-sm mb-4">Buat agenda baru SMD</p>
                      <button
                        type="button"
                        onClick={() => {
                          navigate("/agenda/create");
                          setIsOpen(false);
                        }}
                        className="btn btn-primary btn-sm"
                      >
                        Buat Agenda
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t bg-gray-50 rounded-b-xl">
              <div className="flex justify-between items-center">
                <div className="text-xs text-gray-500">
                  {activeTab === "kunjungan"
                    ? `${unfinished?.length || 0} kunjungan`
                    : "Agenda hari ini"}
                </div>
                <button
                  onClick={toggleChat}
                  className="text-sm text-gray-600 hover:text-gray-800 transition-colors"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        ) : (
          <button
            onClick={toggleChat}
            className="w-full h-full bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white rounded-xl flex items-center justify-center transition-all duration-200 hover:scale-105 shadow-lg relative group"
          >
            <Rocket className="w-6 h-6" />

            {/* Notification Badge */}
            {unfinished && unfinished.length > 0 && (
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-6 w-6 flex items-center justify-center font-bold animate-pulse">
                {unfinished.length}
              </span>
            )}

            {/* Tooltip */}
            <div className="absolute right-full mr-3 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
              <div className="bg-gray-800 text-white text-xs rounded-lg px-2 py-1 whitespace-nowrap">
                Kunjungan & Agenda
              </div>
            </div>
          </button>
        )}
      </div>
    </div>
  );
};

export default FloatingChat;
