import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { loginApp, loginLdap } from "@/api/authApi";
import toast from "react-hot-toast";
import { useNavigate } from "react-router";
import { useUserInfo } from "@/store";
import { APP_NAME, siteKeyCloudflare, NODE_ENV } from "@/api/constant";
import { LogIn, Search } from "lucide-react";
import OrgApi from "@/api/orgApi";
import TurnstileCaptcha from "@/components/TurnstileCaptcha";

export default function Login({ className, ...props }) {
  const [username, setUsername] = useState(`csi`);
  const [password, setPassword] = useState("caturPOSv1");
  const [isVerifying, setIsVerifying] = useState(false);
  const [selectedOrg, setSelectedOrg] = useState({
    organizationName: "CATUR SUKSES INTERNASIONAL",
    _id: "687f046738e38024ff0751fc",
  });
  const [search, setSearch] = useState("*");
  const [authMethod, setAuthMethod] = useState("app"); //ldap
  const [captchaToken, setCaptchaToken] = useState("");

  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: searchResult } = useQuery({
    queryKey: ["orgs", search],
    queryFn: async () => {
      const res = await OrgApi.getAllOrg(search); // search dikirim
      return res.data; // ini adalah array langsung
    },
    enabled: !!search,
  });

  // Zustand
  const { setUserInfo } = useUserInfo();

  const { mutateAsync: handleLoginLdap, isPending } = useMutation({
    mutationFn: async () => {
      const res = await loginLdap({
        username,
        password,
        selectedOrg,
        captchaToken,
      });
      return res; // ✅ Return full response untuk konsistensi
    },
    retryDelay: 1000,
    mutationKey: ["userInfo"],
    onSuccess: async (res) => {
      setUserInfo(res?.data?.data);

      // Mode-based token handling
      if (NODE_ENV === "production") {
        console.log(
          "🌐 Production mode: Token akan dikelola oleh cookie backend"
        );
        // Tidak perlu menyimpan ke localStorage, backend sudah handle cookie
      } else if (NODE_ENV === "mobile" || NODE_ENV === "development") {
        // Simpan token ke localStorage untuk mode mobile/development
        if (res?.data?.token) {
          console.log("🔍 DEBUG - Token ditemukan, mencoba menyimpan...");
          localStorage.setItem("authToken", res.data.token);
          console.log(
            "✅ Token disimpan ke localStorage:",
            res.data.token.substring(0, 20) + "..."
          );

          // Verifikasi bahwa token benar-benar tersimpan
          const savedToken = localStorage.getItem("authToken");
          console.log("🔍 Verifikasi localStorage:", {
            tokenExists: !!savedToken,
            tokenLength: savedToken ? savedToken.length : 0,
            tokenMatch: savedToken === res.data.token,
          });
        } else {
          console.log(
            "❌ Tidak ada token di response untuk disimpan ke localStorage"
          );
          console.log("Response structure:", res);
          console.log("Available keys in res:", Object.keys(res));
          console.log(
            "Available keys in res.data:",
            res.data ? Object.keys(res.data) : "res.data is null/undefined"
          );
        }
      }

      //Invalidate query untuk memperbarui data
      queryClient.invalidateQueries(["userInfo"]);
      navigate("/verify-otp-wa");
      // setTimeout(() => {
      //   navigate("/"); //emang sengaja ada 2 navigate karena sering gagal
      // }, 1000);
    },
    onError: (err) => {
      if (err.response.status === 403) {
        toast.error(
          err?.response?.data?.message ||
            "Login gagal. Periksa username dan password Anda."
        );
        // setTimeout(() => {
        //   window.location.reload();
        // }, 2000);
        return;
      }
      toast.error(
        err?.response?.data?.message ||
          "Login gagal. Periksa username dan password Anda."
      );
    },
  });

  const { mutateAsync: handleLoginApp, isPending: loadingAppLogin } =
    useMutation({
      mutationFn: async () => {
        const res = await loginApp({
          username,
          password,
          selectedOrg,
          captchaToken,
        });
        return res; // ✅ Return full response, bukan res.data
      },
      retryDelay: 1000,
      mutationKey: ["userInfo"],
      onSuccess: async (res) => {
        setUserInfo(res?.data.data);

        // Mode-based token handling
        if (NODE_ENV === "production") {
          console.log(
            "🌐 Production mode: Token akan dikelola oleh cookie backend"
          );
          // Tidak perlu menyimpan ke localStorage, backend sudah handle cookie
        } else if (NODE_ENV === "mobile" || NODE_ENV === "development") {
          // Simpan token ke localStorage untuk mode mobile/development
          if (res?.data?.token) {
            localStorage.setItem("authToken", res.data.token);
            console.log(
              "✅ Token disimpan ke localStorage:",
              res.data.token.substring(0, 20) + "..."
            );

            // Verifikasi bahwa token benar-benar tersimpan
            const savedToken = localStorage.getItem("authToken");
            console.log("🔍 Verifikasi localStorage:", {
              tokenExists: !!savedToken,
              tokenLength: savedToken ? savedToken.length : 0,
              tokenMatch: savedToken === res.data.token,
            });
          } else {
            console.log(
              "❌ Tidak ada token di response untuk disimpan ke localStorage"
            );
          }
        }

        //Invalidate query untuk memperbarui data
        queryClient.invalidateQueries(["userInfo"]);

        navigate("/verify-otp-wa?selectedOrg=" + selectedOrg._id);
        // setTimeout(() => {
        //   navigate("/"); //emang sengaja ada 2 navigate karena sering gagal
        // }, 1000);
      },
      onError: (err) => {
        if (err.response.status === 403) {
          toast.error(
            err?.response?.data?.message ||
              "Login gagal. Periksa username dan password Anda."
          );
          // setTimeout(() => {
          //   window.location.reload();
          // }, 2000);
          return;
        }
        toast.error(
          err?.response?.data?.message ||
            "Login gagal. Periksa username dan password Anda."
        );
      },
    });

  function loginGate() {
    if (!captchaToken && NODE_ENV === "production") {
      toast.error("Harap selesaikan CAPTCHA terlebih dahulu.");
      return;
    }
    if (authMethod === "app") {
      handleLoginApp();
    } else {
      handleLoginLdap();
    }
  }

  return (
    <div
      className="flex min-h-screen items-center justify-center p-4 overflow-y-auto  max-md:py-20"
      {...props}
    >
      <div className="w-full max-w-4xl rounded-xl overflow-hidden shadow-2xl   backdrop">
        <div className="grid p-4 grid-cols-1 md:grid-cols-2">
          {/* Form Section */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loginGate();
            }}
            className=" md:p-12 space-y-4"
          >
            <div className="flex flex-col items-center text-center ">
              <h1 className="text-4xl font-extrabold text-primary dark:text-blue-400 mb-2">
                {APP_NAME}
              </h1>
              <p className="text-balance text-lg text-gray-700 dark:text-gray-300">
                Selamat datang! Silakan masuk untuk melanjutkan.
              </p>
              <p className="mt-3 px-4 py-1 text-sm bg-blue-100 text-primary dark:bg-blue-900 dark:text-blue-200 rounded-full font-medium">
                Gunakan Kredensial LDAP CSI Anda atau username:password yang
                diberikan IT
              </p>
            </div>

            <div className="max-w-md mx-auto p-6  rounded-xl shadow-md space-y-3">
              {/* Authentication Method Selection */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => {
                    setAuthMethod("app");
                  }}
                  type="button"
                  className={`rounded-lg px-4 py-2 transition-all duration-200 ${
                    authMethod === "app"
                      ? "bg-primary text-white shadow-lg transform -translate-y-0.5"
                      : "bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600"
                  }`}
                >
                  App <span className="max-md:hidden">Authentication</span>
                </button>
                <button
                  onClick={() => setAuthMethod("ldap")}
                  type="button"
                  className={` rounded-lg px-4 py-2 transition-all duration-200 ${
                    authMethod === "ldap"
                      ? "bg-primary text-white shadow-lg transform -translate-y-0.5"
                      : "bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600"
                  }`}
                >
                  LDAP <span className="max-md:hidden">Authentication</span>
                </button>
              </div>

              {/* Username Input */}
              <div className="space-y-2">
                <label
                  htmlFor="username"
                  className="block text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  Username <span className="text-gray-300">atau</span> Nomor
                  telepon anda
                </label>
                <input
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  type="text"
                  placeholder="No Hp/ Username"
                  required
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 shadow-sm"
                  disabled={isPending || isVerifying}
                />
                <p className="text-sm font-light text-gray-200">
                  format no hp : (format: 08123 menajadi 628123..)
                </p>
              </div>

              {/* Password Input */}
              <div className="space-y-2">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  placeholder="Enter your password"
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 shadow-sm"
                  disabled={isPending || isVerifying || loadingAppLogin}
                />
              </div>

              {/* Organization Search */}
              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Search Organization
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 shadow-sm pr-10"
                    placeholder="Example: PT Inovasi Teknologi"
                  />
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                    <Search className="text-gray-400" />
                  </div>
                </div>

                {/* Search Results */}
                {searchResult?.length > 0 ? (
                  <ul className="border border-gray-200 dark:border-gray-700 rounded-lg mt-2 overflow-y-auto max-h-40 divide-y divide-gray-200 dark:divide-gray-700 shadow-inner">
                    {searchResult.map((org) => (
                      <li
                        key={org._id}
                        onClick={() => {
                          setSelectedOrg(org);
                          setSearch(org.organizationName);
                        }}
                        className={`p-3 hover:bg-blue-50 dark:hover:bg-blue-900 cursor-pointer transition-all duration-150 ${
                          selectedOrg?._id === org._id
                            ? "bg-blue-50 dark:bg-blue-800"
                            : ""
                        }`}
                      >
                        <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
                          {org.organizationName}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          ID: {org._id}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  search && (
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 text-center">
                      Organization not found. Try another name or register a new
                      one.
                    </p>
                  )
                )}
              </div>
            </div>

            {NODE_ENV == "production" && (
              <div className="w-full justify-center flex">
                <TurnstileCaptcha
                  siteKey={siteKeyCloudflare} // atau bisa hardcode dulu
                  onVerify={(token) => setCaptchaToken(token)}
                />
              </div>
            )}

            <button
              type="submit"
              className={`
                  btn bg-primary text-primary-content w-full  hover:bg-secondary border-none
                  ${
                    isPending || isVerifying || loadingAppLogin
                      ? "opacity-70 cursor-not-allowed"
                      : ""
                  }
                `}
              disabled={isPending || isVerifying || loadingAppLogin}
            >
              {isPending || isVerifying || loadingAppLogin ? (
                <>
                  <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></span>
                  {isVerifying ? "Memverifikasi..." : "Memproses..."}
                </>
              ) : (
                <>
                  <LogIn className="w-5 h-5" /> Login
                </>
              )}
            </button>

            {/* <div className="text-right">
              <a
                href="/register"
                className="text-sm text-primary dark:text-blue-400 underline-offset-2 hover:underline transition-colors duration-200"
              >
                Registrasi (Validasi Akun baru)
              </a>
            </div> */}
          </form>

          {/* Image Section */}
          <div className="relative hidden md:flex items-center justify-center bg-blue-50 dark:bg-gray-900 p-6">
            {!(isPending || isVerifying) ? (
              <img
                src="/csi-logo.png" // Pastikan path ini benar
                alt="CSI Logo"
                className="max-w-[80%] max-h-[80%] object-contain" // Lebih responsif dan terpusat
              />
            ) : (
              <span className="animate-spin h-16 w-16 border-4 border-blue-500 border-t-transparent rounded-full"></span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
