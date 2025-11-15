import React, { useState } from "react";
import {
  History,
  Crown,
  MapPin,
  Rocket,
  ArrowRight,
  Warehouse,
  Route,
  ShoppingBag,
  Package2,
  CheckCircle2,
  Check,
  Search,
  Target,
  Calendar,
  Map,
  List,
  Clock,
  User,
} from "lucide-react";
import { APP_DESC } from "@/api/constant";
import { useNavigate } from "react-router-dom";
import { useUserInfo } from "@/store";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import flowInstanceApi from "@/api/flowInstanceApi";
import OrgApi from "@/api/orgApi";
import { switchOrg } from "@/api/authApi";
import { toast } from "sonner";
import axiosInstance from "@/api/axiosInstance";
import ModalConfirmation from "@/components/ModalConfirmation";
import ApplicationSettingsApi from "@/api/applicationSettingApi";
import { CustomerVisitBookApi } from "@/api/CustomerVisitBook.api";

const Home = () => {
  const navigate = useNavigate();
  const { userInfo } = useUserInfo();
  const queryClient = useQueryClient();
  const [maxDistance, setMaxDistance] = useState(2); // 1km
  const [tab, setTab] = useState("today-to-visit"); //customer-around

  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [myTaskSearchKey, setMyTaskSearchKey] = useState("");

  const { data: orgList } = useQuery({
    queryKey: ["orgList"],
    queryFn: () => OrgApi.getAllOrg("*"),
    enabled: !!userInfo._id,
  });

  const { data: applicationSettingsData } = useQuery({
    queryKey: ["applicationSetting", "full"],
    queryFn: ApplicationSettingsApi.get,
  });

  const {
    data: todayToVisit,
    isPending: loadingTodayToVisit,
    error: todayToVisitError,
  } = useQuery({
    queryKey: ["today-to-visit"],
    queryFn: async () => CustomerVisitBookApi.getTodayToVisit(),
  });

  const todayToVisitList = Array.isArray(todayToVisit) ? todayToVisit : [];

  //multi select flowInstance to bulk complete
  const [selectedFlowInstances, setSelectedFlowInstances] = useState([]);

  const { mutateAsync: handleBulkApprove, isPending: isPendingBulkApprove } =
    useMutation({
      mutationKey: ["bulk_approve"],
      mutationFn: async () => {
        const res = await flowInstanceApi.bulkApprove(selectedFlowInstances);
        return res;
      },
      onSuccess: () => {
        // Clear selection after successful bulk approval
        setSelectedFlowInstances([]);
        // Refresh my tasks data
        queryClient.invalidateQueries({ queryKey: ["myTasks"] });
        toast.success("Bulk approval berhasil!");
      },
      onError: (error) => {
        toast.error(
          error?.response?.data?.message ||
            "Terjadi kesalahan saat bulk approval"
        );
      },
    });

  const { mutateAsync: handleSwitchOrg, isPending: switching } = useMutation({
    mutationKey: ["userInfo"],
    mutationFn: async (id) => switchOrg({ targetOrg: id }),
    onSuccess: async () => {
      window.location.reload();
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Terjadi kesalahan");
    },
  });

  const {
    data: customerAround,
    isFetching: isFetchingCustomerAround,
    error: customerAroundError,
  } = useQuery({
    queryKey: ["collectCustomerAround", maxDistance],
    queryFn: async () => {
      const position = await new Promise((resolve, reject) => {
        window.navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000,
        });
      });
      const res = await axiosInstance.get(
        "/api/customer/collectCustomerAround",
        {
          params: {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            maxDistance: Number(maxDistance) * 1000, // 5km radius (sesuai default backend)
          },
        }
      );
      return res.data;
    },
    enabled: !!userInfo._id,
    refetchInterval: 2 * 60000,
    retry: 2,
  });

  const quickActions = [
    {
      title: "Kunjungan Baru",
      description: "Membuat kunjungan baru",
      icon: <Rocket className="w-6 h-6" />,
      color: "bg-green-400 text-green-600",
      path: "/kunjungan",
    },
    {
      title: "Buat SO Langsung",
      description: "Buat SO Langsung tanpa kunjungan",
      icon: <ShoppingBag className="w-6 h-6" />,
      color: "bg-yellow-400 text-green-600",
      path: "/so-langsung",
    },
    {
      title: "Lihat Semua Kunjungan yang belum di review",
      description: "Lihat hasil kunjungan anda disini",
      icon: <History className="w-6 h-6" />,
      color: "bg-indigo-400 text-indigo-600",
      path: "/process?overallStatus=in-progress",
    },
    {
      title: "Atur Agenda",
      description: "Lihat dan atur agenda yang telah dibuat",
      icon: <Route className="w-6 h-6" />,
      color: "bg-yellow-400100 text-yellow-600",
      path: "/agenda/create",
      isHide: userInfo?.description.startsWith("SALES"),
    },
    {
      title: "Atur Target Individu",
      description: "Lihat dan atur Target Individu yang telah dibuat",
      icon: <Target className="w-6 h-6" />,
      color: "bg-black text-yellow-600",
      path: "/individu-target",
      isHide: userInfo?.description.startsWith("SALES"),
    },
    {
      title: "My Customer Management",
      description: "Atur My customer untuk tiap user",
      icon: <Calendar className="w-6 h-6" />,
      color: "bg-black text-yellow-600",
      path: "/my-customer-management",
      isHide: userInfo?.description.startsWith("SALES"),
    },
    {
      title: "Pergi ke Stock Check",
      description: "Lihat agenda yang telah anda buat",
      icon: <Package2 className="w-6 h-6" />,
      color: "bg-pink-400 text-pink-600",
      path: "/stockCheck",
      isHide: false,
    },
    {
      title: "SO Completed",
      description: "Lihat SO yang telah terkirim dari kunjungan & langsung",
      icon: <CheckCircle2 className="w-6 h-6" />,
      color: "bg-orange-400 text-orange-600",
      path: "/so-terkirim",
    },
    {
      title: "Overdue Page",
      description: "Lihat Customer yang memiliki Overdue",
      icon: <CheckCircle2 className="w-6 h-6" />,
      color: "bg-red-400 text-red-600",
      path: "/overdue/list",
      isHide: userInfo?.description.startsWith("SALES"),
    },
    {
      title: "Download So Page",
      description: "Download So Detail dari kunjungan & langsung",
      icon: <CheckCircle2 className="w-6 h-6" />,
      color: "bg-gray-400 text-gray-600",
      path: "/download/so/data",
      isHide: userInfo?.description.startsWith("SALES"),
    },
  ];

  const { data: myTasksQuery, isLoading } = useQuery({
    queryKey: ["myTasks", myTaskSearchKey],
    queryFn: () => flowInstanceApi.getMyTasks(myTaskSearchKey),
  });

  if (switching) {
    return (
      <div className="flex items-center justify-center h-screen">
        <span className="loading loading-ring w-28 loading-xl"></span>
      </div>
    );
  }

  return (
    <div className="relative pb-20 min-h-screen overflow-hidden px-4 py-8 sm:px-6 lg:px-8 ">
      {/* Background only */}
      <div className="max-w-7xl mx-auto max-w-screen overflow-hidden z-10 ">
        {/* Header with tech badge */}
        <div className="mb-8 md:mb-12 text-center">
          {/* Mobile: Horizontal Layout */}
          <div className="max-md:flex max-md:items-center max-md:justify-center max-md:gap-4 max-md:mb-4">
            {/* Logo - lebih kecil di mobile */}
            <div className="flex justify-center mb-4 max-md:mb-0 max-md:flex-shrink-0">
              <div className="relative group">
                {/* Hover glow effect - hide di mobile */}
                <div className="absolute inset-0 bg-gradient-to-r from-blue-400/20 to-purple-400/20 rounded-2xl blur-xl group-hover:blur-2xl transition-all duration-500 opacity-0 group-hover:opacity-100 scale-110 max-md:hidden"></div>

                {/* Logo container - lebih kecil di mobile */}
                <div className="relative p-3 rounded-2xl backdrop-blur-sm border border-blue-200/50 dark:border-blue-600/30 bg-white/5 dark:bg-black/5 group-hover:bg-white/10 dark:group-hover:black/10 transition-all duration-300 max-md:p-2 max-md:rounded-xl">
                  <img
                    src="/csi-logo.png"
                    alt="CSI Logo"
                    className="h-32 w-32 object-contain filter drop-shadow-lg max-md:h-32 max-md:w-32"
                  />
                </div>
              </div>
            </div>

            {/* App Name & Badge - compact di mobile */}
            <div className="flex flex-col items-center justify-center gap-2 mb-4 max-md:mb-0 max-md:items-start max-md:gap-1"></div>
          </div>

          {/* App Description - text lebih kecil di mobile */}
          <div className="max-w-2xl mx-auto max-md:max-w-md max-md:px-4">
            <p className="text-lg md:text-xl text-primary-content dark:text-gray-300 leading-relaxed font-light max-md:text-base max-md:leading-snug">
              {APP_DESC}
            </p>
          </div>

          {/* Divider - lebih kecil di mobile */}
          <div className="mt-6 mx-auto w-16 h-0.5 bg-gradient-to-r from-blue-400/50 to-purple-400/50 rounded-full animate-pulse max-md:mt-4 max-md:w-12"></div>
        </div>

        <div className="space-y-6">
          {/* Enhanced Tab Navigation */}
          <div className="flex space-x-1 bg-gray-100/80 backdrop-blur-sm rounded-2xl p-1.5 border border-gray-200">
            <button
              onClick={() => setTab("today-to-visit")}
              className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all duration-200 ${
                tab === "today-to-visit"
                  ? "bg-white text-gray-800 shadow-sm border border-gray-200"
                  : "text-gray-600 hover:text-gray-800 hover:bg-white/50"
              }`}
            >
              <div className="flex items-center justify-center gap-2">
                <Calendar className="h-4 w-4" />
                <span>Kunjungan Hari Ini</span>
              </div>
            </button>

            {applicationSettingsData?.data?.isCustomerAroundSectionShow && (
              <button
                onClick={() => setTab("customer-around")}
                className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all duration-200 ${
                  tab === "customer-around"
                    ? "bg-white text-gray-800 shadow-sm border border-gray-200"
                    : "text-gray-600 hover:text-gray-800 hover:bg-white/50"
                }`}
              >
                <div className="flex items-center justify-center gap-2">
                  <MapPin className="h-4 w-4" />
                  <span>Customer Sekitar</span>
                </div>
              </button>
            )}
          </div>

          {/* Today's Visits Tab */}
          {tab === "today-to-visit" && (
            <div className="mb-8 animate-fade-in">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                <div className="flex items-center gap-3">
                  <div className="bg-gradient-to-br from-blue-100 to-indigo-100 p-2.5 rounded-xl">
                    <Calendar className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-white">
                      Kunjungan Jadwal Hari Ini
                    </h2>
                    <p className="text-sm text-secondary-content mt-1">
                      Daftar customer yang sudah dijadwalkan untuk dikunjungi
                      hari ini
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-500 bg-white/80 backdrop-blur-sm px-3 py-2 rounded-lg border border-gray-200">
                  <Clock className="h-4 w-4" />
                  <span>
                    {new Date().toLocaleDateString("id-ID", {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                </div>
              </div>

              {todayToVisitError ? (
                <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
                  <div className="flex items-center justify-center gap-3 text-red-600">
                    <AlertCircle className="h-5 w-5" />
                    <div>
                      <p className="font-medium">Gagal Memuat Data</p>
                      <p className="text-sm mt-1">
                        {todayToVisitError?.message ||
                          "Terjadi kesalahan saat memuat data kunjungan"}
                      </p>
                    </div>
                  </div>
                </div>
              ) : loadingTodayToVisit ? (
                <div className="bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl p-8">
                  <div className="flex items-center justify-center gap-3">
                    <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-500 border-t-transparent"></div>
                    <span className="text-gray-600">
                      Mengambil data kunjungan...
                    </span>
                  </div>
                </div>
              ) : todayToVisitList.length === 0 ? (
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-8 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <Calendar className="h-12 w-12 text-blue-400" />
                    <div>
                      <p className="font-medium text-gray-700">
                        Tidak Ada Kunjungan Hari Ini
                      </p>
                      <p className="text-sm text-gray-600 mt-1">
                        Tidak ada customer yang perlu dikunjungi hari ini.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                  {/* Mobile Card View */}
                  <div className="md:hidden space-y-3 p-4">
                    {todayToVisitList.map((item, index) => {
                      const [longitude, latitude] = item.location.coordinates;

                      return (
                        <div
                          key={item._id}
                          className="bg-white border border-gray-100 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200"
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <div className="bg-blue-100 text-blue-700 text-xs font-medium px-2 py-1 rounded-full">
                                  #{item.No}
                                </div>
                              </div>
                              <h3 className="font-semibold text-gray-800 text-lg">
                                {item.Name}
                              </h3>
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                            <div className="flex gap-2">
                              <a
                                href={`https://www.google.com/maps/dir/?api=1&origin=Current+Location&destination=${latitude},${longitude}&travelmode=driving`}
                                className="flex items-center gap-2 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium"
                                title="Buka Google Maps"
                              >
                                <Map className="h-4 w-4" />
                                <span>Maps</span>
                              </a>

                              <button
                                onClick={() =>
                                  navigate(`/kunjungan?customer=${item.No}`)
                                }
                                className="flex items-center gap-2 px-3 py-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors text-sm font-medium"
                                title="Mulai Kunjungan"
                              >
                                <Rocket className="h-4 w-4" />
                                <span>Kunjung</span>
                              </button>
                            </div>

                            <button
                              onClick={() =>
                                navigate(`/customer-detail/${item.No}`)
                              }
                              className="flex items-center gap-2 px-3 py-2 bg-gray-50 text-gray-600 rounded-lg hover:bg-gray-100 transition-colors text-sm font-medium"
                              title="Detail Customer"
                            >
                              <List className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Table View */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-blue-100">
                        <tr>
                          <th className="py-4 px-6 text-left text-xs font-semibold text-blue-800 uppercase tracking-wider">
                            No
                          </th>
                          <th className="py-4 px-6 text-left text-xs font-semibold text-blue-800 uppercase tracking-wider">
                            Nama Customer
                          </th>
                          <th className="py-4 px-6 text-center text-xs font-semibold text-blue-800 uppercase tracking-wider">
                            Aksi
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {todayToVisitList.map((item) => {
                          const [longitude, latitude] =
                            item.location.coordinates;

                          return (
                            <tr
                              key={item._id}
                              className="bg-white hover:bg-blue-50/30 transition-colors duration-150"
                            >
                              <td className="py-4 px-6">
                                <div className="bg-blue-100 text-blue-700 text-sm font-medium px-3 py-1 rounded-full inline-block">
                                  {item.No}
                                </div>
                              </td>
                              <td className="py-4 px-6">
                                <div className="flex items-center gap-3">
                                  <div className="bg-blue-100 p-2 rounded-lg">
                                    <User className="h-4 w-4 text-blue-600" />
                                  </div>
                                  <span className="font-semibold text-gray-800">
                                    {item.Name}
                                  </span>
                                </div>
                              </td>
                              <td className="py-4 px-6">
                                <div className="flex items-center justify-center gap-2">
                                  <a
                                    href={`https://www.google.com/maps/dir/?api=1&origin=Current+Location&destination=${latitude},${longitude}&travelmode=driving`}
                                    className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium"
                                    title="Buka Google Maps"
                                  >
                                    <Map className="h-4 w-4" />
                                    <span>Maps</span>
                                  </a>

                                  <button
                                    onClick={() =>
                                      navigate(`/kunjungan?customer=${item.No}`)
                                    }
                                    className="flex items-center gap-2 px-4 py-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors text-sm font-medium"
                                    title="Mulai Kunjungan"
                                  >
                                    <Rocket className="h-4 w-4" />
                                    <span>Kunjung</span>
                                  </button>

                                  <button
                                    onClick={() =>
                                      navigate(`/customer-detail/${item.No}`)
                                    }
                                    className="flex items-center gap-2 px-4 py-2 bg-gray-50 text-gray-600 rounded-lg hover:bg-gray-100 transition-colors text-sm font-medium"
                                    title="Detail Customer"
                                  >
                                    <List className="h-4 w-4" />
                                    <span>Detail</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Customer Around Tab */}
          {tab === "customer-around" &&
            applicationSettingsData?.data?.isCustomerAroundSectionShow && (
              <div className="mb-8 animate-fade-in">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                  <div className="flex items-center gap-3">
                    <div className="bg-gradient-to-br from-green-100 to-emerald-100 p-2.5 rounded-xl">
                      <MapPin className="h-6 w-6 text-green-600" />
                    </div>
                    <div>
                      <h2 className="text-xl font-semibold text-white">
                        Customer di Sekitar
                      </h2>
                      <p className="text-sm text-secondary mt-1">
                        Daftar customer dalam radius {maxDistance} km dari
                        lokasi Anda
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 bg-white/80 backdrop-blur-sm px-4 py-3 rounded-xl border border-gray-200 max-md:w-full">
                    <div className="relative flex-shrink-0">
                      <div
                        className={`w-3 h-3 rounded-full animate-pulse ${
                          isFetchingCustomerAround
                            ? "bg-blue-500"
                            : "bg-green-500"
                        }`}
                      ></div>
                      <div
                        className={`w-3 h-3 rounded-full absolute top-0 left-0 animate-ping ${
                          isFetchingCustomerAround
                            ? "bg-blue-400"
                            : "bg-green-400"
                        }`}
                      ></div>
                    </div>

                    <div className="w-full max-w-sm mx-auto">
                      <label htmlFor="customer-around" className="block">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-semibold text-gray-700">
                            Radius:
                            <span className="text-green-600 ml-1">
                              {Number(maxDistance)}km
                            </span>
                          </span>
                          <span className="text-xs text-gray-500">
                            {isFetchingCustomerAround
                              ? "Scanning..."
                              : `${
                                  customerAround?.data?.length || 0
                                } ditemukan`}
                          </span>
                        </div>

                        <input
                          id="customer-around"
                          type="range"
                          min={0}
                          max={15}
                          value={maxDistance}
                          onChange={(e) => setMaxDistance(e.target.value)}
                          className="range range-success range-xs w-full cursor-pointer"
                        />

                        <div className="flex justify-between text-xs text-gray-500/70 mt-1 px-0.5">
                          <span>0km</span>
                          <span>15km</span>
                        </div>
                      </label>
                    </div>
                  </div>
                </div>

                {customerAroundError ? (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
                    <div className="flex items-center justify-center gap-3 text-red-600">
                      <AlertCircle className="h-5 w-5" />
                      <div>
                        <p className="font-medium">
                          Gagal Mengambil Data Customer
                        </p>
                        <p className="text-sm mt-1">
                          {customerAroundError.message ||
                            "Tidak dapat mengakses lokasi atau server"}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : isFetchingCustomerAround ? (
                  <div className="bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl p-8">
                    <div className="flex items-center justify-center gap-3">
                      <div className="animate-spin rounded-full h-6 w-6 border-2 border-green-500 border-t-transparent"></div>
                      <span className="text-gray-600">
                        Mengambil data customer...
                      </span>
                    </div>
                  </div>
                ) : !customerAround?.data?.length ? (
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl p-8 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <MapPin className="h-12 w-12 text-green-400" />
                      <div>
                        <p className="font-medium text-gray-700">
                          Tidak Ada Customer di Sekitar
                        </p>
                        <p className="text-sm text-gray-600 mt-1">
                          Tidak ada customer dalam radius {maxDistance}km dari
                          lokasi Anda saat ini
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                    {/* Customer Around Content - Preserved from your original code */}
                    <div className="divide-y divide-gray-100">
                      {customerAround?.data?.map((customer) => {
                        const visitDays = customer.lastSevenDays ?? [];
                        const totalDays = visitDays.length;
                        const today = new Date();
                        today.setHours(0, 0, 0, 0);
                        const formatter = new Intl.DateTimeFormat("id-ID", {
                          weekday: "long",
                        });
                        const visitDayEntries = visitDays.map(
                          (visitCount, index) => {
                            const labelDate = new Date(today);
                            const offset = totalDays - 1 - index;
                            labelDate.setDate(labelDate.getDate() - offset);
                            return {
                              visitCount,
                              label: formatter.format(labelDate),
                            };
                          }
                        );

                        return (
                          <div
                            key={customer._id}
                            onClick={() => {
                              setSelectedCustomer(customer);
                              document
                                .getElementById("customer-option")
                                .showModal();
                            }}
                            className={`${
                              visitDays.at(-1) > 0
                                ? "bg-yellow-50 cursor-not-allowed"
                                : "cursor-pointer hover:bg-gray-50"
                            } transition-colors duration-150`}
                          >
                            {/* Mobile Card View */}
                            <div className="block md:hidden p-4 space-y-3">
                              <div>
                                <p className="font-medium text-gray-900 break-words">
                                  {customer.Name || "Nama tidak tersedia"}
                                </p>
                                <p className="text-xs text-gray-500">
                                  No: {customer.No}
                                </p>
                              </div>

                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-gray-900">
                                  {customer.distanceFormatted}
                                </span>
                                {customer.distanceKm < 0.1 && (
                                  <span className="inline-flex items-center px-2 py-1 text-xs font-medium text-yellow-800 bg-yellow-100 rounded-full">
                                    <MapPin className="w-3 h-3 mr-1" />
                                    Dekat
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                                {visitDayEntries.map(
                                  ({ visitCount, label }, index) => (
                                    <div
                                      key={`${label}-${index}`}
                                      className="flex flex-col items-center"
                                    >
                                      <div
                                        className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-medium ${
                                          visitCount > 0
                                            ? "bg-blue-100 text-blue-800"
                                            : "bg-gray-100 text-gray-500"
                                        }`}
                                      >
                                        {visitCount}
                                      </div>
                                      <span className="text-xs text-gray-500 mt-1">
                                        {label.charAt(0)}
                                      </span>
                                    </div>
                                  )
                                )}
                              </div>
                            </div>

                            {/* Desktop Table View */}
                            <div className="hidden md:grid md:grid-cols-12 md:px-6 md:py-4 md:items-center">
                              <div className="col-span-4">
                                <p className="font-medium text-gray-900">
                                  {customer.Name || "Nama tidak tersedia"}
                                </p>
                                <p className="text-xs text-gray-500">
                                  No: {customer.No}
                                </p>
                              </div>

                              <div className="col-span-3 flex items-center gap-2">
                                <span className="text-sm font-medium text-gray-900">
                                  {customer.distanceFormatted}
                                </span>
                                {customer.distanceKm < 0.1 && (
                                  <span className="inline-flex items-center px-2 py-1 text-xs font-medium text-yellow-800 bg-yellow-100 rounded-full">
                                    <MapPin className="w-3 h-3 mr-1" />
                                    Dekat
                                  </span>
                                )}
                              </div>

                              <div className="col-span-5 flex items-center gap-2">
                                {visitDayEntries.map(
                                  ({ visitCount, label }, index) => (
                                    <div
                                      key={`${label}-${index}`}
                                      className="flex flex-col items-center"
                                    >
                                      <div
                                        className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-medium ${
                                          visitCount > 0
                                            ? "bg-blue-100 text-blue-800"
                                            : "bg-gray-100 text-gray-500"
                                        }`}
                                      >
                                        {visitCount}
                                      </div>
                                      <span className="text-xs text-gray-500 mt-1">
                                        {label.charAt(0)}
                                      </span>
                                    </div>
                                  )
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
        </div>

        {/* My Tasks Section - Enhanced Modern Design */}
        {!userInfo?.description.startsWith("SALES") && (
          <div className="mb-8">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-8">
              <div className="flex-1">
                <h2 className="text-2xl text-primary-content mb-2">
                  Tugas Anda
                </h2>
                <p className="text-secondary-content">
                  Kelanjutan tugas yang membutuhkan perhatian Anda
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 w-full lg:w-auto">
                {/* Pending Counter */}
                <div className="flex items-center gap-3 bg-gradient-to-r from-blue-50 to-indigo-50 px-4 py-3 rounded-xl border border-blue-100">
                  <div className="relative">
                    <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
                    <div className="w-3 h-3 bg-blue-500 rounded-full absolute top-0 left-0 animate-ping"></div>
                  </div>
                  <span className="text-sm font-semibold text-blue-800">
                    {myTasksQuery?.data?.length || 0} Pending
                  </span>
                </div>

                {/* Organization Selector */}
                <div className="relative group w-full lg:w-64">
                  <div className="absolute -top-2 left-3 px-2 bg-white z-10">
                    <span className="text-xs font-medium text-gray-500 transition-colors group-focus-within:text-blue-600">
                      Organization
                    </span>
                  </div>
                  <select
                    onChange={(e) => handleSwitchOrg(e.target.value)}
                    className="w-full pl-4 pr-12 py-4 border border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 shadow-sm hover:shadow-md cursor-pointer font-medium text-gray-900 appearance-none backdrop-blur-sm"
                  >
                    {orgList?.data?.map((org) => (
                      <option
                        defaultValue={org._id === userInfo?.org}
                        key={org._id}
                        value={org._id}
                      >
                        {org?.organizationName}
                      </option>
                    ))}
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                    <svg
                      className="w-5 h-5 text-gray-400 transition-transform group-hover:translate-y-0.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </div>
                </div>
              </div>
              <div className="flex relative  p-2 max-md:w-full">
                <Search
                  size={20}
                  className="absolute top-1/2 left-3 transform text-slate-400 text-xs -translate-y-1/2 "
                />
                <input
                  type="text"
                  placeholder="Search My Task"
                  className="input font-semibold pl-7 input-bordered w-full md:max-w-xs"
                  onChange={(e) => setMyTaskSearchKey(e.target.value)}
                  value={myTaskSearchKey}
                />
              </div>
            </div>

            {/* Tasks Content */}
            {isLoading ? (
              <div className="flex flex-col items-center justify-center h-64 rounded-sm bg-gradient-to-br from-gray-50 to-gray-100/50 border border-gray-200">
                <div className="animate-spin rounded-sm h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
                <span className="text-gray-600 font-medium">
                  Memuat data...
                </span>
                <span className="text-sm text-gray-500 mt-1">
                  Sedang mengambil tugas Anda
                </span>
              </div>
            ) : !myTasksQuery?.data?.length ? (
              <div className="text-center  py-16 px-8 rounded-sm backdrop space-y-3  border ">
                <div className="border border-gray-200 rounded-full w-16 h-16 mx-auto flex items-center justify-center  ">
                  <Check color="green" />
                </div>
                <h3 className="text-xl font-semibold text-primary-content mb-2">
                  Semua Tuntas!
                </h3>
                <p className="text-secondary-content max-w-md mx-auto">
                  Tidak ada kunjungan yang membutuhkan kelanjutan dari Anda saat
                  ini.
                </p>
              </div>
            ) : (
              <div className=" rounded-sm shadow-sm border border-gray-200 overflow-hidden bg-white/50 ">
                {/* Table Header */}
                <div className="grid grid-cols-12   items-center gap-2 mb-3 px-4 py-2 bg-white/80 backdrop-blur-sm rounded-sm shadow-sm border border-gray-200">
                  <div className="col-span-2">
                    <span className="text-xs font-semibold text-gray-700 uppercase tracking-wide">
                      Tanggal
                    </span>
                  </div>
                  <div className="col-span-3 max-md:col-span-6">
                    <span className="text-xs font-semibold text-gray-700 uppercase tracking-wide">
                      Judul Permintaan
                    </span>
                  </div>
                  <div className="col-span-2 max-md:hidden">
                    <span className="text-xs font-semibold text-gray-700 uppercase tracking-wide">
                      Status
                    </span>
                  </div>
                  <div className="col-span-2 max-md:hidden">
                    <span className="text-xs font-semibold text-gray-700 uppercase tracking-wide">
                      Requestor
                    </span>
                  </div>
                  <div className="col-span-2 max-md:col-span-3">
                    <span className="text-xs font-semibold text-gray-700 uppercase tracking-wide">
                      Global Index
                    </span>
                  </div>
                  <div className="col-span-1">
                    <span className="text-xs font-semibold text-gray-700 uppercase tracking-wide">
                      <input
                        type="checkbox"
                        checked={
                          myTasksQuery?.data?.length > 0 &&
                          selectedFlowInstances.length ===
                            myTasksQuery.data.length
                        }
                        onChange={() => {
                          if (
                            myTasksQuery?.data?.length > 0 &&
                            selectedFlowInstances.length ===
                              myTasksQuery.data.length
                          ) {
                            setSelectedFlowInstances([]);
                          } else {
                            setSelectedFlowInstances(
                              myTasksQuery?.data?.map((task) => task._id) || []
                            );
                          }
                        }}
                        className="checkbox"
                      />
                    </span>
                  </div>
                </div>

                {/* Table Rows */}
                <div className="divide-y ">
                  {myTasksQuery.data.map((task) => (
                    <div
                      key={task._id}
                      onClick={() =>
                        navigate(`/status/fulfillment/${task._id}`)
                      }
                      className="grid grid-cols-12 gap-4 px-6 py-4 items-center hover:bg-blue-50/30 transition-all duration-200 cursor-pointer group border-l-4 border-l-transparent hover:border-l-blue-500"
                    >
                      {/* Tanggal */}
                      <div className="col-span-2">
                        <div className="flex flex-col">
                          <p className="text-sm font-medium text-gray-900">
                            {new Date(task.createdAt).toLocaleString("id-ID", {
                              day: "numeric",
                              month: "short",
                            })}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {new Date(task.createdAt).toLocaleString("id-ID", {
                              timeStyle: "short",
                            })}
                          </p>
                        </div>
                      </div>

                      {/* Judul Permintaan */}
                      <div className="col-span-3 max-md:col-span-6">
                        <div className="flex flex-col">
                          <p className="font-semibold text-gray-900 group-hover:text-blue-700 truncate transition-colors">
                            {task.instanceTitle || "Permintaan Tanpa Judul"}
                          </p>
                          <p className="text-sm text-gray-600 mt-1 truncate">
                            {task.flowTemplate?.title}
                          </p>
                        </div>
                      </div>

                      {/* Status */}
                      <div className="col-span-2 max-md:hidden">
                        <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                          <div className="w-2 h-2 bg-amber-500 rounded-full mr-2"></div>
                          {task.currentStatusTitle}
                        </span>
                      </div>

                      {/* Requestor */}
                      <div className="col-span-2 max-md:hidden">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {task.requestedByUsername}
                        </p>
                      </div>

                      {/* Global Index */}
                      <div className="col-span-2 max-md:col-span-3">
                        <p className="text-sm font-mono text-gray-700 bg-gray-100 px-2 py-1 rounded-lg inline-block">
                          {task.globalIndex}
                        </p>
                      </div>

                      {/* Checkbox Selection */}
                      <div
                        className="col-span-1 flex justify-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={selectedFlowInstances.includes(task._id)}
                          onChange={(e) => {
                            e.stopPropagation();
                            setSelectedFlowInstances((prev) => {
                              if (prev.includes(task._id)) {
                                return prev.filter((id) => id !== task._id);
                              } else {
                                return [...prev, task._id];
                              }
                            });
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className="checkbox text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Table Footer */}
                {myTasksQuery?.data?.length > 0 && (
                  <div className="p-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">
                        Menampilkan {myTasksQuery.data.length} tugas
                      </span>
                      <button
                        disabled={isPendingBulkApprove}
                        onClick={() => {
                          if (selectedFlowInstances.length === 0) return;
                          document
                            .getElementById("modal_confirmation")
                            .showModal();
                        }}
                        className="btn bg-blue-700 text-primary-content"
                      >
                        Approve masal
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Quick Actions - Startup Style */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-primary-content mb-6">
            Aksi Cepat
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 ">
            <button
              onClick={() => navigate("/management/flow")}
              className={`${
                userInfo?.description != "IT" ? "hidden" : ""
              } p-5 backdrop rounded-sm border border-gray-200 hover:border-blue-300 transition-all text-left group hover:shadow-md`}
            >
              <div className="flex items-start gap-4">
                <div className={`p-3 rounded-sm  transition-colors`}>
                  <Crown className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-primary-content mb-1">
                    Organization Owner
                  </h3>
                  <p className="text-sm text-primary-content line-clamp-2">
                    {userInfo?.displayName || userInfo?.username}
                  </p>
                  <span className="inline-block mt-2 text-xs px-2 py-1 bg-blue-50 text-blue-600 rounded-sm">
                    IT Only
                  </span>
                </div>
              </div>
            </button>

            {quickActions
              .filter((e) => e.isHide !== true)
              .map((action, index) => (
                <button
                  key={index}
                  onClick={() => navigate(action.path)}
                  className=" p-5 backdrop rounded-sm border border-gray-200 hover:border-blue-300 transition-all text-left group hover:shadow-md"
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`p-3 rounded-sm ${action.color
                        .replace("bg-", "bg-")
                        .replace(
                          "text-",
                          "text-"
                        )} bg-opacity-10 group-hover:bg-opacity-20 transition-colors`}
                    >
                      {action.icon}
                    </div>
                    <div>
                      <h3 className="font-semibold text-primary-content mb-1">
                        {action.title}
                      </h3>
                      <p className="text-sm text-primary-content line-clamp-2">
                        {action.description}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
          </div>
        </div>
      </div>
      <dialog id="customer-option" className="modal">
        <div className="modal-box p-0 overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-gray-800 to-gray-900 text-white p-6">
            <h3 className="font-bold text-xl">Customer Options</h3>
            <p className="text-gray-300 text-sm mt-1">
              Select an action for {selectedCustomer?.Name}
            </p>
          </div>

          {/* Content */}
          <div className="p-6">
            <div className="grid grid-cols-1 gap-3">
              <button
                className="flex items-center justify-between p-4 rounded-lg border border-gray-200 hover:border-blue-500 hover:bg-blue-50 transition-all duration-200 group"
                onClick={() => {
                  if (selectedCustomer.lastSevenDays.at(-1) > 0) {
                    return toast.error(
                      "Customer Saat ini tidak perlu dikunjungi"
                    );
                  }

                  navigate(`/kunjungan?customer=${selectedCustomer?.No}`);
                }}
              >
                <div className="flex items-center">
                  <div className="bg-blue-100 p-2 rounded-lg mr-3">
                    <Rocket />
                  </div>
                  <div className="text-left">
                    <p className="font-medium text-secondary">Buat Kunjungan</p>
                    <p className="text-sm text-gray-500">Buat kunjungan baru</p>
                  </div>
                </div>
                <ArrowRight />
              </button>

              <button
                className="flex items-center justify-between p-4 rounded-lg border border-gray-200 hover:border-green-500 hover:bg-green-50 transition-all duration-200 group"
                onClick={() =>
                  navigate(`/customer-detail/${selectedCustomer?.No}`)
                }
              >
                <div className="flex items-center">
                  <div className="bg-green-100 p-2 rounded-lg mr-3">
                    <Warehouse />
                  </div>
                  <div className="text-left">
                    <p className="font-medium text-secondary">
                      Customer Detail
                    </p>
                    <p className="text-sm text-gray-500">
                      Pergi Ke Customer detail
                    </p>
                  </div>
                </div>
                <ArrowRight />
              </button>
            </div>
          </div>

          {/* Footer */}
          <div className="bg-gray-50 px-6 py-4 flex justify-end">
            <form method="dialog">
              <button className="px-4 py-2 text-gray-600 hover:text-secondary hover:bg-gray-200 rounded-lg transition-colors">
                Close
              </button>
            </form>
          </div>
        </div>

        {/* Modal backdrop */}
        <form method="dialog" className="modal-backdrop">
          <button>close</button>
        </form>
      </dialog>
      <ModalConfirmation
        message={
          "Anda akan approve kunjungan yang terpilih, jika ada put order didalam dan ini adalah approval terakhir maka order itu akan terkirim menjadi Sales Order"
        }
        onCancel={() => document.getElementById("modal_confirmation").close()}
        onConfirm={handleBulkApprove}
        title="Bulk Approve"
        key="modal_confirmation"
      />
    </div>
  );
};

export default React.memo(Home);
