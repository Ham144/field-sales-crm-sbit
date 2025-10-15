import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query"; // Asumsi Anda pakai TanStack Query
import {
  User,
  Settings,
  LogOut,
  KeyRound,
  Info,
  Group,
  QrCode,
  Lock,
  PersonStanding,
  Pencil,
  Users,
  KeyRoundIcon,
  MessageCircle,
} from "lucide-react"; // Impor ikon Lucide React yang lebih relevan
import { useUserInfo } from "@/store";
import {
  deactivate2Fa,
  getStatus2Fa,
  getUserInfo,
  logout,
  updateMyProfile,
} from "@/api/authApi";
import OrgApi from "@/api/orgApi";
import { toast } from "sonner";
import Modal2FA from "@/components/Modal2FA";
import ModalUpdateMyProfile from "@/components/ModalUpdateMyProfile";
import { IconBrandWhatsappFilled } from "@tabler/icons-react";
import ModalWhatsappOtpActivation from "@/components/ModalWhatsappActivation";

const ManagementButton = () => {
  const userInfo = useUserInfo();

  const managementMenus = [
    {
      title: "Customer Management",
      description: "Melihat list dari customer yang terdaftar di organisasi",
      url: "/management/customer",
    },
    {
      title: "Product Management",
      description: "Management untuk melihat daftar product",
      url: "/management/product",
    },
    {
      title: "My Organization Configuration",
      description:
        "Page untuk mengatur ulang konfigurasi pengambilan sumber data ",
      url: "/management/config",
    },
    {
      title: "Pengaturan Organisasi",
      description: "Pengaturan untuk melihat/ mengedit informasi organisasi",
      url: "/supertenant/management",
    },
    {
      title: "User Management",
      description: "Pengaturan untuk melihat/ mengedit account App dan ldap",
      url: "/management/account",
    },
    {
      title: "developer.integration",
      description: "Menu Integrasi Developer untuk mendapatkan Api Key",
      url: "/developer.integration",
    },
  ];
  const navigate = useNavigate();

  return (
    <div className="flex pb-20 gap-y-2 flex-col justify-center">
      {managementMenus.map((menu) => (
        <div className="card backdrop border rounded-lg">
          <div className="card-body">
            <h2 className="card-title">{menu.title}</h2>
            <p>{menu.description}</p>
            <div className="card-actions justify-end">
              <button
                disabled={userInfo.description != "IT"}
                onClick={() => navigate(menu.url)}
                className="btn btn-secondary text-white rounded-md"
              >
                {userInfo.description == "IT" ? (
                  "Buka"
                ) : (
                  <Lock className="w-4 h-4 " />
                )}
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

const Profile = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("profile");

  const { userInfo, clearUserInfo, setUserInfo } = useUserInfo();
  const queryClient = useQueryClient();
  const { data: myOrg } = useQuery({
    queryKey: ["org"],
    queryFn: async () => {
      const res = await OrgApi.getMyOrg(userInfo?.org);
      return res?.data;
    },
    enabled: !!userInfo?.org,
  });

  //to check /2fa/status
  const { data: _2faIsVerified } = useQuery({
    queryKey: ["2faStatus"],
    queryFn: async () => await getStatus2Fa(),
    enabled: !!userInfo,
  });

  const { mutateAsync: handleDeactivate2fa } = useMutation({
    mutationKey: ["2faStatus", "2faDeactivate"],
    mutationFn: async () => await deactivate2Fa(),
    onSuccess: (res) => {
      queryClient.invalidateQueries(["2faStatus"]);
      window.location.reload();
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "2fa deactivation failed");
    },
  });

  const { mutate: handleLogout } = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      clearUserInfo();
      queryClient.clear();
      navigate("/login");
      toast.success("Berhasil logout.");
    },
    onError: (error) => {
      toast.loading("tunggu sebentar..");
    },
  });

  async function handleGetUserInfo() {
    const res = await getUserInfo();
    setUserInfo(res?.userInfo);
  }

  useEffect(() => {
    handleGetUserInfo();
  }, []);

  const tabs = [
    {
      id: "profile",
      label: "Profile",
      icon: <User className="w-5 h-5 max-md:hidden" />,
    },
    {
      id: "settings",
      label: "Settings",
      icon: <Settings className="w-5 h-5 max-md:hidden" />,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col ">
      {/* Header with Tab Navigation */}
      <div className="sticky  top-0 z-20  py-3 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-3 gap-x-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`
                flex items-center gap-2 px-4 py-2 rounded-lg text-sm sm:text-base font-medium
                transition-all duration-200 ease-in-out flex-1 sm:flex-initial
                ${
                  activeTab === tab.id
                    ? "bg-blue-600 text-white shadow-lg"
                    : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                }
              `}
              title={tab.label}
              aria-label={`Switch to ${tab.label} tab`}
              aria-current={activeTab === tab.id ? "page" : undefined}
            >
              {tab.icon}
              <span className="sm:inline">{tab.label}</span>
            </button>
          ))}
          {/* Logout Button */}
          <button
            onClick={() => {
              if (window.confirm("Apakah Anda yakin ingin logout?")) {
                handleLogout();
              }
            }}
            className="
              flex items-center gap-2 px-4 py-2 rounded-lg text-sm sm:text-base font-medium
              bg-red-500 hover:bg-red-600 text-white shadow-lg
              transition-colors duration-200 ease-in-out flex-1 sm:flex-initial
            "
            title="Logout"
            aria-label="Logout"
          >
            <LogOut className="w-5 h-5" />
            <span className="sm:inline">Logout</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 p-4 mx-auto sm:p-6 lg:p-8 max-w-6xl max-md:pb-20">
        <div className="">
          {activeTab === "profile" && (
            <div className="space-y-8">
              <h2 className="text-2xl sm:text-3xl text-center  text-primary-content pb-4 font-light  mb-4">
                Informasi Profile
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Username Card */}
                <div className="bg-gradient-to-br from-white to-blue-50 rounded-2xl p-6 shadow-lg border border-blue-100 dark:from-gray-800 dark:to-gray-900 dark:border-gray-700 transition-all duration-300 hover:shadow-xl">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-blue-100 rounded-lg dark:bg-blue-900/30">
                      <User className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <h4 className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                      Username
                    </h4>
                  </div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white break-words bg-white/50 dark:bg-gray-700/50 rounded-lg px-3 py-2">
                    {userInfo?.username || "N/A"}
                  </p>
                </div>

                {/* Organization Card */}
                <div className="bg-gradient-to-br from-white to-green-50 rounded-2xl p-6 shadow-lg border border-green-100 dark:from-gray-800 dark:to-gray-900 dark:border-gray-700 transition-all duration-300 hover:shadow-xl">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-green-100 rounded-lg dark:bg-green-900/30">
                      <Users className="w-5 h-5 text-green-600 dark:text-green-400" />
                    </div>
                    <h4 className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                      Organisasi
                    </h4>
                  </div>
                  <p className="text-xl font-bold text-gray-900 dark:text-white break-words bg-white/50 dark:bg-gray-700/50 rounded-lg px-3 py-2">
                    {myOrg?.organizationName || "N/A"}
                  </p>
                </div>

                {/* AD Description Card */}
                <div className="bg-gradient-to-br from-white to-purple-50 rounded-2xl p-6 shadow-lg border border-purple-100 dark:from-gray-800 dark:to-gray-900 dark:border-gray-700 transition-all duration-300 hover:shadow-xl">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-purple-100 rounded-lg dark:bg-purple-900/30">
                      <KeyRoundIcon className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                    </div>
                    <h4 className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                      AD Description
                    </h4>
                  </div>
                  <p className="text-lg font-bold text-gray-900 dark:text-white capitalize bg-white/50 dark:bg-gray-700/50 rounded-lg px-3 py-2">
                    {userInfo?.description || "N/A"}
                  </p>
                </div>

                {/* 2FA Authenticator Card */}
                <div className="bg-gradient-to-br from-white to-indigo-50 rounded-2xl p-6 shadow-lg border border-indigo-100 dark:from-gray-800 dark:to-gray-900 dark:border-gray-700 transition-all duration-300 hover:shadow-xl">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-indigo-100 rounded-lg dark:bg-indigo-900/30">
                      <QrCode className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <div>
                      <h4 className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                        Two-Factor Authentication
                      </h4>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        {_2faIsVerified?.success
                          ? "🟢 Activated"
                          : "🔴 Not activated"}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      if (_2faIsVerified?.success) {
                        const confirm = window.confirm(
                          "Are you sure to deactivate the 2FA authenticator?"
                        );
                        if (confirm) {
                          handleDeactivate2fa();
                        }
                      } else {
                        document.getElementById("modal-2fa")?.showModal();
                      }
                    }}
                    className={`w-full btn btn-lg font-semibold transition-all duration-300 rounded-xl ${
                      _2faIsVerified?.success
                        ? "bg-red-500 hover:bg-red-600 text-white shadow-lg hover:shadow-red-200"
                        : "bg-green-500 hover:bg-green-600 text-white shadow-lg hover:shadow-green-200"
                    }`}
                  >
                    {_2faIsVerified?.success ? (
                      <>
                        <span className="loading loading-spinner loading-sm mr-2"></span>
                        Deactivate 2FA
                      </>
                    ) : (
                      "Activate 2FA"
                    )}
                  </button>
                </div>

                {/* Update Profile Card */}
                <div className="bg-gradient-to-br from-white to-pink-50 rounded-2xl p-6 shadow-lg border border-pink-100 dark:from-gray-800 dark:to-gray-900 dark:border-gray-700 transition-all duration-300 hover:shadow-xl">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-pink-100 rounded-lg dark:bg-pink-900/30">
                      <Pencil className="w-5 h-5 text-pink-600 dark:text-pink-400" />
                    </div>
                    <h4 className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                      Update Profile
                    </h4>
                  </div>
                  <button
                    onClick={() => {
                      queryClient.refetchQueries(["userInfo", "getUserInfo"]);
                      document
                        .getElementById("ModalUpdateMyProfile")
                        ?.showModal();
                    }}
                    className="w-full btn btn-lg bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-semibold border-0 shadow-lg hover:shadow-xl transition-all duration-300 rounded-xl"
                  >
                    <Pencil className="w-4 h-4 mr-2" />
                    Update My Profile
                  </button>
                </div>

                {/* WhatsApp OTP Card */}
                <div className="bg-gradient-to-br from-white to-emerald-50 rounded-2xl p-6 shadow-lg border border-emerald-100 dark:from-gray-800 dark:to-gray-900 dark:border-gray-700 transition-all duration-300 hover:shadow-xl">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-emerald-100 rounded-lg dark:bg-emerald-900/30">
                      <MessageCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div>
                      <h4 className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                        WhatsApp OTP
                      </h4>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        {userInfo?.whatsappOtpIsVerified
                          ? "🟢 Activated"
                          : "🔴 Not activated"}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      if (userInfo?.whatsappOtpIsVerified) {
                        const confirm = window.confirm(
                          "Are you sure to deactivate the WhatsApp OTP Layer?"
                        );
                        if (confirm) {
                          updateMyProfile({
                            whatsappOtpIsVerified: false,
                          }).then(() => {
                            window.location.reload();
                          });
                        }
                      } else {
                        if (!userInfo?.phone) {
                          return toast.error(
                            "Diperlukan Whatsapp Number aktif untuk fitur ini pada profil anda"
                          );
                        }
                        document
                          .getElementById("ModalWhatsappOtpActivation")
                          ?.showModal();
                      }
                    }}
                    className={`w-full btn btn-lg font-semibold transition-all duration-300 rounded-xl ${
                      userInfo?.whatsappOtpIsVerified
                        ? "bg-red-500 hover:bg-red-600 text-white shadow-lg hover:shadow-red-200"
                        : "bg-green-500 hover:bg-green-600 text-white shadow-lg hover:shadow-green-200"
                    }`}
                  >
                    {userInfo?.whatsappOtpIsVerified
                      ? "Deactivate WhatsApp OTP"
                      : "Activate WhatsApp OTP"}
                  </button>
                </div>
              </div>
            </div>
          )}
          {activeTab === "settings" && (
            <div className="space-y-8 px-4 py-6 max-w-4xl mx-auto">
              {userInfo?.role !== "owner" ? (
                <ManagementButton />
              ) : (
                <div className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700 transition-all duration-200 hover:shadow-md">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="bg-blue-100 dark:bg-blue-900/30 p-2 rounded-lg flex-shrink-0">
                      <Info className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                      <h4 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
                        Pengaturan Khusus
                      </h4>
                      <p className="mt-2 text-gray-600 dark:text-gray-300 leading-relaxed">
                        Belum ada fitur pengaturan khusus tersedia untuk peran
                        Anda saat ini. Fitur tambahan akan tersedia dalam
                        pembaruan mendatang.
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 flex justify-end">
                    <button className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg text-sm font-medium hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors">
                      Pelajari lebih lanjut
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <Modal2FA
        key={"modal-2fa"}
        onSuccess={() => {
          document.getElementById("modal-2fa")?.close();
        }}
        _2faIsVerified={_2faIsVerified}
      />
      <ModalUpdateMyProfile key={"ModalUpdateMyProfile"} />

      <ModalWhatsappOtpActivation key={"ModalWhatsappOtpActivation"} />
    </div>
  );
};

export default Profile;
