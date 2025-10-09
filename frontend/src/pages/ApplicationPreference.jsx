import ApplicationSettingsApi from "@/api/applicationSettingApi";
import PengelolaSideBarMenu from "@/components/PengelolasSideBarMenu";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Settings2, Save } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

const ApplicationPreference = () => {
  const queryClient = useQueryClient();
  const [days, setDays] = useState("");
  const [isDirty, setIsDirty] = useState(false);

  // ambil data
  const { data: applicationSettingsData } = useQuery({
    queryKey: ["applicationSetting", "full"],
    queryFn: async() => {
      const res = await ApplicationSettingsApi.get()
      setDays(res?.data?.days)
      return res
    },
  });


  // update data
  const { mutate: updateSetting, isPending } = useMutation({
    mutationFn: (data) => ApplicationSettingsApi.update(data),
    onSuccess: (res) => {
      toast.success(res?.data?.message || "Berhasil update");
      setIsDirty(false);
      // revalidate cache agar data terbaru tampil
      queryClient.invalidateQueries(["applicationSetting", "full"]);
    },
    onError: (err) =>
      toast.error(err?.response?.data?.message || "Gagal update"),
  });

  const handleDaysChange = (e) => {
    const value = e.target.value;
    setDays(value);
    setIsDirty(true);
  };

  const handleSave = () => {
    const daysNumber = parseInt(days);

    if (isNaN(daysNumber) || daysNumber < 1) {
      toast.error("Days harus berupa angka positif");
      return;
    }

    updateSetting({ days: daysNumber });
  };

  return (
    <PengelolaSideBarMenu>
      <div className="mx-auto p-4 sm:p-6 lg:p-8 min-h-screen backdrop rounded-lg shadow-md">
        {/* Header Halaman */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-extrabold text-primary-content flex items-center gap-3">
            <Settings2 className="w-8 h-8 text-primary-content" />
            Application Preference
          </h1>
        </div>
        <div className="space-y-4">
          <div className="form-control w-full max-w-xs">
            <label className="label">
              <span className="label-text">Days</span>
            </label>
            <input
              type="number"
              min="1"
              value={days}
              onChange={handleDaysChange}
              placeholder="Masukkan jumlah hari"
              className="input input-bordered w-full max-w-xs"
            />
            <label className="label">
              <span className="label-text-alt">
                Ini untuk menentukan kapan kunjungan pada customer yang sama
                oleh satu akun (ex: 28 hari = si A tidak bisa mengunjungi toko R
                lagi karena sudah pernah tapi si B bisa)
              </span>
            </label>
          </div>

          {/* Save Button */}
          <div className="flex gap-2">
            <button
              onClick={handleSave}
              disabled={!isDirty || isPending}
              className={`btn btn-primary ${isPending ? "loading" : ""}`}
            >
              {isPending ? (
                "Menyimpan..."
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Simpan
                </>
              )}
            </button>

            {isDirty && (
              <button
                onClick={() => {
                  setDays(
                    applicationSettingsData?.data?.days?.toString() ?? ""
                  );
                  setIsDirty(false);
                }}
                className="btn btn-outline"
              >
                Batal
              </button>
            )}
          </div>
        </div>
      </div>
    </PengelolaSideBarMenu>
  );
};

export default ApplicationPreference;
