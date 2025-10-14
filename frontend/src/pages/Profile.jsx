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

              <div className="grid   grid-cols-1 md:grid-cols-2 gap-6">
                {/* Username Card */}
                <div className=" rounded-lg p-5 shadow-sm border border-gray-200 dark:border-gray-700 backdrop">
                  <div className="flex  items-center gap-3 mb-2">
                    <User className="w-6 h-6 text-blue-500" />
                    <h4 className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                      Username
                    </h4>
                  </div>
                  <p className="text-xl font-bold text-gray-900 dark:text-gray-100 break-words">
                    {userInfo?.username || "N/A"}
                  </p>
                </div>
                <div className=" rounded-lg p-5 shadow-sm border border-gray-200 dark:border-gray-700 backdrop">
                  <div className="flex items-center gap-3 mb-2">
                    <Group className="w-6 h-6 text-blue-500" />
                    <h4 className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                      Organisasi
                    </h4>
                  </div>
                  <p className="text-xl font-bold text-gray-900 dark:text-gray-100 break-words">
                    {myOrg?.organizationName || "N/A"}
                  </p>
                </div>

                {/* Role Card */}
                <div className="backdrop dark:bg-gray-700 rounded-lg p-5 shadow-sm border  dark:border-gray-700">
                  <div className="flex items-center gap-3 mb-2">
                    <KeyRound className="w-6 h-6 text-purple-500" />
                    <h4 className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                      AD Description
                    </h4>
                  </div>
                  <p className="text-xl font-bold text-gray-900 dark:text-gray-100 capitalize">
                    {userInfo?.description || "N/A"}
                  </p>
                </div>
                {/* Authenticator CARD */}
                <div className="backdrop dark:bg-gray-700 rounded-lg p-5 shadow-sm border  dark:border-gray-700">
                  <div className="flex items-center gap-3 mb-2">
                    <QrCode className="w-6 h-6 text-indigo-500" />
                    <h4 className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                      {_2faIsVerified?.success
                        ? "2FA Activated"
                        : "2FA is not activated yet"}
                    </h4>
                  </div>

                  <button
                    onClick={() => {
                      if (_2faIsVerified?.success) {
                        const confirm = window.confirm(
                          "Are you sure to deactivate the 2fa authenticator"
                        );
                        if (confirm) {
                          handleDeactivate2fa();
                        }
                      } else {
                        document.getElementById("modal-2fa")?.showModal();
                      }
                    }}
                    className={`btn  text-xl font-bold text-gray-900 dark:text-gray-100 capitalize rounded-lg ${
                      _2faIsVerified?.success ? "bg-red-300" : "bg-green-300"
                    }`}
                  >
                    {_2faIsVerified?.success ? "Deactivate" : "Activate"}
                  </button>
                </div>

                {/* Update My Profile */}
                <div className="backdrop dark:bg-gray-700 rounded-lg p-5 shadow-sm border  dark:border-gray-700">
                  <div className="flex items-center gap-3 mb-2">
                    <Pencil className="w-6 h-6 text-indigo-500" />
                    <h4 className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                      Update My Profile
                    </h4>
                  </div>

                  <button
                    onClick={() => {
                      queryClient.refetchQueries(["userInfo", "getUserInfo"]);
                      document
                        .getElementById("ModalUpdateMyProfile")
                        ?.showModal();
                    }}
                    className="btn  text-xl border-none font-bold text-primary capitalize rounded-lg bg-white"
                  >
                    Update My Profile
                  </button>
                </div>

                {/* Whatsapp OTP activation CARD */}
                <div className="backdrop dark:bg-gray-700 rounded-lg p-5 shadow-sm border  dark:border-gray-700">
                  <div className="flex items-center gap-3 mb-2">
                    <IconBrandWhatsappFilled className="w-6 h-6 text-indigo-500" />
                    <h4 className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                      {userInfo?.whatsappOtpIsVerified
                        ? "Whatsapp OTP Layer is Activated"
                        : "Whatsapp OTP is not activated yet"}
                    </h4>
                  </div>

                  <button
                    onClick={() => {
                      if (userInfo?.whatsappOtpIsVerified) {
                        const confirm = window.confirm(
                          "Are you sure to deactivate the Whatsapp OTP Layer"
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
                    className={`btn  text-xl font-bold text-gray-900 dark:text-gray-100 capitalize rounded-lg ${
                      userInfo?.whatsappOtpIsVerified
                        ? "bg-red-300"
                        : "bg-green-300"
                    }`}
                  >
                    {userInfo?.whatsappOtpIsVerified
                      ? "Deactivate"
                      : "Activate"}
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
