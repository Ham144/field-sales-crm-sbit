import { IntegrationAPI } from "@/api/integrationApi";
import ModalConfirmation from "@/components/ModalConfirmation";
import { useUserInfo } from "@/store";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useRef, useState } from "react";
import { toast } from "sonner";

const DeveloperPage = () => {
  const [formData, setFormData] = useState({
    projectName: "",
    appSource: ""
  })
  const [generatedIntegration, setGeneratedIntegration] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)
  const successDialogRef = useRef(null)
  const queryClient = useQueryClient()

  const { userInfo } = useUserInfo();

  const { data: apiKeys, isLoading: pendingApiKeys } = useQuery({
    queryKey: ["apiKeys"],
    queryFn: IntegrationAPI.list,
    enabled: userInfo?.description === "IT",
  });


  const { mutateAsync: handleGenerateKey } = useMutation({
    mutationKey: ["apiKeys"],
    mutationFn: async () => {
      return await IntegrationAPI.generate(formData)
    },
    onSuccess: async (response) => {
      setGeneratedIntegration(response?.data)
      setFormData({
        projectName: "",
        appSource: ""
      })
      queryClient.invalidateQueries({ queryKey: ["apiKeys"] })
      successDialogRef.current?.showModal()

    },
    onError: async (er) => {
      toast.error(er.response?.data?.message)
    }
  });

  const {mutateAsync:handleDeleteIntegration} = useMutation({
    mutationKey: ['apiKeys'],
    mutationFn: async (id) => await IntegrationAPI.delete(id),
    onSuccess: async () => {
      toast.success("API key berhasil dihapus")
      setPendingDelete(null)
      queryClient.invalidateQueries({ queryKey: ["apiKeys"] })
      document.getElementById("modal_confirmation")?.close()
    },
    onError: async (er) => {
      toast.error(er.message)
    }
  })

  return (
    <div className="min-h-screen bg-base-200">
      <div className="container mx-auto px-4 py-12 max-w-6xl">

        {/* Header Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl text-primary font-extrabold tracking-tight mb-3">
            Developer Portal
          </h1>
          <p className="text-lg opacity-70 max-w-md mx-auto">
            Manage your API credentials securely and integrate seamless documentation.
          </p>
        </div>

        {/* Main Card */}
        <div className="card bg-base-100 shadow-xl border border-base-300">
          <div className="card-body p-6 md:p-8">
            <h2 className="card-title text-2xl font-bold mb-6 text-base-content">
              API Key Management
            </h2>

            {/* Form Generation Section */}
            <div className="bg-base-200 p-6 rounded-xl mb-8 border border-base-300">
              <div className="flex flex-col md:flex-row gap-6 items-end">
                <div className="flex-grow w-full space-y-4">
                  {/* Input 1: Project Name */}
                  <div className="form-control w-full">
                    <label className="label py-1">
                      <span className="label-text font-semibold">Project Name</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., My first project"
                      className="input input-bordered w-full bg-base-100 focus:input-primary"
                      value={formData.projectName}
                      onChange={(e) => setFormData((prev) => ({
                        ...prev,
                        projectName: e.target.value
                      }))}
                    />
                  </div>

                  {/* Input 2: App Source */}
                  <div className="form-control w-full">
                    <label className="label py-1">
                      <span className="label-text font-semibold">Application Source Identification</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., first-project (Digunakan untuk identifikasi sumber)"
                      className="input input-bordered w-full bg-base-100 focus:input-primary"
                      value={formData.appSource}
                      onChange={(e) => setFormData((prev) => ({
                        ...prev,
                        appSource: e.target.value
                      }))}
                    />
                  </div>
                </div>

                {/* Action Button */}
                <button
                  type="button"
                  disabled={!formData.projectName || !formData.appSource}
                  className="btn btn-primary w-full md:w-auto md:px-8 h-[3rem]"
                  onClick={handleGenerateKey}
                >
                  Generate Key
                </button>
              </div>
            </div>

            {/* Table / Loader Section */}
            <div className="overflow-x-auto rounded-xl border border-base-300">
              {pendingApiKeys ? (
                <div className="flex flex-col justify-center items-center py-12 gap-3">
                  <span className="loading loading-spinner loading-lg text-primary"></span>
                  <p className="text-sm opacity-60">Memuat data API Key...</p>
                </div>
              ) : apiKeys?.data?.length > 0 ? (
                <table className="table table-zebra w-full">
                  <thead className="bg-base-200 text-sm">
                    <tr>
                      <th>Project Name</th>
                      <th>Created At</th>
                      <th>Expired At</th>
                      <th>App Source</th>
                      <th>Status</th>
                      <th className="text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {apiKeys.data.map((key) => (
                      <tr key={key._id} className="hover">
                        <td className="font-medium">{key.projectName}</td>
                        <td>{new Date(key.createdAt).toLocaleDateString('id-ID')}</td>
                        <td>{key.expiredAt ? new Date(key.expiredAt).toLocaleDateString('id-ID') : '-'}</td>
                        <td>{key.appSource || '-'}</td>
                        <td>
                          <span className={`badge badge-sm font-semibold capitalize ${
                            key.status === "active" ? "badge-success gap-1 text-white" : "badge-error gap-1 text-white"
                          }`}>
                            {key.status}
                          </span>
                        </td>
                        <td className="text-center">
                          <button
                            className="btn btn-xs btn-error btn-outline hover:text-white"
                            onClick={async () => {
                              setPendingDelete(key);
                              document.getElementById("modal_confirmation")?.showModal();
                            }}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="text-center py-12 bg-base-200/50 rounded-xl">
                  <p className="text-base-content/60 font-medium">Belum ada API Key yang terdaftar.</p>
                  <p className="text-xs opacity-50 mt-1">Isi formulir di atas untuk membuat kredensial baru.</p>
                </div>
              )}
            </div>

            {/* Security Alert Footer */}
            <div className="mt-8 alert alert-warning bg-warning/10 border-warning text-warning-content p-4 rounded-xl flex items-start gap-3">
              <span className="text-xl mt-0.5">⚠️</span>
              <div>
                <h4 className="font-bold text-sm">Catatan Keamanan Penting:</h4>
                <ul className="list-disc pl-5 text-xs space-y-1 mt-1 opacity-90">
                  <li>Amankan API Key Anda dan jangan pernah mengeksposnya pada kode sisi klien (client-side script).</li>
                  <li>Lakukan regenerasi atau rotasi kunci API Anda secara berkala demi keamanan sistem.</li>
                  <li>Gunakan kredensial kunci yang berbeda untuk lingkungan pengembangan (Development) dan produksi (Production).</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Success Modal */}
      <dialog
        ref={successDialogRef}
        className="modal modal-bottom sm:modal-middle"
        onClose={() => setGeneratedIntegration(null)}
      >
        <div className="modal-box border border-base-300 shadow-2xl">
          <h3 className="font-bold text-xl text-success flex items-center gap-2 mb-2">
            ✅ API Key Berhasil Dibuat!
          </h3>
          <div className="py-3 space-y-3">
            <p className="text-sm">
              <span className="opacity-60 block text-xs uppercase font-semibold">Nama Projek:</span>
              <span className="font-bold text-base">{generatedIntegration?.projectName}</span>
            </p>
            <p className="text-sm">
              <span className="opacity-60 block text-xs uppercase font-semibold">App Source:</span>
              <span className="font-medium text-base">{generatedIntegration?.appSourceTxt ?? generatedIntegration?.appSource}</span>
            </p>
            {generatedIntegration?.expiredAt ? (
              <p className="text-sm">
                <span className="opacity-60 block text-xs uppercase font-semibold">Expired At:</span>
                <span className="font-medium text-base">
                  {new Date(generatedIntegration.expiredAt).toLocaleString("id-ID")}
                </span>
              </p>
            ) : null}
            <div className="form-control">
              <span className="opacity-60 block text-xs uppercase font-semibold mb-1">Kunci API Anda:</span>
              <div className="flex bg-base-200 p-3 rounded-lg border border-base-300 select-all font-mono text-sm break-all">
                {generatedIntegration?.apiKey}
              </div>
            </div>
          </div>

          <div className="alert alert-error bg-error/10 border-error text-error-content text-xs p-3 rounded-lg my-2 flex items-start gap-2">
            <span className="text-base">⚠️</span>
            <span>
              <strong>Peringatan Penting:</strong> Anda hanya dapat melihat kunci ini sekali saja. Jangan membagikannya kepada siapa pun dan simpan segera di tempat yang aman.
            </span>
          </div>

          <div className="modal-action">
            <button
              type="button"
              className="btn btn-sm btn-ghost border border-base-300"
              onClick={() => {
                successDialogRef.current?.close()
                setGeneratedIntegration(null)
              }}
            >
              Tutup & Selesai
            </button>
          </div>
        </div>
      </dialog>
      <ModalConfirmation
      message={pendingDelete ? `Hapus API key untuk project "${pendingDelete.projectName}"?` : "Lanjutkan penghapusan API key ini?"}
      onCancel={() => {
        setPendingDelete(null)
        document.getElementById("modal_confirmation")?.close()
       }}
      onConfirm={async () => {
        if (!pendingDelete?._id) return
        await handleDeleteIntegration(pendingDelete._id)
      }}
      title={"Konfirmasi Hapus"}
       />
    </div>
  );

};

export default DeveloperPage;
