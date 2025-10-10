import ApplicationSettingsApi from "@/api/applicationSettingApi";
import PengelolaSideBarMenu from "@/components/PengelolasSideBarMenu";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Settings2, Save } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import { getAllAccount } from "@/api/authApi";

const ApplicationPreference = () => {
  const queryClient = useQueryClient();
  const [days, setDays] = useState("");
  const [isDirty, setIsDirty] = useState(false);

  //SMD management email target
  const [smdManagementSearchKey, setSmdManagementSearchKey] = useState("");

  const [selectedUserForEmailTarget, setSelectedUserForEmailTarget] = useState(
    []
  );

  const { data: userList } = useQuery({
    queryKey: ["smd-management-email", smdManagementSearchKey],
    queryFn: async () => {
      const res = await getAllAccount({
        username: smdManagementSearchKey,
      });
      return res;
    },
    enabled: !!smdManagementSearchKey,
  });

  console.log(userList);

  // const {} = useMutation({
  //   mutationKey: [''],
  //   mutationFn: async () => {
  //      const res = await
  //   }
  // })

  // ambil data
  const { data: applicationSettingsData } = useQuery({
    queryKey: ["applicationSetting", "full"],
    queryFn: async () => {
      const res = await ApplicationSettingsApi.get();
      setDays(res?.data?.days);
      // Set selected users untuk SMDManagement dari data yang sudah tersimpan
      setSelectedUserForEmailTarget(res?.data?.SMDManagement || []);
      return res;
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

  const handleSelectUser = (selected) => {
    //periksa apakah punya email tidak
    if (!selected?.email || selected?.email == undefined) {
      return toast.error("Email user tersebut tidak ditemukan");
    }

    let newSelectedUsers;
    if (selectedUserForEmailTarget.some((user) => user._id === selected._id)) {
      newSelectedUsers = selectedUserForEmailTarget.filter(
        (user) => user._id !== selected._id
      );
    } else {
      newSelectedUsers = [...selectedUserForEmailTarget, selected];
    }

    setSelectedUserForEmailTarget(newSelectedUsers);
    setIsDirty(true);
  };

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

    // Validasi bahwa semua selected users memiliki email
    const usersWithoutEmail = selectedUserForEmailTarget.filter(
      (user) => !user.email
    );
    if (usersWithoutEmail.length > 0) {
      toast.error("Beberapa user yang dipilih tidak memiliki email");
      return;
    }

    updateSetting({
      days: daysNumber,
      SMDManagement: selectedUserForEmailTarget,
    });
  };

  return (
    <PengelolaSideBarMenu>
      <div className="mx-auto p-4 sm:p-6 lg:p-8 min-h-screen backdrop rounded-lg shadow-md">
        {/* Header Halaman */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-extrabold text-primary-content flex items-center gap-3">
            <Settings2 className="w-8 h-8 text-primary-content" />
            Application Preference{" "}
            <span className="text-sm text-clip">beta</span>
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
          <div className="form-control w-full max-w-xs border p-3 rounded-sm">
            <label className="label">
              <span className="label-text">
                Email Target For Today's Summary
              </span>
            </label>
            <input
              type="text"
              placeholder="Cari username"
              className="input w-full max-w-xs"
              onChange={(e) => setSmdManagementSearchKey(e.target.value)}
            />

            <div className="flex flex-col h-52 overflow-y-scroll ">
              {userList?.length > 0 &&
                userList?.map((user) => (
                  <div key={user?.No} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedUserForEmailTarget.some(
                        (selected) => selected._id === user._id
                      )}
                      onChange={() => handleSelectUser(user)}
                    />
                    <span>{user?.username}</span>
                    <span className="text-sm text-gray-500">
                      ({user?.email})
                    </span>
                  </div>
                ))}
            </div>

            {/* Display selected users */}
            {selectedUserForEmailTarget.length > 0 && (
              <div className="mt-4">
                <label className="label">
                  <span className="label-text font-semibold">
                    Selected Users:
                  </span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {selectedUserForEmailTarget.map((user) => (
                    <div key={user._id} className="badge badge-primary gap-1">
                      {user.username}
                      <button
                        type="button"
                        onClick={() => handleSelectUser(user)}
                        className="btn btn-xs btn-circle btn-ghost"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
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
                  setSelectedUserForEmailTarget(
                    applicationSettingsData?.data?.SMDManagement || []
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
