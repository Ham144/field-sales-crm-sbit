import React, { useEffect, useState } from "react";
import { APP_NAME, NODE_ENV, siteKeyCloudflare } from "@/api/constant";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { loginApp, loginLdap, getUserInfo } from "@/api/authApi";
import { toast } from "sonner";
import OrgApi from "@/api/orgApi";
import { useUserInfo } from "@/store";
import { useNavigate } from "react-router";
import TurnstileCaptcha from "@/components/TurnstileCaptcha";

export default function SignupFormDemo() {
  const [body, setBody] = useState({
    username: "yafizham",
    password: "Catur2025!",
  });
  const [selectedOrg, setSelectedOrg] = useState({
    organizationName: "CATUR SUKSES INTERNASIONAL",
    _id: "688828ded953f48ff0fa7cba",
  });
  const [captchaToken, setCaptchaToken] = useState("");

  const { setUserInfo } = useUserInfo();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [search, setSearch] = useState("*");
  const { data: orgList } = useQuery({
    queryKey: ["org", search],
    queryFn: () => OrgApi.getAllOrg(search),
  });

  const { data: userInfo } = useQuery({
    queryKey: ["userInfo"],
    queryFn: async () => await getUserInfo(),
  });

  const { mutateAsync: handleLoginLdap, isPending: isLoginLdapPending } =
    useMutation({
      mutationFn: async () => {
        if (!captchaToken && NODE_ENV === "production") {
          toast.error("Harap pecahkan CAPTCHA terlebih dahulu.");
          return;
        }
        const res = await loginLdap({
          username: body.username,
          password: body.password,
          selectedOrg,
          captchaToken,
        });
        return res.data;
      },
      retryDelay: 1000,
      mutationKey: ["userInfo"],
      onSuccess: async (res) => {
        // Prioritaskan 2FA
        if (res?.twoFARequired && res?.pendingToken) {
          sessionStorage.setItem("pending2faToken", res.pendingToken);
          navigate("/2fa/verification");
          return;
        }
        // Jika WhatsApp OTP layer aktif dan token pending tersedia, arahkan ke verify-otp-wa
        if (res?.whatsappOtpIsVerified && res?.pendingToken) {
          sessionStorage.setItem("pendingWhatsappToken", res.pendingToken);
          navigate("/verify-otp-wa");
          return;
        }

        if (res?.data) {
          setUserInfo(res.data);
          queryClient.invalidateQueries(["userInfo"]);
        }

        // navigate("/");
        // setTimeout(() => {
        //   navigate("/");
        // }, 1000);
      },
      onError: (err) => {
        if (err.response.status === 403) {
          //gagal turnstile
          setTimeout(() => {
            window.location.reload();
          }, 2000);
        }
        toast.error(
          err?.response?.data?.message ||
            "Login gagal. Periksa username dan password Anda."
        );
      },
    });

  const { mutateAsync: handleLoginApp, isPending: isLoginAppPending } =
    useMutation({
      mutationFn: async () => {
        if (!captchaToken && NODE_ENV === "production") {
          toast.error("Harap pecahkan CAPTCHA terlebih dahulu.");
          return;
        }
        const res = await loginApp({
          username: body.username,
          password: body.password,
          selectedOrg,
          captchaToken,
        });
        return res;
      },
      retryDelay: 1000,
      mutationKey: ["userInfo"],
      onSuccess: async (res) => {
        // Prioritaskan 2FA
        if (res?.twoFARequired && res?.pendingToken) {
          sessionStorage.setItem("pending2faToken", res.pendingToken);
          navigate("/2fa/verification");
          return;
        }
        // Jika WhatsApp OTP layer aktif dan token pending tersedia, arahkan ke verify-otp-wa
        if (res?.whatsappOtpIsVerified && res?.pendingToken) {
          sessionStorage.setItem("pendingWhatsappToken", res.pendingToken);
          navigate("/verify-otp-wa");
          return;
        }

        if (res?.data) {
          setUserInfo(res.data);
          queryClient.invalidateQueries(["userInfo"]);
        }

        navigate("/");
        setTimeout(() => {
          navigate("/");
        }, 1000);
      },
      onError: (err) => {
        if (err.response.status === 403) {
          //gagal turnstile
          setTimeout(() => {
            window.location.reload();
          }, 2000);
        }
        toast.error(
          err?.response?.data?.message ||
            "Login gagal. Periksa username dan password Anda."
        );
      },
    });

  // Redirect jika user sudah login
  useEffect(() => {
    if (userInfo) {
      toast.success("Anda sudah login, mengalihkan...");
      navigate("/");
    }
  }, [userInfo, navigate]);

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl bg-gradient-to-br from-white to-blue-50 px-8 py-3 shadow-2xl dark:from-gray-900 dark:to-blue-950 border border-blue-200 dark:border-blue-800">
      {/* Logo Section */}
      <div className="mb-8 text-center">
        <div className="relative mx-auto mb-6 md:w-44 w-20">
          <img
            src="/csi-logo.png"
            alt="CSI Logo"
            className="object-contain drop-shadow-lg"
            style={{
              borderRadius: "5%",
            }}
          />
          {/* Decorative elements */}
          <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-400 rounded-full blur-sm"></div>
          <div className="absolute -bottom-1 -left-1 w-4 h-4 bg-orange-400 rounded-full blur-sm"></div>
        </div>

        <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent dark:from-blue-400 dark:to-blue-300 absolute translate-y-[-150px] translate-x-[-30px]">
          {NODE_ENV === "development" && (
            <span className="ml-2 text-xs bg-orange-100 text-orange-600 px-2 py-1 rounded-full dark:bg-orange-900 dark:text-orange-300">
              (DEV)
            </span>
          )}
        </h2>
      </div>

      {/* Login Form */}
      <div className="space-y-6">
        {/* Username Field */}
        <div className="group">
          <label
            htmlFor="username"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
          >
            <div className="flex items-center gap-2">
              <svg
                className="w-4 h-4 text-blue-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
              Username
            </div>
          </label>
          <input
            onChange={(e) => setBody({ ...body, username: e.target.value })}
            id="username"
            placeholder="Masukkan username"
            type="text"
            value={body.username}
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none transition-all duration-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:focus:ring-blue-400"
          />
        </div>

        {/* Password Field */}
        <div className="group">
          <label
            htmlFor="password"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
          >
            <div className="flex items-center gap-2">
              <svg
                className="w-4 h-4 text-blue-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
              Password
            </div>
          </label>
          <input
            onChange={(e) => setBody({ ...body, password: e.target.value })}
            id="password"
            placeholder="••••••••"
            type="password"
            value={body.password}
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none transition-all duration-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:focus:ring-blue-400"
          />
        </div>

        {/* Organization Selection */}
        <div className="group">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <div className="flex items-center gap-2">
              <svg
                className="w-4 h-4 text-blue-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                />
              </svg>
              Pilih Organisasi
            </div>
          </label>

          <div className="max-h-40 flex flex-col rounded-xl">
            {orgList?.data?.length > 0 ? (
              <ul className="border border-gray-200 dark:border-gray-600 rounded-xl mt-2 overflow-y-auto max-h-40 divide-y divide-gray-100 dark:divide-gray-700 shadow-inner bg-white dark:bg-gray-800">
                {orgList?.data.map((org) => (
                  <li
                    key={org._id}
                    onClick={() => {
                      setSelectedOrg(org);
                      setSearch(org.organizationName);
                    }}
                    className={`p-4 cursor-pointer transition-all duration-200 ${
                      selectedOrg?._id === org._id
                        ? "bg-blue-50 border-l-4 border-l-blue-500 dark:bg-blue-900/20"
                        : "hover:bg-gray-50 dark:hover:bg-gray-700"
                    }`}
                  >
                    <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      {org.organizationName}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      ID: {org._id}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              search && (
                <div className="text-center py-4 border border-gray-200 dark:border-gray-600 rounded-xl bg-gray-50 dark:bg-gray-800">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Organisasi tidak ditemukan
                  </p>
                </div>
              )
            )}
          </div>
        </div>

        {/* Captcha */}
        {NODE_ENV == "production" && (
          <div className="my-6 flex justify-center">
            <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-600 shadow-sm">
              <TurnstileCaptcha
                onVerify={(token) => {
                  if (!token) {
                    window.location.reload();
                  }
                  setCaptchaToken(token);
                }}
                siteKey={siteKeyCloudflare}
              />
            </div>
          </div>
        )}

        {/* Divider */}
        <div className="relative my-8">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-300 dark:border-gray-600"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-2 bg-white dark:bg-gray-900 text-gray-500">
              Metode Login
            </span>
          </div>
        </div>

        {/* Login Buttons */}
        <div className="flex gap-3">
          <button
            onClick={() => handleLoginLdap()}
            disabled={isLoginLdapPending || isLoginAppPending}
            className="group/btn relative flex-1 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-blue-800 font-medium text-white shadow-lg hover:shadow-xl transition-all duration-200 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed overflow-hidden"
            type="button"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -skew-x-12 transform translate-x-[-100%] group-hover/btn:translate-x-[100%] transition-transform duration-1000"></div>
            <span className="relative flex gap-x-2 justify-center items-center">
              {isLoginLdapPending ? (
                <span className="loading loading-spinner loading-sm"></span>
              ) : (
                <>Masuk (AD)</>
              )}
            </span>
          </button>

          <button
            onClick={handleLoginApp}
            disabled={isLoginLdapPending || isLoginAppPending}
            className="group/btn relative flex-1 h-12 rounded-xl bg-gradient-to-br from-gray-700 to-gray-900 font-medium text-white shadow-lg hover:shadow-xl transition-all duration-200 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed overflow-hidden"
            type="button"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -skew-x-12 transform translate-x-[-100%] group-hover/btn:translate-x-[100%] transition-transform duration-1000"></div>
            <span className="relative flex gap-x-2 justify-center items-center">
              {isLoginAppPending ? (
                <span className="loading loading-spinner loading-sm"></span>
              ) : (
                <>Masuk (App)</>
              )}
            </span>
          </button>
        </div>
        <p className="mt-3 text-sm text-gray-600 dark:text-gray-400 max-w-sm mx-auto leading-relaxed">
          Masuk menggunakan akun Active Directory anda atau credential app yang
          diberikan dari organisasi anda
        </p>
      </div>
    </div>
  );
}
