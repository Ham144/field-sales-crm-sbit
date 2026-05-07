import React, { useState } from "react";
import {
  History,
  MapPin,
  Rocket,
  ArrowRight,
  Warehouse,
  Route,
  ShoppingBag,
  Package2,
  CheckCircle2,
  Search,
  Target,
  Calendar,
  Map,
  List,
  User,
  AlertCircle,
  Building2,
  ChevronDown,
  X,
  LayoutDashboard,
  ChevronRight,
  Cog,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useUserInfo } from "@/store";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import flowInstanceApi from "@/api/flowInstanceApi";
import OrgApi from "@/api/orgApi";
import { searchAccount, switchOrg } from "@/api/authApi";
import { toast } from "sonner";
import axiosInstance from "@/api/axiosInstance";
import ApplicationSettingsApi from "@/api/applicationSettingApi";
import { CustomerVisitBookApi } from "@/api/CustomerVisitBook.api";
import SalesOrderDetailModal from "@/components/SalesOrderDetailModal";
import vendorApi from "@/api/vendorApi";
import { IconStack } from "@tabler/icons-react";
import ModalConfirmation from "@/components/ModalConfirmation";
import MyStats from "@/components/My-Stats";

const Home = () => {
  const navigate = useNavigate();
  const { userInfo } = useUserInfo();
  const queryClient = useQueryClient();
  const [maxDistance, setMaxDistance] = useState(2); // 1km
  const [tab, setTab] = useState("today-to-visit"); //customer-around
  const [searchKeyAccount, setSearchKeyAccount] = useState("");

  const { data: accounts } = useQuery({
    queryKey: ["accounts", searchKeyAccount],
    queryFn: async () =>
      await searchAccount({
        username: searchKeyAccount,
      }),
    enabled: searchKeyAccount.length > 1,
  });
  const { data: vendors } = useQuery({
    queryKey: ["vendors"],
    queryFn: async () => await vendorApi.getAllvendor(),
  });

  const [selectedSalesOrder, setSelectedSalesOrder] = useState(null);

  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [myTaskfilter, setMyTaskfilter] = useState({
    only: "",
    searchKey: "",
    selectedUsers: [],
    selectedVendor: null,
    requestDate: null,
  });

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

  const [selectedFlowInstances, setSelectedFlowInstances] = useState([]);

  const { mutateAsync: handleBulkApprove } = useMutation({
    mutationKey: ["bulk_approve"],
    mutationFn: async () => {
      const res = await flowInstanceApi.bulkApprove(selectedFlowInstances);
      return res;
    },
    onSuccess: (data) => {
      setSelectedFlowInstances([]);
      queryClient.invalidateQueries({ queryKey: ["myTasks"] });
      refetchMyTaskQuery();
      if (data?.errors?.length > 0) {
        data?.errors?.forEach((error) => {
          const errorTask = myTasksQuery?.data?.find(
            (ta) => ta._id === error.instanceId,
          );
          toast.error(
            ` ${errorTask?.instanceTitle}: ${JSON.stringify(error?.error)}`,
          );
        });
      }
      toast.success("Bulk approval berhasil");
    },
    onError: (error) => {
      toast.error(
        error?.response?.data?.message ||
          "Terjadi kesalahan saat bulk approval",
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
            maxDistance: Number(maxDistance) * 1000,
          },
        },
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
      description: "Mulai aktivitas lapangan",
      icon: <Rocket className="w-5 h-5" />,
      color: "from-blue-500 to-indigo-600",
      path: "/kunjungan",
    },
    {
      title: "Buat SO Langsung",
      description: "Order tanpa kunjungan",
      icon: <ShoppingBag className="w-5 h-5" />,
      color: "from-emerald-500 to-teal-600",
      path: "/so-langsung",
    },
    {
      title: "Hasil Kunjungan",
      description: "Review aktivitas pending",
      icon: <History className="w-5 h-5" />,
      color: "from-amber-500 to-orange-600",
      path: "/process?overallStatus=in-progress",
    },
    {
      title: "Agenda",
      description: "Atur jadwal kerja",
      icon: <Route className="w-5 h-5" />,
      color: "from-purple-500 to-violet-600",
      path: "/agenda/create",
      isHide: userInfo?.description.startsWith("SALES"),
    },
    {
      title: "Target Individu",
      description: "Pantau pencapaian",
      icon: <Target className="w-5 h-5" />,
      color: "from-rose-500 to-pink-600",
      path: "/individu-target",
      isHide: userInfo?.description.startsWith("SALES"),
    },
    {
      title: "Customer Mgt",
      description: "Kelola database customer",
      icon: <Calendar className="w-5 h-5" />,
      color: "from-slate-700 to-slate-900",
      path: "/my-customer-management",
      isHide: userInfo?.description.startsWith("SALES"),
    },
    {
      title: "Stock Check",
      description: "Monitor ketersediaan",
      icon: <Package2 className="w-5 h-5" />,
      color: "from-cyan-500 to-blue-600",
      path: "/stockCheck",
    },
    {
      title: "SO Completed",
      description: "Lihat order terkirim",
      icon: <CheckCircle2 className="w-5 h-5" />,
      color: "from-green-500 to-emerald-600",
      path: "/so-terkirim",
    },
    {
      title: "Overdue",
      description: "Tagihan jatuh tempo",
      icon: <AlertCircle className="w-5 h-5" />,
      color: "from-red-500 to-rose-600",
      path: "/overdue/list",
      isHide: userInfo?.description.startsWith("SALES"),
    },
    {
      title: "IT Management",
      description: "Manage Configuration and format",
      icon: <Cog className="w-5 h-5" />,
      color: "from-blue-500 to-violet-600",
      path: "/management/flow",
      isHide: !userInfo?.description.includes("IT"),
    },
  ];

  const {
    data: myTasksQuery,
    isLoading,
    refetch: refetchMyTaskQuery,
  } = useQuery({
    queryKey: ["myTasks", myTaskfilter],
    queryFn: async () => {
      const { selectedUsers, ...rest } = myTaskfilter;
      const selectedUsersString = selectedUsers
        .map((user) => user.username)
        .join(",");
      return await flowInstanceApi.getMyTasks({
        selectedUsersString: selectedUsersString,
        ...rest,
      });
    },
  });

  const onSelect = (task) => {
    setSelectedFlowInstances((prev) =>
      prev.includes(task._id)
        ? prev.filter((id) => id !== task._id)
        : [...prev, task._id],
    );
  };

  const onGotoTask = (task) => {
    const myTaskGetKunjunganIdSaja = myTasksQuery?.data
      ?.filter((task) => task.currentStatusTitle !== "SO langsung")
      .map((task) => task._id)
      .join(",");
    navigate(
      `/status/fulfillment/${task._id}?toReview=${myTaskGetKunjunganIdSaja}`,
    );
  };

  if (switching) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-600 font-bold animate-pulse">
            Switching Account...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24">
      {/* Dynamic Background Elements */}
      <div className="absolute top-0 left-0 right-0 h-96 bg-gradient-to-b from-blue-50 to-transparent pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-4 pt-8 relative z-10 space-y-10">
        {/* Modern Header Section */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="relative group">
              <div className="absolute inset-0 bg-blue-500/20 rounded-2xl blur-xl group-hover:blur-2xl transition-all opacity-0 group-hover:opacity-100"></div>
              <div className="relative p-2 bg-white rounded-2xl shadow-sm border border-slate-100">
                <img
                  src="/csi-logo.png"
                  alt="Logo"
                  className="h-14 w-14 object-contain"
                />
              </div>
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                S-BIT
              </h1>
              <p className="text-xs text-slate-500 font-bold uppercase tracking-widest leading-none mt-1">
                Sales Field Management System
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-white p-2 rounded-2xl shadow-sm border border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="relative flex-1 min-w-[200px]">
              <select
                onChange={(e) => handleSwitchOrg(e.target.value)}
                value={userInfo?.org}
                className="w-full bg-transparent border-none focus:ring-0 text-sm font-bold text-slate-700 cursor-pointer appearance-none pr-8"
              >
                {orgList?.data?.map((org) => (
                  <option key={org._id} value={org._id}>
                    {org?.organizationName}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-0 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </header>

        {/* Dashboard Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {/* Stats Component */}
            <div className="animate-in">
              <MyStats />
            </div>

            {/* Main Tabs Container */}
            <div className="premium-card p-6 space-y-6">
              <div className="flex p-1.5 bg-slate-100 rounded-[18px]">
                <button
                  onClick={() => setTab("today-to-visit")}
                  className={`flex-1 py-3.5 rounded-[14px] text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                    tab === "today-to-visit"
                      ? "bg-white text-blue-600 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  <Calendar className="w-4 h-4" />
                  <span>Jadwal Hari Ini</span>
                </button>
                {applicationSettingsData?.data?.isCustomerAroundSectionShow && (
                  <button
                    onClick={() => setTab("customer-around")}
                    className={`flex-1 py-3.5 rounded-[14px] text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                      tab === "customer-around"
                        ? "bg-white text-blue-600 shadow-sm"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    <MapPin className="w-4 h-4" />
                    <span>Sekitar Saya</span>
                  </button>
                )}
              </div>

              {/* Tab Content */}
              {tab === "today-to-visit" && (
                <div className="animate-in space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-slate-800">
                      Daftar Kunjungan
                    </h2>
                    <span className="text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-full">
                      {todayToVisitList.length} Agenda
                    </span>
                  </div>

                  {loadingTodayToVisit ? (
                    <div className="py-12 flex flex-col items-center gap-4">
                      <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                      <p className="text-sm font-medium text-slate-500">
                        Memuat agenda...
                      </p>
                    </div>
                  ) : todayToVisitList.length === 0 ? (
                    <div className="py-12 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                      <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm">
                        <Calendar className="w-6 h-6 text-slate-300" />
                      </div>
                      <p className="text-sm font-bold text-slate-600">
                        Tidak ada agenda hari ini
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        Semua kunjungan telah selesai atau belum dijadwalkan.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {todayToVisitList.map((item) => {
                        const [lng, lat] = item.location.coordinates;
                        return (
                          <div
                            key={item._id}
                            className="flex items-center gap-4 p-4 bg-slate-50 hover:bg-white rounded-2xl border border-transparent hover:border-slate-100 transition-all group shadow-none hover:shadow-lg hover:shadow-slate-200/50"
                          >
                            <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center text-blue-600 shadow-sm border border-slate-50 group-hover:scale-110 transition-transform">
                              <Building2 className="w-6 h-6" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="text-sm font-bold text-slate-800 truncate">
                                {item.Name}
                              </h3>
                              <p className="text-xs text-slate-500 font-medium mt-0.5">
                                ID: {item.No}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <a
                                href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
                                className="p-2.5 bg-white rounded-xl text-blue-600 hover:bg-blue-600 hover:text-white transition-all shadow-sm border border-slate-100"
                              >
                                <Map className="w-4 h-4" />
                              </a>
                              <button
                                onClick={() =>
                                  navigate(`/kunjungan?customer=${item.No}`)
                                }
                                className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl hover:bg-blue-700 transition-all shadow-sm"
                              >
                                Kunjungi
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {tab === "customer-around" && (
                <div className="animate-in space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <div>
                      <h3 className="text-sm font-bold text-slate-800">
                        Radius Pencarian
                      </h3>
                      <p className="text-[10px] text-slate-500 font-bold uppercase mt-0.5">
                        Maksimum {maxDistance} KM
                      </p>
                    </div>
                    <div className="flex-1 max-w-xs">
                      <input
                        type="range"
                        min={0}
                        max={15}
                        value={maxDistance}
                        onChange={(e) => setMaxDistance(e.target.value)}
                        className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    {isFetchingCustomerAround ? (
                      <div className="py-12 flex flex-col items-center gap-4">
                        <div className="w-8 h-8 border-4 border-green-600 border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-sm font-medium text-slate-500">
                          Mencari customer terdekat...
                        </p>
                      </div>
                    ) : customerAround?.data?.length === 0 ? (
                      <div className="text-center py-8">
                        <MapPin className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                        <p className="text-sm font-bold text-slate-500">
                          Tidak ada customer ditemukan
                        </p>
                      </div>
                    ) : (
                      customerAround?.data?.map((customer) => (
                        <div
                          key={customer._id}
                          onClick={() => {
                            setSelectedCustomer(customer);
                            document
                              .getElementById("customer-option")
                              .showModal();
                          }}
                          className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50 transition-all cursor-pointer shadow-sm group"
                        >
                          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 group-hover:bg-blue-600 group-hover:text-white transition-all">
                            <Building2 className="w-5 h-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-sm font-bold text-slate-800 truncate">
                              {customer.Name}
                            </h3>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                                Distance
                              </span>
                              <span className="text-xs font-black text-blue-600">
                                {customer.distanceFormatted}
                              </span>
                            </div>
                          </div>
                          <ChevronRight className="w-5 h-5 text-slate-300" />
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Quick Actions & Sidebar */}
          <div className="space-y-8">
            {/* Quick Actions Grid */}
            <div className="premium-card p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-slate-800">Menu Utama</h2>
                <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400">
                  <LayoutDashboard className="w-4 h-4" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {quickActions
                  .filter((a) => !a.isHide)
                  .map((action, index) => (
                    <button
                      key={index}
                      onClick={() => navigate(action.path)}
                      className="group relative flex flex-col items-center p-4 rounded-[20px] bg-slate-50 hover:bg-white border border-transparent hover:border-slate-100 transition-all shadow-none hover:shadow-xl hover:shadow-slate-200/50 overflow-hidden"
                    >
                      <div
                        className={`w-12 h-12 rounded-[16px] bg-gradient-to-br ${action.color} flex items-center justify-center text-white mb-3 shadow-lg transition-transform group-hover:scale-110`}
                      >
                        {action.icon}
                      </div>
                      <span className="text-[11px] font-black text-slate-800 text-center leading-tight uppercase tracking-tighter">
                        {action.title}
                      </span>
                    </button>
                  ))}
              </div>
            </div>

            {/* User Profile Summary */}
            <div className="premium-card p-6 overflow-hidden relative group">
              <div className="absolute top-0 right-0 p-8 bg-blue-500/5 rounded-full -mr-8 -mt-8 blur-3xl group-hover:bg-blue-500/10 transition-all"></div>
              <div className="flex items-center gap-4 relative z-10">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center border-4 border-white shadow-md">
                  <User className="w-7 h-7 text-slate-400" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 leading-none">
                    {userInfo?.displayName || userInfo?.username}
                  </h3>
                  <p className="text-xs text-blue-600 font-bold mt-1.5 uppercase tracking-widest">
                    {userInfo?.description}
                  </p>
                </div>
              </div>
              <div className="mt-6 pt-6 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-widest">
                <span>Join Date</span>
                <span className="text-slate-600">
                  {new Date(userInfo?.createdAt).toLocaleDateString("id-ID", {
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Tasks Section - Sophisticated Table */}
        {/* Tasks Section - Sophisticated Table */}
        {!userInfo?.description.startsWith("SALES") && (
          <section className="premium-card overflow-hidden animate-in">
            <div className="p-6 border-b border-slate-50 bg-white space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                    <List className="w-5 h-5 text-blue-600" />
                    Tugas Anda
                  </h2>
                  <p className="text-xs text-slate-500 font-medium mt-1">
                    Kelola tugas dan kunjungan
                  </p>
                </div>

                <div className="flex items-center gap-2 bg-blue-50 px-3 py-1.5 rounded-full">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                  <span className="text-xs font-bold text-blue-700">
                    {myTasksQuery?.data?.length || 0} Tugas
                  </span>
                </div>
              </div>

              {/* Filters Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* Search Task */}
                <div className="relative group">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-blue-500" />
                  <input
                    type="text"
                    placeholder="Cari tugas..."
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500/20 text-sm font-medium"
                    onChange={(e) =>
                      setMyTaskfilter({
                        ...myTaskfilter,
                        searchKey: e.target.value,
                      })
                    }
                    value={myTaskfilter.searchKey}
                  />
                </div>

                {/* Account Search */}
                <div className="relative group lg:col-span-1">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-blue-500" />
                  <input
                    type="text"
                    placeholder="Cari akun..."
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500/20 text-sm font-medium"
                    onChange={(e) => setSearchKeyAccount(e.target.value)}
                    value={searchKeyAccount}
                  />
                  {accounts?.length > 0 && (
                    <div className="absolute top-full left-0 w-full mt-2 bg-white border border-slate-100 rounded-xl shadow-xl z-50 max-h-60 overflow-y-auto p-2 space-y-1">
                      {accounts.map((account) => (
                        <button
                          key={account.id}
                          className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-50 text-sm font-medium text-slate-700 transition-colors"
                          onClick={() => {
                            setMyTaskfilter({
                              ...myTaskfilter,
                              selectedUsers: [
                                ...myTaskfilter.selectedUsers,
                                account,
                              ],
                            });
                            setSearchKeyAccount("");
                          }}
                        >
                          {account.username}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Task Type Filter */}
                <div className="relative">
                  <select
                    className="w-full pl-4 pr-10 py-2.5 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500/20 text-sm font-medium appearance-none cursor-pointer"
                    onChange={(e) =>
                      setMyTaskfilter({ ...myTaskfilter, only: e.target.value })
                    }
                    value={myTaskfilter.only}
                  >
                    <option value="">Semua Tipe</option>
                    <option value="noPutOrder">Kunjungan Saja</option>
                    <option value="putOrder">Ada Put Order</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>

                {/* Vendor Filter */}
                <div className="relative">
                  <select
                    className="w-full pl-4 pr-10 py-2.5 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500/20 text-sm font-medium appearance-none cursor-pointer"
                    onChange={(e) =>
                      setMyTaskfilter({
                        ...myTaskfilter,
                        selectedVendor: e.target.value,
                      })
                    }
                    value={myTaskfilter?.selectedVendor}
                  >
                    <option value="">Semua Vendor</option>
                    {vendors?.map((vendor) => (
                      <option key={vendor._id} value={vendor._id}>
                        {vendor.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
              </div>

              {/* Second Row Filters */}
              <div className="flex flex-wrap items-center gap-3">
                {/* Date Filter */}
                <div className="flex-1 md:flex-none">
                  <input
                    type="date"
                    className="w-full px-4 py-2 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500/20 text-sm font-medium"
                    value={myTaskfilter.requestDate || ""}
                    onChange={(e) =>
                      setMyTaskfilter({
                        ...myTaskfilter,
                        requestDate: e.target.value,
                      })
                    }
                  />
                </div>

                {/* Selected Users Badges */}
                {myTaskfilter.selectedUsers.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {myTaskfilter.selectedUsers.map((user) => (
                      <div
                        key={user.username}
                        className="flex items-center gap-1 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-bold border border-blue-100"
                      >
                        <span>{user.username}</span>
                        <button
                          onClick={() =>
                            setMyTaskfilter({
                              ...myTaskfilter,
                              selectedUsers: myTaskfilter.selectedUsers.filter(
                                (u) => u.username !== user.username,
                              ),
                            })
                          }
                          className="hover:text-blue-900 transition-colors"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50/50">
                  <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    <th className="px-6 py-4">Informasi Kunjungan</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Requestor</th>
                    <th className="px-6 py-4">ID</th>
                    <th className="px-6 py-4 text-center">
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        checked={
                          selectedFlowInstances.length > 0 &&
                          selectedFlowInstances.length ===
                            myTasksQuery?.data?.length
                        }
                        onChange={() => {
                          if (
                            selectedFlowInstances.length ===
                            myTasksQuery?.data?.length
                          )
                            setSelectedFlowInstances([]);
                          else
                            setSelectedFlowInstances(
                              myTasksQuery.data.map((t) => t._id),
                            );
                        }}
                      />
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {isLoading ? (
                    <tr>
                      <td colSpan="5" className="py-20 text-center">
                        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                        <p className="text-sm font-medium text-slate-500">
                          Memuat data...
                        </p>
                      </td>
                    </tr>
                  ) : myTasksQuery?.data?.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="py-20 text-center">
                        <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">
                          Tidak ada tugas pending
                        </p>
                      </td>
                    </tr>
                  ) : (
                    myTasksQuery.data.map((task) => (
                      <tr
                        key={task._id}
                        onClick={() =>
                          task.currentStatusTitle === "SO langsung"
                            ? (setSelectedSalesOrder(task),
                              document
                                .getElementById("SalesOrderDetailModal")
                                .showModal())
                            : onGotoTask(task)
                        }
                        className="hover:bg-blue-50/30 transition-colors cursor-pointer group"
                      >
                        <td className="px-6 py-4">
                          <p className="text-sm font-bold text-slate-800 group-hover:text-blue-700 transition-colors">
                            {task.instanceTitle}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                              {task.flowTemplate?.title}
                            </span>
                            <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                            <span className="text-[10px] font-bold text-slate-500">
                              {new Date(task.createdAt).toLocaleDateString(
                                "id-ID",
                              )}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="px-2.5 py-1 bg-amber-50 text-amber-700 text-[10px] font-black uppercase tracking-widest rounded-lg border border-amber-100">
                            {task.currentStatusTitle}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-500">
                              {task.requestedByUsername?.[0]?.toUpperCase()}
                            </div>
                            <span className="text-xs font-bold text-slate-600">
                              {task.requestedByUsername}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-xs font-mono font-bold text-slate-400">
                          #{task.globalIndex}
                        </td>
                        <td
                          className="px-6 py-4 text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={selectedFlowInstances.includes(task._id)}
                            onChange={() => onSelect(task)}
                            className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Bulk Actions Bar */}
            {selectedFlowInstances.length > 0 && (
              <div className="p-4 bg-blue-600 text-white flex items-center justify-between">
                <p className="text-sm font-bold">
                  {selectedFlowInstances.length} Tugas Terpilih
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      document.getElementById("modal_confirmation").showModal()
                    }
                    className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-xl text-xs font-bold uppercase tracking-widest transition-all"
                  >
                    Approve Massal
                  </button>
                </div>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Modals & Dialogs */}
      <dialog id="customer-option" className="modal">
        <div className="modal-box p-0 rounded-[32px] overflow-hidden max-w-sm">
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-8 text-white relative">
            <div className="absolute top-0 right-0 p-12 bg-white/5 rounded-full -mr-8 -mt-8 blur-3xl"></div>
            <div className="relative z-10">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">
                Customer Option
              </p>
              <h3 className="text-2xl font-black leading-tight">
                {selectedCustomer?.Name}
              </h3>
            </div>
          </div>
          <div className="p-6 space-y-3">
            <button
              onClick={() =>
                navigate(`/kunjungan?customer=${selectedCustomer?.No}`)
              }
              className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-blue-50 hover:text-blue-700 rounded-2xl transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-blue-600">
                  <Rocket className="w-5 h-5" />
                </div>
                <span className="font-black text-sm uppercase tracking-widest">
                  Buat Kunjungan
                </span>
              </div>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={() =>
                navigate(`/customer-detail/${selectedCustomer?.No}`)
              }
              className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-emerald-50 hover:text-emerald-700 rounded-2xl transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-emerald-600">
                  <Warehouse className="w-5 h-5" />
                </div>
                <span className="font-black text-sm uppercase tracking-widest">
                  Detail Customer
                </span>
              </div>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
          <div className="p-4 bg-slate-50 text-center">
            <form method="dialog">
              <button className="text-xs font-black text-slate-400 uppercase tracking-widest hover:text-slate-600">
                Close
              </button>
            </form>
          </div>
        </div>
        <form
          method="dialog"
          className="modal-backdrop bg-slate-900/40 backdrop-blur-sm"
        >
          <button>close</button>
        </form>
      </dialog>

      <ModalConfirmation
        message={"Konfirmasi bulk approval untuk tugas yang terpilih?"}
        onCancel={() => document.getElementById("modal_confirmation").close()}
        onConfirm={handleBulkApprove}
        title="Bulk Approve"
      />

      <SalesOrderDetailModal
        selectedSalesOrder={selectedSalesOrder}
        requiringRefecth={refetchMyTaskQuery}
      />
    </div>
  );
};

export default React.memo(Home);
