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
      const { pathname } = useLocation();
      if (pathname.includes("/request/create")) {
        navigate("/kunjungan");
      }
      fetchUnfinishedList();
    },
    onError: () => {
      toast.error("Flow instance gagal dihapus");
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
        } mx-auto  z-[9999]`}
      >
        <div
          className={`bg-white rounded-xl shadow-2xl border transition-all duration-300 ${
            isOpen ? "w-96  h-[500px]" : "w-16 h-16"
          }`}
        >
          {isOpen ? (
            <div className="h-full flex flex-col">
              {/* Header dengan tabs mobile-friendly */}
              <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-t-xl">
                <div className="p-3">
                  {/* Top Row - Title & Actions */}
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-sm font-semibold truncate">
                      Sales Dashboard
                    </h3>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          fetchUnfinishedList();
                          refetchMyAgendaToday();
                          refetchIndividuTarget();
                          refecthMyCustomer();
                        }}
                        disabled={isLoading}
                        className="p-1.5 rounded-lg hover:bg-white hover:bg-opacity-10 disabled:opacity-50 transition-colors"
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
                        className="p-1.5 rounded-lg hover:bg-white hover:bg-opacity-10 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Bottom Row - Tabs */}
                  <div className="flex justify-between gap-1">
                    <button
                      onClick={() => setActiveTab("kunjungan")}
                      className={`flex-1 flex flex-col items-center py-2 px-1 rounded-lg text-xs font-medium transition-colors min-w-0 ${
                        activeTab === "kunjungan"
                          ? "bg-white bg-opacity-20"
                          : "hover:bg-white hover:bg-opacity-10"
                      }`}
                    >
                      <Rocket className="w-3.5 h-3.5 mb-1" />
                      <span className="truncate w-full text-center">
                        Kunjungan
                      </span>
                    </button>

                    <button
                      onClick={() => setActiveTab("agenda")}
                      className={`flex-1 flex flex-col items-center py-2 px-1 rounded-lg text-xs font-medium transition-colors min-w-0 ${
                        activeTab === "agenda"
                          ? "bg-white bg-opacity-20"
                          : "hover:bg-white hover:bg-opacity-10"
                      }`}
                    >
                      <Calendar className="w-3.5 h-3.5 mb-1" />
                      <span className="truncate w-full text-center">
                        Agenda
                      </span>
                    </button>

                    <button
                      onClick={() => setActiveTab("my-customer")}
                      className={`flex-1 flex flex-col items-center py-2 px-1 rounded-lg text-xs font-medium transition-colors min-w-0 ${
                        activeTab === "my-customer"
                          ? "bg-white bg-opacity-20"
                          : "hover:bg-white hover:bg-opacity-10"
                      }`}
                    >
                      <BuildingIcon className="w-3.5 h-3.5 mb-1" />
                      <span className="truncate w-full text-center">
                        My Customer
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Content Area */}
              <div className="flex-1 overflow-hidden">
                {/* Kunjungan Tab */}
                {activeTab === "kunjungan" && (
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
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                        </div>
                      ) : unfinished && unfinished.length > 0 ? (
                        <div className="space-y-3">
                          {unfinished.map((item, index) => (
                            <div className="flex items-center gap-3 bg-gradient-to-r from-orange-50 to-yellow-50  rounded-lg border-l-4 border-orange-400 ">
                              <div
                                key={index}
                                className="p-4 hover:shadow-md transition-all duration-200 cursor-pointer group"
                                onClick={() => handleItemClick(item)}
                              >
                                <div className="flex justify-between items-start">
                                  <div className="flex-1">
                                    <h4 className="font-medium text-gray-800 group-hover:text-orange-600 transition-colors">
                                      {item.instanceTitle || "Tanpa Judul"}
                                    </h4>
                                    <div className="mt-2 space-y-1">
                                      <div className="flex items-center space-x-2">
                                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                          {item.overallStatus}
                                        </span>
                                      </div>
                                      {item.requestData && (
                                        <p className="text-sm text-gray-600">
                                          <span className="font-medium">
                                            Customer:
                                          </span>{" "}
                                          {item.requestData.customerName ||
                                            "N/A"}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                  <div className="ml-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <div className="w-2 h-2 bg-orange-400 rounded-full"></div>
                                  </div>
                                </div>
                              </div>
                              <button
                                onClick={() => {
                                  const confirm = window.confirm(
                                    "Apakah Anda yakin ingin menghapus kunjungan ini?"
                                  );
                                  if (confirm) handleDeleteKunjungan(item._id);
                                }}
                                type="button"
                                className="hover:shadow-md"
                              >
                                <Delete color="red" />
                              </button>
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
                )}

                {/* Agenda Tab */}
                {activeTab === "agenda" && (
                  <div className="h-full flex flex-col">
                    {/* Agenda Header */}
                    <div className="p-4 border-b bg-gray-50">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-gray-800">
                          Agenda Bersama (hari ini)
                        </h3>
                        {!userInfo?.description.split("_")[1] && (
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
                        )}
                      </div>
                      {myAgendaToday &&
                        myAgendaToday.data &&
                        myAgendaToday.data.length > 0 && (
                          <p className="text-sm text-gray-600 mt-1">
                            {myAgendaToday.data.length} agenda menunggu
                          </p>
                        )}
                    </div>

                    {/* Agenda Content */}
                    <div className="flex-1 overflow-y-auto p-4">
                      {isMyAgendaTodayPending ? (
                        <div className="flex justify-center items-center h-full">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                        </div>
                      ) : myAgendaToday &&
                        myAgendaToday.data &&
                        myAgendaToday.data.length > 0 ? (
                        <div className="space-y-3">
                          {myAgendaToday.data.map((agenda, index) => (
                            <div
                              key={index}
                              className="bg-gradient-to-r from-blue-50 to-blue-50 p-4 rounded-lg border-l-4 border-blue-400 hover:shadow-md transition-all duration-200 cursor-pointer group"
                              onClick={() => handleAgendaClick(agenda)}
                            >
                              <div className="flex justify-between items-start">
                                <div className="flex-1">
                                  <h4 className="font-medium text-gray-800 group-hover:text-blue-600 transition-colors">
                                    {agenda.highlight}
                                  </h4>
                                  <div className="mt-2 space-y-1">
                                    <p className="text-sm text-gray-600 gap-x-2 flex">
                                      <span className="font-medium">
                                        product wajib:
                                      </span>{" "}
                                      {agenda.productWajib.length}
                                      <span className="font-medium">
                                        product tawaran:
                                      </span>{" "}
                                      {agenda.productTawaran.length}
                                    </p>
                                    {agenda.todo && agenda.todo.length > 0 && (
                                      <p className="text-sm text-gray-600">
                                        <span className="font-medium">
                                          Todo:
                                        </span>{" "}
                                        {agenda.todo.length} task
                                      </p>
                                    )}
                                  </div>
                                </div>
                                <div className="ml-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center h-full text-gray-500">
                          <Calendar className="w-12 h-12 mb-4 text-gray-300" />
                          <p className="text-lg font-medium">
                            Belum ada agenda
                          </p>
                          <p className="text-sm mb-4">Buat agenda baru SMD</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* My Customer Tab */}
                {activeTab === "my-customer" && (
                  <div className="h-full flex flex-col">
                    {/* My Customer Content */}
                    <div className="flex-1 overflow-y-auto p-1">
                      {/* Card Style */}
                      <div className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 justify-between flex">
                        <span className="text-xs text-gray-500">
                          note: yang terpenuhi akan dihilangkan
                        </span>

                        <button
                          onClick={() => {
                            navigate("/book-visit");
                            setIsOpen(false);
                          }}
                          className="text-xs fobont-medium text-blue-700 hover:text-blue-900 transition-colors border-2"
                        >
                          Lihat semua
                        </button>
                      </div>

                      {myCustomer?.data?.filter(
                        (c) => c.visitCount <= c.targetNumber
                      ).length > 0 ? (
                        myCustomer.data
                          .filter((c) => c.visitCount < c.targetNumber)
                          ?.map((customer) => (
                            <MyCustomerCard
                              key={customer._id}
                              customer={customer}
                              onClick={() => setIsOpen(false)}
                            />
                          ))
                      ) : (
                        <div className="flex flex-col items-center justify-center h-full text-gray-500">
                          <BuildingIcon className="w-16 h-16 mb-4 text-gray-300" />
                          <p className="text-lg font-medium text-center mb-2">
                            My Customer
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-4 border-t bg-gray-50 rounded-b-xl">
                <div className="flex w-full items-center justify-between gap-x-3 relative mb-2">
                  <span className="text-sm text-gray-700">
                    Target Individu Saya
                  </span>
                  {individuTarget?.data ? (
                    <span className="text-xs text-gray-500">
                      {individuTarget?.data.mode === "byVisitQuantity"
                        ? `Visit ${individuTarget.data.targetNumber}`
                        : `Produk ${individuTarget.data.targetNumber}`}
                    </span>
                  ) : (
                    <span className="text-xs text-gray-400">Belum diatur</span>
                  )}
                </div>

                {/* Progress bar */}
                <div className="w-full h-3 bg-gray-200 rounded-md overflow-hidden">
                  <div
                    className="h-3 bg-green-500 transition-all duration-500"
                    style={{
                      width: `${Math.min(
                        individuTarget?.data?.progress || 0,
                        100
                      )}%`,
                    }}
                  ></div>
                </div>

                <div className="flex justify-between items-center mt-1">
                  <div className="text-xs text-gray-500">
                    {individuTarget?.data
                      ? `${individuTarget.data.progress.toFixed(1)}% tercapai`
                      : "Belum ada target"}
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
              className="w-full h-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl flex items-center justify-center transition-all duration-200 hover:scale-105 shadow-lg relative group"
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
