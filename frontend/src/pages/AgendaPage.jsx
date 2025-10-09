import { useState, useEffect, useRef } from "react";
import {
  Plus,
  RefreshCw,
  X,
  Edit,
  Trash2,
  Trash,
  Pencil,
  PencilIcon,
  TrashIcon,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";
import { toast, Toaster } from "sonner";
import { getAllAccount } from "@/api/authApi";
import { useUserInfo } from "@/store";

export default function AgendaPage() {
  const [searchKey, setSearchKey] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedAgenda, setSelectedAgenda] = useState(null);
  const [formData, setFormData] = useState({
    highlight: "",
    tanggal: "",
    assignedBy: "",
    assignedFor: [],
    productTawaran: [{ No: "", Brand: "", Description: "", targetQty: 1 }],
    productWajib: [{ No: "", Brand: "", Description: "", targetQty: 1 }],
    todo: [{ task: "", done: false }],
    note: "",
    attachments: [],
  });
  const [assignedForSearch, setAssignedForSearch] = useState("");
  const [showAssignedForDropdown, setShowAssignedForDropdown] = useState(false);
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const dropdownRef = useRef(null);
  const customerDropdownRef = useRef(null);

  const [productSearchKey, setProductSearchKey] = useState("");

  const [showProductDropdown, setShowProductDropdown] = useState(false);

  const productDropdownRef = useRef(null);

  const { userInfo } = useUserInfo();

  const queryClient = useQueryClient();
  const { data: agendaList, isPending: isPendingAgenda } = useQuery({
    queryKey: ["agenda", searchKey],
    queryFn: async () => {
      const res = await axiosInstance.get("/api/agenda/list", {
        params: {
          searchKey,
        },
      });
      return res.data;
    },
  });

  const { data: smdList } = useQuery({
    queryKey: ["users"],
    queryFn: getAllAccount,
    enabled: !!userInfo,
  });

  const { data: productList, isPending: isLoadingProducts } = useQuery({
    queryKey: ["product", productSearchKey],
    queryFn: async () => {
      const res = await axiosInstance.get("/api/product/list", {
        params: { searchKey: productSearchKey, limit: 20 },
      });
      return res.data;
    },
    // enabled: !!showProductDropdown,
  });

  const { mutateAsync: handleCreate, isPending: isCreating } = useMutation({
    mutationKey: ["agenda"],
    mutationFn: async (data) =>
      await axiosInstance.post("/api/agenda/create", data),
    onSuccess: async () => {
      queryClient.invalidateQueries(["agenda"]);
      setShowCreateModal(false);
      toast.success("Agenda berhasil dibuat");
    },
    onError: (err) => {
      const error = err?.response?.data?.message || "Gagal menambahkan agenda";
      toast.error(error);
    },
  });

  const { mutateAsync: handleDelete } = useMutation({
    mutationKey: ["agenda"],
    mutationFn: async () =>
      await axiosInstance.delete(`/api/agenda/delete/${selectedAgenda._id}`),
    onSuccess: () => {
      queryClient.invalidateQueries(["agenda"]);
    },
    onError: (err) => {
      const error = err?.response?.data?.message || "Gagal menghapus todo";
      toast.error(error);
    },
  });

  const { mutateAsync: handleUpdate, isPending: isUpdating } = useMutation({
    mutationKey: ["agenda"],
    mutationFn: async ({ agendaId, data }) =>
      await axiosInstance.put(`/api/agenda/update/${agendaId}`, data),
    onSuccess: async () => {
      queryClient.invalidateQueries(["agenda"]);
      setShowEditModal(false);
      setSelectedAgenda(null);
      toast.success("Agenda berhasil diperbarui");
    },
    onError: (err) => {
      const error = err?.response?.data?.message || "Gagal memperbarui agenda";
      toast.error(error);
    },
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...formData,
      assignedBy: formData.assignedBy || userInfo?._id,
      // ensure min targetQty >= 1
      productTawaran: (formData.productTawaran || []).map((p) => ({
        ...p,
        targetQty: Math.max(1, Number(p.targetQty) || 1),
      })),
      productWajib: (formData.productWajib || []).map((p) => ({
        ...p,
        targetQty: Math.max(1, Number(p.targetQty) || 1),
      })),
    };

    if (showEditModal && selectedAgenda) {
      // Mode edit
      await handleUpdate({ agendaId: selectedAgenda._id, data: payload });
    } else {
      // Mode create
      await handleCreate(payload);
    }
  };

  const addProductTawaran = () => {
    setFormData((prev) => ({
      ...prev,
      productTawaran: [
        ...prev.productTawaran,
        { No: "", Brand: "", Description: "", targetQty: 1 },
      ],
    }));
  };

  const removeProductTawaran = (index) => {
    setFormData((prev) => ({
      ...prev,
      productTawaran: prev.productTawaran.filter((_, i) => i !== index),
    }));
  };

  const addProductWajib = () => {
    setFormData((prev) => ({
      ...prev,
      productWajib: [
        ...prev.productWajib,
        { No: "", Brand: "", Description: "", targetQty: 1 },
      ],
    }));
  };

  const removeProductWajib = (index) => {
    setFormData((prev) => ({
      ...prev,
      productWajib: prev.productWajib.filter((_, i) => i !== index),
    }));
  };

  const addTodo = () => {
    setFormData((prev) => ({
      ...prev,
      todo: [...prev.todo, { task: "", done: false }],
    }));
  };

  const removeTodo = (index) => {
    setFormData((prev) => ({
      ...prev,
      todo: prev.todo.filter((_, i) => i !== index),
    }));
  };

  const addAssignedFor = (userId) => {
    if (!formData.assignedFor.includes(userId)) {
      setFormData((prev) => ({
        ...prev,
        assignedFor: [...prev.assignedFor, userId],
      }));
    }
    setAssignedForSearch("");
    setShowAssignedForDropdown(false);
  };

  const removeAssignedFor = (userId) => {
    setFormData((prev) => ({
      ...prev,
      assignedFor: prev.assignedFor.filter((id) => id !== userId),
    }));
  };

  const getSelectedUsers = () => {
    return (
      smdList?.data?.filter((user) =>
        formData.assignedFor.includes(user._id)
      ) || []
    );
  };

  const getFilteredUsers = () => {
    if (!smdList?.data) return [];
    return smdList.data.filter(
      (user) =>
        user.username.toLowerCase().includes(assignedForSearch.toLowerCase()) &&
        !formData.assignedFor.includes(user._id)
    );
  };

  const handleFileUpload = (event) => {
    const files = Array.from(event.target.files);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const base64 = e.target.result;
        setFormData((prev) => ({
          ...prev,
          attachments: [
            ...prev.attachments,
            {
              name: file.name,
              type: file.type,
              size: file.size,
              data: base64,
            },
          ],
        }));
      };
      reader.readAsDataURL(file);
    });
  };

  const removeAttachment = (index) => {
    setFormData((prev) => ({
      ...prev,
      attachments: prev.attachments.filter((_, i) => i !== index),
    }));
  };

  // Reset form when modal closes
  useEffect(() => {
    if (!showCreateModal && !showEditModal) {
      setFormData({
        highlight: "",
        tanggal: "",
        assignedBy: "",
        assignedFor: [],
        productTawaran: [{ No: "", Brand: "", Description: "", targetQty: 1 }],
        productWajib: [{ No: "", Brand: "", Description: "", targetQty: 1 }],
        todo: [{ task: "", done: false }],
        note: "",
        attachments: [],
      });
      setAssignedForSearch("");
      setShowAssignedForDropdown(false);
      setShowCustomerDropdown(false);
      setSelectedAgenda(null);
    }
  }, [showCreateModal, showEditModal]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        showAssignedForDropdown &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setShowAssignedForDropdown(false);
      }
      if (
        showCustomerDropdown &&
        customerDropdownRef.current &&
        !customerDropdownRef.current.contains(event.target)
      ) {
        setShowCustomerDropdown(false);
      }
      if (
        showProductDropdown &&
        !event.target.closest('[data-product-dd="true"]') &&
        !event.target.closest(".product-dropdown-item")
      ) {
        setShowProductDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showAssignedForDropdown, showCustomerDropdown, showProductDropdown]);

  const [activeProduct, setActiveProduct] = useState(null); // { type: 'tawaran'|'wajib', index: number }

  const normalizedProducts = () => {
    // Support various shapes: array at root, at .data, or nested axios wrapper
    const payload = productList;
    if (!payload) return [];
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload.data)) return payload.data;
    if (payload.data && Array.isArray(payload.data.data))
      return payload.data.data;
    return [];
  };

  const formatProductLabel = (p) => {
    const code = p?.No || p?.no || p?.code || "";
    const desc =
      p?.Description ||
      p?.Description_2 ||
      p?.name ||
      p?.Name ||
      p?.productName ||
      "";
    return code && desc ? `${code} - ${desc}` : desc || code || "(tanpa nama)";
  };

  const selectProductForRow = (product) => {
    if (!activeProduct) return;
    const isTawaran = activeProduct.type === "tawaran";

    if (isTawaran) {
      const newItems = [...formData.productTawaran];
      newItems[activeProduct.index] = {
        ...newItems[activeProduct.index],
        No: product?.No,
        Brand: product?.Brand || "",
        Description: product?.Description,
      };
      setFormData((prev) => ({ ...prev, productTawaran: newItems }));
    } else {
      const newItems = [...formData.productWajib];
      newItems[activeProduct.index] = {
        ...newItems[activeProduct.index],
        No: product?.No,
        Brand: product?.Brand || "",
        Description: product?.Description,
      };
      setFormData((prev) => ({ ...prev, productWajib: newItems }));
    }

    setShowProductDropdown(false);
    setActiveProduct(null);
  };

  return (
    <div className="min-h-screen ">
      {/* Main Content */}
      <div className="backdrop p-6 max-w-6xl mx-auto border border-indigo-700/50 shadow-xl">
        <header className="flex flex-col md:flex-row items-center justify-between mb-8 gap-4">
          <button
            onClick={() => queryClient.invalidateQueries(["agenda"])}
            className="bg-indigo-700 hover:bg-indigo-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors duration-200"
          >
            <RefreshCw
              size={16}
              className={isPendingAgenda ? "animate-spin" : ""}
            />
            {isPendingAgenda ? "Loading..." : "Refresh"}
          </button>

          <div className="w-full md:max-w-md">
            <label className="block text-sm font-medium text-primary mb-1">
              Cari berdasarkan highlight
            </label>
            <input
              type="text"
              placeholder="Cari Agenda..."
              className="w-full px-4 py-2 rounded-lg bg-indigo-800/50 border border-indigo-600 text-white placeholder-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-400"
              value={searchKey}
              onChange={(e) => setSearchKey(e.target.value)}
            />
          </div>

          <button
            onClick={() => setShowCreateModal(true)}
            className=" bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg flex items-center gap-2"
          >
            <Plus size={18} />
            Buat Agenda
          </button>
        </header>

        {/* Agenda List */}
        {isPendingAgenda ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-400"></div>
          </div>
        ) : agendaList?.data?.length > 0 ? (
          <div className="grid gap-4">
            {agendaList.data.map((agenda) => (
              <div
                key={agenda._id}
                className="bg-primary rounded-xl p-5 border cursor-pointer border-indigo-700/30 hover:border-indigo-500/50 transition-all duration-300"
                onClick={() => {
                  setSelectedAgenda(agenda);
                  document.getElementById("agendaOptionModal").showModal();
                }}
              >
                <h4 className="text-xl font-bold text-indigo-100 mb-2">
                  {agenda.highlight}
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-indigo-200">
                  <div>
                    <p className="text-sm badge">
                      <span className="font-semibold  ">Tanggal:</span>{" "}
                      {new Intl.DateTimeFormat("id-ID", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      }).format(new Date(agenda.tanggal))}
                    </p>
                    <p className="text-sm">
                      <span className="font-semibold">Assigned By:</span>{" "}
                      {agenda.assignedBy.username}
                    </p>
                    <p className="text-sm">
                      <span className="font-semibold">Assigned For:</span>{" "}
                      {agenda.assignedFor
                        .map((user) => user.username)
                        .join(", ")}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm">
                      <span className="font-semibold">Product Tawaran:</span>{" "}
                      {agenda?.productTawaran
                        .map(
                          (product) => `${product.No} (${product.targetQty})`
                        )
                        .join(", ")}
                    </p>
                    <p className="text-sm">
                      <span className="font-semibold">Product Wajib:</span>{" "}
                      {agenda?.productWajib
                        .map(
                          (product) => `${product.No} (${product.targetQty})`
                        )
                        .join(", ")}
                    </p>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-indigo-700/30">
                  <p className="text-sm">
                    <span className="font-semibold">Todo:</span>{" "}
                    {agenda.todo.map((todo) => todo.task).join(", ")}
                  </p>
                  <p className="text-sm mt-2">
                    <span className="font-semibold">Note:</span> {agenda.note}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-indigo-900/20 rounded-xl border border-indigo-700/30">
            <p className="text-indigo-300">Tidak ada agenda ditemukan</p>
          </div>
        )}
      </div>

      {/* Create/Edit Agenda Modal */}
      {(showCreateModal || showEditModal) && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-b from-indigo-900 to-indigo-800 rounded-xl p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto border border-indigo-600 shadow-2xl">
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-indigo-700">
              <h3 className="font-bold text-2xl text-white">
                {showEditModal ? "Edit Agenda" : "Buat Agenda Baru (beta)"}
              </h3>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setSelectedAgenda(null);
                  setShowEditModal(false);
                }}
                className="text-indigo-300 hover:text-white rounded-full p-1 hover:bg-indigo-700 transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Customer Selection */}
              <div className="form-control">
                <label className="block text-sm font-medium text-indigo-200 mb-2">
                  Highlight
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Judul pendek saja untuk penamaan agenda"
                    className="w-full px-4 py-2 rounded-lg bg-indigo-800/50 border border-indigo-600 text-white placeholder-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    value={formData.highlight}
                    onChange={(e) => {
                      setFormData((prev) => ({
                        ...prev,
                        highlight: e.target.value,
                      }));
                    }}
                  />
                </div>
              </div>

              {/* Date */}
              <div className="form-control">
                <label className="block text-sm font-medium text-indigo-200 mb-2">
                  Tanggal
                </label>
                <input
                  type="date"
                  className="w-full px-4 py-2 rounded-lg bg-indigo-800/50 border border-indigo-600 text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  value={formData.tanggal}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      tanggal: e.target.value,
                    }))
                  }
                  required
                />
              </div>

              {/* Assigned For */}
              <div className="form-control">
                <label className="block text-sm font-medium text-indigo-200 mb-2">
                  Assigned For
                </label>

                {/* Selected Users */}
                {getSelectedUsers().length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {getSelectedUsers().map((user) => (
                      <div
                        key={user._id}
                        className="bg-indigo-700 text-indigo-100 px-3 py-1 rounded-full flex items-center gap-1"
                      >
                        {user.username}
                        <button
                          type="button"
                          onClick={() => removeAssignedFor(user._id)}
                          className="text-indigo-300 hover:text-white"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Search Input */}
                <div className="relative" ref={dropdownRef}>
                  <input
                    type="text"
                    placeholder="Cari user untuk assign..."
                    className="w-full px-4 py-2 rounded-lg bg-indigo-800/50 border border-indigo-600 text-white placeholder-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    value={assignedForSearch}
                    onChange={(e) => {
                      setAssignedForSearch(e.target.value);
                      setShowAssignedForDropdown(true);
                    }}
                    onFocus={() => setShowAssignedForDropdown(true)}
                  />

                  {/* Dropdown */}
                  {showAssignedForDropdown && (
                    <div className="absolute z-10 w-full mt-1 bg-indigo-800 border border-indigo-600 rounded-md shadow-lg max-h-48 overflow-y-auto">
                      {getFilteredUsers().length > 0 ? (
                        getFilteredUsers().map((user) => (
                          <div
                            key={user._id}
                            className="px-3 py-2 hover:bg-indigo-700 cursor-pointer flex items-center justify-between text-white"
                            onClick={() => addAssignedFor(user._id)}
                          >
                            <span>{user.username}</span>
                            <span className="text-xs text-indigo-300">
                              {user.email}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="px-3 py-2 text-indigo-300 text-sm">
                          {assignedForSearch
                            ? "Tidak ada user ditemukan"
                            : "Ketik untuk mencari user"}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Product Tawaran */}
              <div className="form-control">
                <label className="block text-sm font-medium text-indigo-200 mb-2">
                  Produk Tawaran
                </label>
                {formData.productTawaran.map((item, index) => (
                  <div
                    key={index}
                    className="mb-3 flex flex-col sm:flex-row gap-2"
                  >
                    <div className="relative flex-1" ref={productDropdownRef}>
                      <input
                        type="text"
                        placeholder="Cari / pilih produk (kode atau nama)"
                        className="w-full px-4 py-2 rounded-lg bg-indigo-800/50 border border-indigo-600 text-white placeholder-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                        value={item.No || ""}
                        onFocus={() => {
                          setActiveProduct({ type: "tawaran", index });
                          setProductSearchKey(String(item.No || ""));
                          setShowProductDropdown(true);
                        }}
                        onChange={(e) => {
                          const val = e.target.value;
                          const newProducts = [...formData.productTawaran];
                          newProducts[index].No = val;
                          setFormData((prev) => ({
                            ...prev,
                            productTawaran: newProducts,
                          }));
                          setActiveProduct({ type: "tawaran", index });
                          setProductSearchKey(val);
                          setShowProductDropdown(true);
                        }}
                      />
                      {showProductDropdown &&
                        activeProduct?.type === "tawaran" &&
                        activeProduct.index === index && (
                          <div className="absolute z-20 w-full mt-1 bg-indigo-800 border border-indigo-600 rounded-md shadow-lg max-h-56 overflow-y-auto">
                            {isLoadingProducts ? (
                              <div className="px-3 py-2 text-sm text-indigo-300">
                                Memuat...
                              </div>
                            ) : normalizedProducts().length > 0 ? (
                              normalizedProducts().map((p, i) => (
                                <div
                                  key={i}
                                  className="px-3 py-2 hover:bg-indigo-700 cursor-pointer border-b border-indigo-700 text-white"
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    selectProductForRow(p);
                                  }}
                                >
                                  {formatProductLabel(p)}
                                </div>
                              ))
                            ) : (
                              <div className="px-3 py-2 text-sm text-indigo-300">
                                Tidak ada produk
                              </div>
                            )}
                          </div>
                        )}
                    </div>
                    <input
                      type="number"
                      placeholder="Target"
                      className="px-4 py-2 rounded-lg bg-indigo-800/50 border border-indigo-600 text-white placeholder-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-400 w-24"
                      value={item.targetQty}
                      onChange={(e) => {
                        const newProducts = [...formData.productTawaran];
                        const next = parseInt(e.target.value);
                        newProducts[index].targetQty = Math.max(
                          1,
                          isNaN(next) ? 1 : next
                        );
                        setFormData((prev) => ({
                          ...prev,
                          productTawaran: newProducts,
                        }));
                      }}
                      min={1}
                    />
                    <button
                      type="button"
                      onClick={() => removeProductTawaran(index)}
                      className="bg-rose-700 hover:bg-rose-600 text-white p-2 rounded-lg"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addProductTawaran}
                  className="bg-indigo-700 hover:bg-indigo-600 text-white px-3 py-2 rounded-lg flex items-center gap-1 w-full sm:w-auto justify-center"
                >
                  <Plus size={16} /> Tambah Produk Tawaran
                </button>
              </div>

              {/* Product Wajib */}
              <div className="form-control">
                <label className="block text-sm font-medium text-indigo-200 mb-2">
                  Produk Wajib
                </label>
                {formData.productWajib.map((item, index) => (
                  <div
                    key={index}
                    className="mb-3 flex flex-col sm:flex-row gap-2"
                  >
                    <div className="relative flex-1" ref={productDropdownRef}>
                      <input
                        type="text"
                        placeholder="Cari / pilih produk (kode atau nama)"
                        className="w-full px-4 py-2 rounded-lg bg-indigo-800/50 border border-indigo-600 text-white placeholder-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                        value={item.No || ""}
                        onFocus={() => {
                          setActiveProduct({ type: "wajib", index });
                          setProductSearchKey(String(item.No || ""));
                          setShowProductDropdown(true);
                        }}
                        onChange={(e) => {
                          const val = e.target.value;
                          const newProducts = [...formData.productWajib];
                          newProducts[index].No = val;
                          setFormData((prev) => ({
                            ...prev,
                            productWajib: newProducts,
                          }));
                          setActiveProduct({ type: "wajib", index });
                          setProductSearchKey(val);
                          setShowProductDropdown(true);
                        }}
                      />
                      {showProductDropdown &&
                        activeProduct?.type === "wajib" &&
                        activeProduct.index === index && (
                          <div className="absolute z-20 w-full mt-1 bg-indigo-800 border border-indigo-600 rounded-md shadow-lg max-h-56 overflow-y-auto">
                            {isLoadingProducts ? (
                              <div className="px-3 py-2 text-sm text-indigo-300">
                                Memuat...
                              </div>
                            ) : normalizedProducts().length > 0 ? (
                              normalizedProducts().map((p, i) => (
                                <div
                                  key={i}
                                  className="px-3 py-2 hover:bg-indigo-700 cursor-pointer border-b border-indigo-700 text-white"
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    selectProductForRow(p);
                                  }}
                                >
                                  {formatProductLabel(p)}
                                </div>
                              ))
                            ) : (
                              <div className="px-3 py-2 text-sm text-indigo-300">
                                Tidak ada produk
                              </div>
                            )}
                          </div>
                        )}
                    </div>
                    <input
                      type="number"
                      placeholder="Target"
                      className="px-4 py-2 rounded-lg bg-indigo-800/50 border border-indigo-600 text-white placeholder-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-400 w-24"
                      value={item.targetQty}
                      onChange={(e) => {
                        const newProducts = [...formData.productWajib];
                        const next = parseInt(e.target.value);
                        newProducts[index].targetQty = Math.max(
                          1,
                          isNaN(next) ? 1 : next
                        );
                        setFormData((prev) => ({
                          ...prev,
                          productWajib: newProducts,
                        }));
                      }}
                      min={1}
                    />
                    <button
                      type="button"
                      onClick={() => removeProductWajib(index)}
                      className="bg-rose-700 hover:bg-rose-600 text-white p-2 rounded-lg"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addProductWajib}
                  className="bg-indigo-700 hover:bg-indigo-600 text-white px-3 py-2 rounded-lg flex items-center gap-1 w-full sm:w-auto justify-center"
                >
                  <Plus size={16} /> Tambah Produk Wajib
                </button>
              </div>

              {/* Todo */}
              <div className="form-control">
                <label className="block text-sm font-medium text-indigo-200 mb-2">
                  Todo
                </label>
                {formData.todo.map((item, index) => (
                  <div
                    key={index}
                    className="flex flex-col sm:flex-row gap-2 mb-3"
                  >
                    <textarea
                      placeholder="Task"
                      className="flex-1 px-4 py-2 rounded-lg bg-indigo-800/50 border border-indigo-600 text-white placeholder-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                      value={item.task}
                      onChange={(e) => {
                        const newTodos = [...formData.todo];
                        newTodos[index].task = e.target.value;
                        setFormData((prev) => ({ ...prev, todo: newTodos }));
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => removeTodo(index)}
                      className="bg-rose-700 hover:bg-rose-600 text-white p-2 rounded-lg sm:self-start"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addTodo}
                  className="bg-indigo-700 hover:bg-indigo-600 text-white px-3 py-2 rounded-lg flex items-center gap-1 w-full sm:w-auto justify-center"
                >
                  <Plus size={16} /> Tambah Todo
                </button>
              </div>

              {/* Note */}
              <div className="form-control">
                <label className="block text-sm font-medium text-indigo-200 mb-2">
                  Catatan
                </label>
                <textarea
                  className="w-full px-4 py-2 rounded-lg bg-indigo-800/50 border border-indigo-600 text-white placeholder-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  placeholder="Catatan tambahan..."
                  value={formData.note}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, note: e.target.value }))
                  }
                />
              </div>

              {/* Attachments */}
              <div className="form-control">
                <label className="block text-sm font-medium text-indigo-200 mb-2">
                  Attachments
                </label>

                {/* File Upload */}
                <input
                  type="file"
                  multiple
                  className="file:bg-indigo-700 file:text-white file:border-0 file:rounded-l file:px-4 file:py-2 w-full bg-indigo-800/50 rounded-lg border border-indigo-600 text-white"
                  onChange={handleFileUpload}
                  accept="image/*,.pdf,.doc,.docx,.txt"
                />
                <div className="text-xs text-indigo-300 mt-1">
                  Support: Images, PDF, DOC, TXT
                </div>

                {/* Attachments List */}
                {formData.attachments.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {formData.attachments.map((attachment, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 bg-indigo-800/30 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-indigo-700 rounded flex items-center justify-center">
                            {attachment.type.startsWith("image/") ? (
                              <span className="text-xs">🖼️</span>
                            ) : attachment.type === "application/pdf" ? (
                              <span className="text-xs">📄</span>
                            ) : (
                              <span className="text-xs">📎</span>
                            )}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-white">
                              {attachment.name}
                            </p>
                            <p className="text-xs text-indigo-300">
                              {(attachment.size / 1024).toFixed(1)} KB
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeAttachment(index)}
                          className="text-rose-500 hover:text-rose-400"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-indigo-700">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setSelectedAgenda(null);
                    setShowEditModal(false);
                  }}
                  className="px-4 py-2 rounded-lg border border-indigo-600 text-indigo-300 hover:bg-indigo-800/50 hover:text-white transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
                  disabled={isCreating || isUpdating}
                >
                  {isCreating || isUpdating ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      {showEditModal ? "Memperbarui..." : "Menyimpan..."}
                    </>
                  ) : showEditModal ? (
                    "Perbarui Agenda"
                  ) : (
                    "Simpan Agenda"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <dialog id="agendaOptionModal" className="modal">
        <Toaster position="top-center" />
        <div className="modal-box backdrop">
          <h3 className="font-semibold text-lg text-primary text-center ">
            Agenda Option Modal
          </h3>
          <div className="flex flex-col gap-y-2">
            <button
              onClick={() => {
                // Format tanggal untuk input date (YYYY-MM-DD)
                const formattedDate = new Date(selectedAgenda?.tanggal)
                  .toISOString()
                  .split("T")[0];

                // Map assignedFor dari object ke array ID
                const assignedForIds = selectedAgenda.assignedFor.map(
                  (user) => user._id
                );

                // Set selected agenda dengan data yang sudah diformat
                setSelectedAgenda({
                  ...selectedAgenda,
                  assignedFor: assignedForIds,
                  tanggal: formattedDate,
                });

                // Set form data dengan struktur yang benar
                setFormData({
                  highlight: selectedAgenda.highlight || "",
                  tanggal: formattedDate,
                  assignedBy: selectedAgenda.assignedBy?._id || "",
                  assignedFor: assignedForIds,
                  productTawaran: selectedAgenda.productTawaran || [
                    { No: "", Brand: "", Description: "", targetQty: 1 },
                  ],
                  productWajib: selectedAgenda.productWajib || [
                    { No: "", Brand: "", Description: "", targetQty: 1 },
                  ],
                  todo: selectedAgenda.todo || [{ task: "", done: false }],
                  note: selectedAgenda.note || "",
                  attachments: selectedAgenda.attachments || [],
                });
                setShowEditModal(true);
                document.getElementById("agendaOptionModal").close();
              }}
              className="btn bg-primary text-white "
            >
              <PencilIcon className="h-6 w-6" />
              Edit
            </button>
            <button
              className="btn bg-primary text-white "
              onClick={handleDelete}
            >
              <TrashIcon className="h-6 w-6" />
              Delete
            </button>
          </div>
          <div className="modal-action">
            <form method="dialog">
              <button className="btn">Close</button>
            </form>
          </div>
        </div>
      </dialog>
    </div>
  );
}
