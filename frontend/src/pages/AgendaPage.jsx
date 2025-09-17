import { useState, useEffect, useRef } from "react";
import { Plus, RefreshCw, X, Edit, Trash2 } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";
import toast from "react-hot-toast";
import { getAllAccount } from "@/api/authApi";
import { useUserInfo } from "@/store";

export default function AgendaPage() {
  const [searchKey, setSearchKey] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formData, setFormData] = useState({
    highlight: "",
    tanggal: "",
    assignedBy: "",
    assignedFor: [],
    productTawaran: [{ product: "", targetQty: 0 }],
    productWajib: [{ product: "", targetQty: 0 }],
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
    queryFn: async () =>
      await axiosInstance.get("/api/agenda/list", {
        params: {
          searchKey,
        },
      }),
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
    enabled: !!showProductDropdown,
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

  const { mutateAsync: handleUpdateTodo } = useMutation({
    mutationKey: ["agenda"],
    mutationFn: async ({ agendaId, todoIndex, done }) =>
      await axiosInstance.put(`/api/agenda/update-todo/${agendaId}`, {
        todoIndex,
        done,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries(["agenda"]);
    },
    onError: (err) => {
      const error = err?.response?.data?.message || "Gagal memperbarui todo";
      toast.error(error);
    },
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    await handleCreate(formData);
  };

  const addProductTawaran = () => {
    setFormData((prev) => ({
      ...prev,
      productTawaran: [...prev.productTawaran, { product: "", targetQty: 0 }],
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
      productWajib: [...prev.productWajib, { product: "", targetQty: 0 }],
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

  const handleTodoToggle = async (agendaId, todoIndex, currentDone) => {
    await handleUpdateTodo({
      agendaId,
      todoIndex,
      done: !currentDone,
    });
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
    if (!showCreateModal) {
      setFormData({
        customerId: "",
        tanggal: "",
        assignedBy: "",
        assignedFor: [],
        productTawaran: [{ product: "", targetQty: 0 }],
        productWajib: [{ product: "", targetQty: 0 }],
        todo: [{ task: "", done: false }],
        note: "",
        attachments: [],
      });
      setAssignedForSearch("");
      setShowAssignedForDropdown(false);
      setShowCustomerDropdown(false);
    }
  }, [showCreateModal]);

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
        productDropdownRef.current &&
        !productDropdownRef.current.contains(event.target)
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
      // productTawaran.product expects String (product code / No)
      newItems[activeProduct.index].product =
        product?.No || product?.no || product?.code || "";
      setFormData((prev) => ({ ...prev, productTawaran: newItems }));
    } else {
      const newItems = [...formData.productWajib];
      // productWajib.product can store object
      newItems[activeProduct.index].product = product;
      setFormData((prev) => ({ ...prev, productWajib: newItems }));
    }
    setShowProductDropdown(false);
    setActiveProduct(null);
  };

  return (
    <div className=" rounded-sm mx-auto min-h-screen justify-center items-center backdrop p-4">
      {/* Floating Create Button */}

      {/* Header */}
      <header className="flex items-center justify-between mb-4 ">
        <button
          onClick={() => queryClient.invalidateQueries(["agenda"])}
          className="btn btn-sm bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1"
        >
          <RefreshCw
            size={16}
            className={isPendingAgenda ? "animate-spin" : ""}
          />
          {isPendingAgenda ? "Loading..." : "Refresh"}
        </button>
        <label>
          Cari berdasarkan highlight
          <input
            type="text"
            placeholder="Cari Agenda"
            className="input input-bordered w-full max-w-md"
            value={searchKey}
            onChange={(e) => setSearchKey(e.target.value)}
          />
        </label>

        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-primary btn rounded-sm p-3 border-none"
        >
          <Plus size={24} />
        </button>
      </header>

      {/* Agenda List */}
      {isPendingAgenda ? (
        <div className="flex justify-center items-center py-8">
          <div className="loading loading-spinner loading-lg"></div>
        </div>
      ) : agendaList?.data?.length > 0 ? (
        agendaList.data.map((agenda) => (
          <div
            key={agenda._id}
            className="card bg-white shadow-md rounded-xl p-4 border border-gray-200 mb-4"
          >
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-lg font-semibold text-gray-800">
                  {agenda.customer?.Name || "Unknown Customer"}
                </h2>
                <p className="text-sm text-gray-500">
                  Tanggal:{" "}
                  {new Date(agenda.tanggal).toLocaleDateString("id-ID")}
                </p>
                {agenda.assignedFor?.length > 0 && (
                  <p className="text-sm text-gray-500">
                    Assigned for:{" "}
                    {agenda.assignedFor.map((user) => user.name).join(", ")}
                  </p>
                )}
              </div>
              <span className="badge badge-outline border-indigo-600 text-indigo-600">
                Active
              </span>
            </div>

            {/* Products */}
            {agenda.productTawaran?.length > 0 && (
              <div className="mt-3">
                <h3 className="font-medium text-gray-700">Produk Tawaran</h3>
                <ul className="list-disc ml-5 text-sm text-gray-600">
                  {agenda.productTawaran.map((item, index) => (
                    <li key={index}>
                      {item.product} (Target: {item.targetQty})
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {agenda.productWajib?.length > 0 && (
              <div className="mt-3">
                <h3 className="font-medium text-gray-700">Produk Wajib</h3>
                <ul className="list-disc ml-5 text-sm text-gray-600">
                  {agenda.productWajib.map((item, index) => (
                    <li key={index}>
                      {item.product?.name || item.product} (Target:{" "}
                      {item.targetQty})
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Todo */}
            {agenda.todo?.length > 0 && (
              <div className="mt-3">
                <h3 className="font-medium text-gray-700">Todo</h3>
                <ul className="text-sm space-y-1">
                  {agenda.todo.map((item, index) => (
                    <li key={index} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        className="checkbox checkbox-sm checkbox-indigo-600"
                        checked={item.done}
                        onChange={() =>
                          handleTodoToggle(agenda._id, index, item.done)
                        }
                      />
                      <span
                        className={
                          item.done ? "line-through text-gray-400" : ""
                        }
                      >
                        {item.task}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Note */}
            {agenda.note && (
              <div className="mt-3">
                <h3 className="font-medium text-gray-700">Catatan</h3>
                <p className="text-sm text-gray-600">{agenda.note}</p>
              </div>
            )}

            {/* Attachments */}
            {agenda.attachments?.length > 0 && (
              <div className="mt-3">
                <h3 className="font-medium text-gray-700">Attachments</h3>
                <div className="flex flex-wrap gap-2 mt-1">
                  {agenda.attachments.map((attachment, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-1 px-2 py-1 bg-gray-100 rounded text-xs"
                    >
                      <span>📎</span>
                      <span>File {index + 1}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Footer Actions */}
            <div className="flex justify-end gap-2 mt-4">
              <button className="btn btn-sm btn-ghost text-gray-600 flex items-center gap-1">
                <Edit size={16} /> Edit
              </button>
              <button className="btn btn-sm btn-ghost text-red-600 flex items-center gap-1">
                <Trash2 size={16} /> Hapus
              </button>
            </div>
          </div>
        ))
      ) : (
        <div className="text-center py-8">
          <p className="text-gray-500">Tidak ada agenda ditemukan</p>
        </div>
      )}
      {/* Create Agenda Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-lg">Buat Agenda Baru (beta)</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="btn btn-sm btn-circle btn-ghost"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Customer Selection */}
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Highlight</span>
                </label>

                {/* Search Input */}
                <div className="relative">
                  <input
                    type="text"
                    placeholder="judul pendek saja untuk penamaan agenda"
                    className="input input-bordered w-full"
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
                <label className="label">
                  <span className="label-text">Tanggal</span>
                </label>
                <input
                  type="date"
                  className="input input-bordered"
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
                <label className="label">
                  <span className="label-text">Assigned For</span>
                </label>

                {/* Selected Users */}
                {getSelectedUsers().length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2">
                    {getSelectedUsers().map((user) => (
                      <div
                        key={user._id}
                        className="badge badge-primary gap-2 px-3 py-2"
                      >
                        {user.username}
                        <button
                          type="button"
                          onClick={() => removeAssignedFor(user._id)}
                          className="btn btn-xs btn-circle btn-ghost"
                        >
                          <X size={12} />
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
                    className="input input-bordered w-full"
                    value={assignedForSearch}
                    onChange={(e) => {
                      setAssignedForSearch(e.target.value);
                      setShowAssignedForDropdown(true);
                    }}
                    onFocus={() => setShowAssignedForDropdown(true)}
                  />

                  {/* Dropdown */}
                  {showAssignedForDropdown && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-48 overflow-y-auto">
                      {getFilteredUsers().length > 0 ? (
                        getFilteredUsers().map((user) => (
                          <div
                            key={user._id}
                            className="px-3 py-2 hover:bg-gray-100 cursor-pointer flex items-center justify-between"
                            onClick={() => addAssignedFor(user._id)}
                          >
                            <span>{user.username}</span>
                            <span className="text-xs text-gray-500">
                              {user.email}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="px-3 py-2 text-gray-500 text-sm">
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
                <label className="label">
                  <span className="label-text">Produk Tawaran</span>
                </label>
                {formData.productTawaran.map((item, index) => (
                  <div key={index} className="mb-2">
                    <div
                      className="relative flex gap-2"
                      ref={productDropdownRef}
                    >
                      <input
                        type="text"
                        placeholder="Cari / pilih produk (kode atau nama)"
                        className="input input-bordered flex-1"
                        value={item.product}
                        onFocus={() => {
                          setActiveProduct({ type: "tawaran", index });
                          setProductSearchKey(String(item.product || ""));
                          setShowProductDropdown(true);
                        }}
                        onChange={(e) => {
                          const val = e.target.value;
                          const newProducts = [...formData.productTawaran];
                          newProducts[index].product = val;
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
                          <div className="absolute z-20 w-full mt-12 bg-white border border-gray-300 rounded-md shadow-lg max-h-56 overflow-y-auto">
                            {isLoadingProducts ? (
                              <div className="px-3 py-2 text-sm text-gray-500">
                                Memuat...
                              </div>
                            ) : normalizedProducts().length > 0 ? (
                              normalizedProducts().map((p, i) => (
                                <div
                                  key={i}
                                  className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() => selectProductForRow(p)}
                                >
                                  {formatProductLabel(p)}
                                </div>
                              ))
                            ) : (
                              <div className="px-3 py-2 text-sm text-gray-500">
                                Tidak ada produk
                              </div>
                            )}
                          </div>
                        )}
                    </div>
                    <input
                      type="number"
                      placeholder="Target"
                      className="input input-bordered w-24"
                      value={item.targetQty}
                      onChange={(e) => {
                        const newProducts = [...formData.productTawaran];
                        newProducts[index].targetQty =
                          parseInt(e.target.value) || 0;
                        setFormData((prev) => ({
                          ...prev,
                          productTawaran: newProducts,
                        }));
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => removeProductTawaran(index)}
                      className="btn btn-sm btn-error"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addProductTawaran}
                  className="btn btn-sm btn-outline"
                >
                  <Plus size={16} /> Tambah Produk Tawaran
                </button>
              </div>

              {/* Product Wajib */}
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Produk Wajib</span>
                </label>
                {formData.productWajib.map((item, index) => (
                  <div key={index} className="mb-2">
                    <div
                      className="relative flex gap-2"
                      ref={productDropdownRef}
                    >
                      <input
                        type="text"
                        placeholder="Cari / pilih produk (kode atau nama)"
                        className="input input-bordered flex-1"
                        value={
                          typeof item.product === "string"
                            ? item.product
                            : item.product?.name || item.product?.Name || ""
                        }
                        onFocus={() => {
                          setActiveProduct({ type: "wajib", index });
                          const label =
                            typeof item.product === "string"
                              ? item.product
                              : item.product?.name || item.product?.Name || "";
                          setProductSearchKey(String(label || ""));
                          setShowProductDropdown(true);
                        }}
                        onChange={(e) => {
                          const val = e.target.value;
                          const newProducts = [...formData.productWajib];
                          newProducts[index].product = val; // temporary text before selection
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
                          <div className="absolute z-20 w-full mt-12 bg-white border border-gray-300 rounded-md shadow-lg max-h-56 overflow-y-auto">
                            {isLoadingProducts ? (
                              <div className="px-3 py-2 text-sm text-gray-500">
                                Memuat...
                              </div>
                            ) : normalizedProducts().length > 0 ? (
                              normalizedProducts().map((p, i) => (
                                <div
                                  key={i}
                                  className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() => selectProductForRow(p)}
                                >
                                  {formatProductLabel(p)}
                                </div>
                              ))
                            ) : (
                              <div className="px-3 py-2 text-sm text-gray-500">
                                Tidak ada produk
                              </div>
                            )}
                          </div>
                        )}
                    </div>
                    <input
                      type="number"
                      placeholder="Target"
                      className="input input-bordered w-24"
                      value={item.targetQty}
                      onChange={(e) => {
                        const newProducts = [...formData.productWajib];
                        newProducts[index].targetQty =
                          parseInt(e.target.value) || 0;
                        setFormData((prev) => ({
                          ...prev,
                          productWajib: newProducts,
                        }));
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => removeProductWajib(index)}
                      className="btn btn-sm btn-error"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addProductWajib}
                  className="btn btn-sm btn-outline"
                >
                  <Plus size={16} /> Tambah Produk Wajib
                </button>
              </div>

              {/* Todo */}
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Todo</span>
                </label>
                {formData.todo.map((item, index) => (
                  <div key={index} className="flex gap-2 mb-2">
                    <textarea
                      placeholder="Task"
                      className="textarea textarea-bordered flex-1"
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
                      className="btn btn-sm btn-error"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addTodo}
                  className="btn btn-sm btn-outline"
                >
                  <Plus size={16} /> Tambah Todo
                </button>
              </div>

              {/* Note */}
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Catatan</span>
                </label>
                <textarea
                  className="textarea textarea-bordered"
                  placeholder="Catatan tambahan..."
                  value={formData.note}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, note: e.target.value }))
                  }
                />
              </div>

              {/* Attachments */}
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Attachments</span>
                </label>

                {/* File Upload */}
                <input
                  type="file"
                  multiple
                  className="file-input file-input-bordered w-full"
                  onChange={handleFileUpload}
                  accept="image/*,.pdf,.doc,.docx,.txt"
                />
                <div className="label">
                  <span className="label-text-alt">
                    Support: Images, PDF, DOC, TXT
                  </span>
                </div>

                {/* Attachments List */}
                {formData.attachments.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {formData.attachments.map((attachment, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-2 bg-gray-50 rounded"
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-gray-200 rounded flex items-center justify-center">
                            {attachment.type.startsWith("image/") ? (
                              <span className="text-xs">🖼️</span>
                            ) : attachment.type === "application/pdf" ? (
                              <span className="text-xs">📄</span>
                            ) : (
                              <span className="text-xs">📎</span>
                            )}
                          </div>
                          <div>
                            <p className="text-sm font-medium">
                              {attachment.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              {(attachment.size / 1024).toFixed(1)} KB
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeAttachment(index)}
                          className="btn btn-xs btn-error"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end gap-2 mt-6">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-ghost"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isCreating}
                >
                  {isCreating ? "Menyimpan..." : "Simpan Agenda"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
