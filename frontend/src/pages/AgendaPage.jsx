import { useState, useEffect, useRef } from "react";
import {
  Plus,
  RefreshCw,
  X,
  Trash2,
  Pencil,
  Calendar,
  Users,
  FileText,
  Target,
  ListTodo,
  BookOpen,
  Upload,
  Image,
  File,
  Save,
  Clock,
  Search,
  ChevronRight,
  User,
  Table,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";
import { toast, Toaster } from "sonner";
import { searchAccount } from "@/api/authApi";
import { useUserInfo } from "@/store";
import BulkPaste from "@/components/BulkPaste";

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
  const [isFirstRowInclude, setIsFirstRowInclude] = useState(true);
  const [parsed, setParsed] = useState([]);

  const [mapping, setMapping] = useState({
    highlight: "",
    tanggal: "",
    assignedFor: "",
    productTawaran_No: "",
    productTawaran_targetQty: "",
    productWajib_No: "",
    productWajib_targetQty: "",
    todo: "",
    note: "",
    attachments: "",
  });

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
    queryKey: ["users", assignedForSearch],
    queryFn: () => searchAccount({ username: assignedForSearch }),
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

  const {
    mutateAsync: handleSubmitBulkData,
    isPending: isPendingSubmitingData,
  } = useMutation({
    mutationKey: ["agenda"],
    mutationFn: async () => {
      const data = isFirstRowInclude ? parsed.slice(1) : parsed;
      const res = await axiosInstance.post("/api/agenda/bulk-mutation", data);
      return res.data;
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
      // Convert assignedFor from user objects to array of _ids
      assignedFor: formData.assignedFor.map((user) => user._id),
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

  const addAssignedFor = (user) => {
    // Check if user already exists in assignedFor (compare by _id)
    const userExists = formData.assignedFor.some(
      (assignedUser) => assignedUser._id === user._id
    );
    if (!userExists) {
      setFormData((prev) => ({
        ...prev,
        assignedFor: [...prev.assignedFor, user], // Store full user object
      }));
    }
    setAssignedForSearch("");
    setShowAssignedForDropdown(false);
  };

  const removeAssignedFor = (userToRemove) => {
    setFormData((prev) => ({
      ...prev,
      assignedFor: prev.assignedFor.filter(
        (user) => user._id !== userToRemove._id
      ),
    }));
  };

  const getSelectedUsers = () => {
    // Since assignedFor now contains full user objects, just return them
    return formData.assignedFor || [];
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
        !event.target.closest(".product-dropdown-item") &&
        !event.target.closest(".relative")
      ) {
        setShowProductDropdown(false);
        setActiveProduct(null);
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
      <div className="bg-gradient-to-br from-white to-blue-50 dark:from-gray-900 dark:to-blue-950 rounded-2xl p-8 max-w-7xl mx-auto border border-blue-200 dark:border-blue-800 shadow-2xl">
        {/* Header Section */}
        <div className="flex flex-col lg:flex-row items-center justify-between mb-8 gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl">
              <Calendar className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
                Agenda Management
              </h1>
              <p className="text-gray-600 dark:text-gray-400 text-sm">
                Kelola agenda tim Anda dengan mudah
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 items-center">
            {/* Refresh Button */}
            <button
              onClick={() => queryClient.invalidateQueries(["agenda"])}
              className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-200 shadow-sm hover:shadow-md"
            >
              <RefreshCw
                size={18}
                className={isPendingAgenda ? "animate-spin" : ""}
              />
              <span className="font-medium">
                {isPendingAgenda ? "Loading..." : "Refresh"}
              </span>
            </button>

            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Cari agenda..."
                className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white placeholder-gray-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                value={searchKey}
                onChange={(e) => setSearchKey(e.target.value)}
              />
            </div>

            {/* Create Button */}
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl font-semibold"
            >
              <Plus size={18} />
              Buat Agenda
            </button>
            <button
              onClick={() => {
                document.getElementById("bulk_paste").showModal();
              }}
              className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl font-semibold"
            >
              <Table size={18} />
              Bulk Paste
            </button>
          </div>
        </div>

        {/* Agenda List */}
        {isPendingAgenda ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Memuat agenda...</p>
          </div>
        ) : agendaList?.data?.length > 0 ? (
          <div className="grid gap-6">
            {agendaList.data.map((agenda) => (
              <div
                key={agenda._id}
                className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 cursor-pointer hover:shadow-xl hover:border-blue-300 dark:hover:border-blue-600 transition-all duration-300 group"
                onClick={() => {
                  setSelectedAgenda(agenda);
                  document.getElementById("agendaOptionModal").showModal();
                }}
              >
                {/* Header */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-4 gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg group-hover:scale-110 transition-transform">
                      <Calendar className="w-5 h-5 text-blue-500" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-800 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {agenda.highlight}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full text-sm font-medium">
                      {new Intl.DateTimeFormat("id-ID", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      }).format(new Date(agenda.tanggal))}
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-blue-500 transition-colors" />
                  </div>
                </div>

                {/* Main Content */}
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-4">
                  {/* Assigned Info */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-blue-500" />
                      <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                        Assigned By
                      </span>
                    </div>
                    <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
                      <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
                        {agenda.assignedBy.username?.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-gray-700 dark:text-gray-300 font-medium">
                        {agenda.assignedBy.username}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 mt-4">
                      <Users className="w-4 h-4 text-green-500" />
                      <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                        Assigned For
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {agenda.assignedFor.slice(0, 3).map((user, index) => (
                        <div
                          key={user._id}
                          className="flex items-center gap-2 bg-green-50 dark:bg-green-900/20 rounded-lg px-3 py-2"
                        >
                          <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                            {user.username?.charAt(0).toUpperCase()}
                          </div>
                          <span className="text-sm text-gray-700 dark:text-gray-300">
                            {user.username}
                          </span>
                        </div>
                      ))}
                      {agenda.assignedFor.length > 3 && (
                        <div className="bg-gray-100 dark:bg-gray-700 rounded-lg px-3 py-2">
                          <span className="text-sm text-gray-600 dark:text-gray-400">
                            +{agenda.assignedFor.length - 3} more
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Products */}
                  <div className="space-y-4">
                    {/* Product Tawaran */}
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <Target className="w-4 h-4 text-orange-500" />
                        <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                          Product Tawaran
                        </span>
                      </div>
                      <div className="space-y-1">
                        {agenda.productTawaran
                          .slice(0, 3)
                          .map((product, index) => (
                            <div
                              key={index}
                              className="flex items-center justify-between bg-orange-50 dark:bg-orange-900/20 rounded-lg px-3 py-2"
                            >
                              <span className="text-sm text-gray-700 dark:text-gray-300 font-medium">
                                {product.No}
                              </span>
                              <span className="text-xs bg-orange-500 text-white px-2 py-1 rounded-full">
                                Target: {product.targetQty}
                              </span>
                            </div>
                          ))}
                        {agenda.productTawaran.length > 3 && (
                          <div className="text-center">
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              +{agenda.productTawaran.length - 3} more products
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Product Wajib */}
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <Target className="w-4 h-4 text-green-500" />
                        <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                          Product Wajib
                        </span>
                      </div>
                      <div className="space-y-1">
                        {agenda.productWajib
                          .slice(0, 3)
                          .map((product, index) => (
                            <div
                              key={index}
                              className="flex items-center justify-between bg-green-50 dark:bg-green-900/20 rounded-lg px-3 py-2"
                            >
                              <span className="text-sm text-gray-700 dark:text-gray-300 font-medium">
                                {product.No}
                              </span>
                              <span className="text-xs bg-green-500 text-white px-2 py-1 rounded-full">
                                Target: {product.targetQty}
                              </span>
                            </div>
                          ))}
                        {agenda.productWajib.length > 3 && (
                          <div className="text-center">
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              +{agenda.productWajib.length - 3} more products
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Todo & Notes */}
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <ListTodo className="w-4 h-4 text-purple-500" />
                        <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                          Todo List
                        </span>
                      </div>
                      <div className="space-y-1">
                        {agenda.todo.slice(0, 3).map((todo, index) => (
                          <div
                            key={index}
                            className="flex items-center gap-2 bg-purple-50 dark:bg-purple-900/20 rounded-lg px-3 py-2"
                          >
                            <div
                              className={`w-2 h-2 rounded-full ${
                                todo.done ? "bg-green-500" : "bg-gray-400"
                              }`}
                            ></div>
                            <span className="text-sm text-gray-700 dark:text-gray-300 truncate">
                              {todo.task}
                            </span>
                          </div>
                        ))}
                        {agenda.todo.length > 3 && (
                          <div className="text-center">
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              +{agenda.todo.length - 3} more tasks
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {agenda.note && (
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <FileText className="w-4 h-4 text-blue-500" />
                          <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                            Catatan
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3">
                          {agenda.note}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Stats */}
                <div className="flex flex-wrap gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                    <Calendar className="w-4 h-4" />
                    Dibuat:{" "}
                    {new Date(agenda.createdAt).toLocaleDateString("id-ID")}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                    <RefreshCw className="w-4 h-4" />
                    Diupdate:{" "}
                    {new Date(agenda.updatedAt).toLocaleDateString("id-ID")}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-800 dark:to-blue-900/20 rounded-2xl border border-gray-200 dark:border-gray-700">
            <div className="w-24 h-24 mx-auto mb-4 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center">
              <Calendar className="w-10 h-10 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-600 dark:text-gray-400 mb-2">
              Tidak ada agenda ditemukan
            </h3>
            <p className="text-gray-500 dark:text-gray-500 mb-6 max-w-md mx-auto">
              {searchKey
                ? "Coba ubah kata kunci pencarian atau buat agenda baru"
                : "Mulai dengan membuat agenda pertama untuk tim Anda"}
            </p>
            {!searchKey && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl font-semibold"
              >
                <Plus size={18} />
                Buat Agenda Pertama
              </button>
            )}
          </div>
        )}
      </div>
      {/* Create/Edit Agenda Modal */}
      {(showCreateModal || showEditModal) && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-white to-blue-50 dark:from-gray-900 dark:to-blue-950 rounded-2xl p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto border border-blue-200 dark:border-blue-800 shadow-2xl  pb-32">
            {/* Header */}
            <div className="flex justify-between items-center mb-8 pb-6 border-b border-blue-200 dark:border-blue-800">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl">
                  <Calendar className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-2xl text-gray-800 dark:text-white">
                    {showEditModal ? "Edit Agenda" : "Buat Agenda Baru"}
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                    {showEditModal
                      ? "Perbarui detail agenda yang sudah ada"
                      : "Buat agenda baru untuk tim Anda"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setSelectedAgenda(null);
                  setShowEditModal(false);
                }}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Highlight & Date Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Highlight */}
                <div className="form-control">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-blue-500" />
                    Highlight Agenda
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Judul singkat untuk agenda..."
                      className="w-full px-4 py-3 rounded-xl bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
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
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-blue-500" />
                    Tanggal Agenda
                  </label>
                  <input
                    type="date"
                    className="w-full px-4 py-3 rounded-xl bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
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
              </div>

              {/* Assigned For */}
              <div className="form-control">
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-500" />
                  Ditugaskan Untuk
                </label>

                {/* Selected Users */}
                {getSelectedUsers().length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {getSelectedUsers().map((user) => (
                      <div
                        key={user._id}
                        className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-3 py-2 rounded-lg flex items-center gap-2 transition-all hover:scale-105"
                      >
                        <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs">
                          {user.username?.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-sm font-medium">
                          {user.username}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeAssignedFor(user)}
                          className="text-blue-500 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-200 transition-colors"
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
                    placeholder="Cari user untuk ditugaskan..."
                    className="w-full px-4 py-3 rounded-xl bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    value={assignedForSearch}
                    onChange={(e) => {
                      setAssignedForSearch(e.target.value);
                      setShowAssignedForDropdown(true);
                    }}
                    onFocus={() => setShowAssignedForDropdown(true)}
                  />

                  {/* Dropdown */}
                  {showAssignedForDropdown && smdList && (
                    <div className="absolute z-10 w-full mt-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                      {smdList.length > 0 ? (
                        smdList
                          .filter(
                            (user) =>
                              !formData.assignedFor.some(
                                (assignedUser) => assignedUser._id === user._id
                              )
                          )
                          .map((user) => (
                            <div
                              key={user._id}
                              className="px-4 py-3 hover:bg-blue-50 dark:hover:bg-blue-900/30 cursor-pointer flex items-center justify-between border-b border-gray-100 dark:border-gray-700 last:border-b-0 transition-colors"
                              onClick={() => addAssignedFor(user)}
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white text-sm">
                                  {user.username?.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <div className="font-medium text-gray-900 dark:text-white">
                                    {user.username}
                                  </div>
                                  <div className="text-xs text-gray-500 dark:text-gray-400">
                                    {user.email}
                                  </div>
                                </div>
                              </div>
                              <Plus className="w-4 h-4 text-gray-400" />
                            </div>
                          ))
                      ) : (
                        <div className="px-4 py-3 text-gray-500 dark:text-gray-400 text-sm text-center">
                          User tidak ditemukan
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Product Sections */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Product Tawaran */}
                <div className="bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 rounded-2xl p-6 border border-orange-200 dark:border-orange-800">
                  <div className="flex items-center gap-2 mb-4">
                    <Target className="w-5 h-5 text-orange-500" />
                    <h4 className="font-semibold text-gray-800 dark:text-white">
                      Produk Tawaran
                    </h4>
                  </div>

                  <div className="space-y-3">
                    {formData.productTawaran.map((item, index) => (
                      <div key={index} className="flex gap-2 items-start">
                        <div className="flex-1 space-y-2">
                          <div className="relative" ref={productDropdownRef}>
                            <input
                              type="text"
                              placeholder="Cari produk..."
                              className="w-full px-3 py-2 rounded-lg bg-white dark:bg-gray-800 border border-orange-300 dark:border-orange-700 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-sm"
                              value={item.No || ""}
                              onFocus={() => {
                                setActiveProduct({ type: "tawaran", index });
                                setProductSearchKey(String(item.No || ""));
                                setShowProductDropdown(true);
                              }}
                              onChange={(e) => {
                                const val = e.target.value;
                                const newProducts = [
                                  ...formData.productTawaran,
                                ];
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
                            {/* Product dropdown */}
                            {showProductDropdown &&
                              activeProduct &&
                              activeProduct.type === "tawaran" &&
                              activeProduct.index === index && (
                                <div className="absolute z-50 w-full mt-2 bg-white dark:bg-gray-800 border border-orange-300 dark:border-orange-700 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                                  {normalizedProducts().length > 0 ? (
                                    normalizedProducts().map(
                                      (product, productIndex) => (
                                        <div
                                          key={productIndex}
                                          className="px-4 py-3 hover:bg-orange-50 dark:hover:bg-orange-900/30 cursor-pointer flex items-center justify-between border-b border-orange-100 dark:border-orange-800 last:border-b-0 transition-colors product-dropdown-item"
                                          onClick={() =>
                                            selectProductForRow(product)
                                          }
                                        >
                                          <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 bg-gradient-to-r from-orange-500 to-amber-500 rounded-full flex items-center justify-center text-white text-sm">
                                              {product?.No?.charAt(
                                                0
                                              )?.toUpperCase() || "P"}
                                            </div>
                                            <div>
                                              <div className="font-medium text-gray-900 dark:text-white">
                                                {product?.No ||
                                                  "No Product Code"}
                                              </div>
                                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                                {formatProductLabel(product)}
                                              </div>
                                            </div>
                                          </div>
                                          <Plus className="w-4 h-4 text-gray-400" />
                                        </div>
                                      )
                                    )
                                  ) : (
                                    <div className="px-4 py-3 text-gray-500 dark:text-gray-400 text-sm text-center">
                                      {isLoadingProducts
                                        ? "Loading products..."
                                        : "No products found"}
                                    </div>
                                  )}
                                </div>
                              )}
                          </div>
                          <input
                            type="number"
                            placeholder="Target Qty"
                            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-gray-800 border border-orange-300 dark:border-orange-700 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-sm"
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
                        </div>
                        <button
                          type="button"
                          onClick={() => removeProductTawaran(index)}
                          className="p-2 bg-rose-500 hover:bg-rose-600 text-white rounded-lg transition-colors mt-2"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={addProductTawaran}
                    className="w-full mt-4 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2 justify-center text-sm font-medium"
                  >
                    <Plus size={16} />
                    Tambah Produk Tawaran
                  </button>
                </div>

                {/* Product Wajib */}
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-2xl p-6 border border-green-200 dark:border-green-800">
                  <div className="flex items-center gap-2 mb-4">
                    <Target className="w-5 h-5 text-green-500" />
                    <h4 className="font-semibold text-gray-800 dark:text-white">
                      Produk Wajib
                    </h4>
                  </div>

                  <div className="space-y-3">
                    {formData.productWajib.map((item, index) => (
                      <div key={index} className="flex gap-2 items-start">
                        <div className="flex-1 space-y-2">
                          <div className="relative" ref={productDropdownRef}>
                            <input
                              type="text"
                              placeholder="Cari produk..."
                              className="w-full px-3 py-2 rounded-lg bg-white dark:bg-gray-800 border border-green-300 dark:border-green-700 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm"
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
                            {/* Product dropdown */}
                            {showProductDropdown &&
                              activeProduct &&
                              activeProduct.type === "wajib" &&
                              activeProduct.index === index && (
                                <div className="absolute z-50 w-full mt-2 bg-white dark:bg-gray-800 border border-green-300 dark:border-green-700 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                                  {normalizedProducts().length > 0 ? (
                                    normalizedProducts().map(
                                      (product, productIndex) => (
                                        <div
                                          key={productIndex}
                                          className="px-4 py-3 hover:bg-green-50 dark:hover:bg-green-900/30 cursor-pointer flex items-center justify-between border-b border-green-100 dark:border-green-800 last:border-b-0 transition-colors product-dropdown-item"
                                          onClick={() =>
                                            selectProductForRow(product)
                                          }
                                        >
                                          <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center text-white text-sm">
                                              {product?.No?.charAt(
                                                0
                                              )?.toUpperCase() || "P"}
                                            </div>
                                            <div>
                                              <div className="font-medium text-gray-900 dark:text-white">
                                                {product?.No ||
                                                  "No Product Code"}
                                              </div>
                                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                                {formatProductLabel(product)}
                                              </div>
                                            </div>
                                          </div>
                                          <Plus className="w-4 h-4 text-gray-400" />
                                        </div>
                                      )
                                    )
                                  ) : (
                                    <div className="px-4 py-3 text-gray-500 dark:text-gray-400 text-sm text-center">
                                      {isLoadingProducts
                                        ? "Loading products..."
                                        : "No products found"}
                                    </div>
                                  )}
                                </div>
                              )}
                          </div>
                          <input
                            type="number"
                            placeholder="Target Qty"
                            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-gray-800 border border-green-300 dark:border-green-700 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm"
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
                        </div>
                        <button
                          type="button"
                          onClick={() => removeProductWajib(index)}
                          className="p-2 bg-rose-500 hover:bg-rose-600 text-white rounded-lg transition-colors mt-2"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={addProductWajib}
                    className="w-full mt-4 bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2 justify-center text-sm font-medium"
                  >
                    <Plus size={16} />
                    Tambah Produk Wajib
                  </button>
                </div>
              </div>

              {/* Todo */}
              <div className="bg-gradient-to-br from-purple-50 to-violet-50 dark:from-purple-900/20 dark:to-violet-900/20 rounded-2xl p-6 border border-purple-200 dark:border-purple-800">
                <div className="flex items-center gap-2 mb-4">
                  <ListTodo className="w-5 h-5 text-purple-500" />
                  <h4 className="font-semibold text-gray-800 dark:text-white">
                    Todo List
                  </h4>
                </div>

                <div className="space-y-3">
                  {formData.todo.map((item, index) => (
                    <div key={index} className="flex gap-2">
                      <textarea
                        placeholder="Deskripsi task..."
                        className="flex-1 px-3 py-2 rounded-lg bg-white dark:bg-gray-800 border border-purple-300 dark:border-purple-700 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm resize-none"
                        rows={2}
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
                        className="p-2 bg-rose-500 hover:bg-rose-600 text-white rounded-lg transition-colors self-start"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={addTodo}
                  className="w-full mt-4 bg-purple-500 hover:bg-purple-600 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2 justify-center text-sm font-medium"
                >
                  <Plus size={16} />
                  Tambah Todo
                </button>
              </div>

              {/* Note */}
              <div className="form-control">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-500" />
                  Catatan Tambahan
                </label>
                <textarea
                  className="w-full px-4 py-3 rounded-xl bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
                  placeholder="Tulis catatan tambahan untuk agenda ini..."
                  rows={4}
                  value={formData.note}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, note: e.target.value }))
                  }
                />
              </div>

              {/* Attachments */}
              <div className="bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-800 dark:to-blue-900/20 rounded-2xl p-6 border border-gray-300 dark:border-gray-700">
                <div className="flex items-center gap-2 mb-4">
                  <Upload className="w-5 h-5 text-blue-500" />
                  <h4 className="font-semibold text-gray-800 dark:text-white">
                    Lampiran
                  </h4>
                </div>

                {/* File Upload */}
                <label className="flex flex-col items-center justify-center w-full p-6 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl cursor-pointer bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  <Upload className="w-8 h-8 text-gray-400 mb-2" />
                  <p className="text-sm text-gray-600 dark:text-gray-400 text-center">
                    <span className="font-medium text-blue-500">
                      Klik untuk upload
                    </span>{" "}
                    atau drag and drop
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                    Support: Images, PDF, DOC, TXT (Max 10MB)
                  </p>
                  <input
                    type="file"
                    multiple
                    className="hidden"
                    onChange={handleFileUpload}
                    accept="image/*,.pdf,.doc,.docx,.txt"
                  />
                </label>

                {/* Attachments List */}
                {formData.attachments.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {formData.attachments.map((attachment, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                            {attachment.type.startsWith("image/") ? (
                              <Image className="w-5 h-5 text-blue-500" />
                            ) : attachment.type === "application/pdf" ? (
                              <File className="w-5 h-5 text-red-500" />
                            ) : (
                              <FileText className="w-5 h-5 text-gray-500" />
                            )}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-white">
                              {attachment.name}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {(attachment.size / 1024 / 1024).toFixed(2)} MB
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeAttachment(index)}
                          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors text-gray-500 hover:text-rose-500"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-center gap-3 pt-6 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setSelectedAgenda(null);
                    setShowEditModal(false);
                  }}
                  className="px-6 py-3 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white rounded-xl transition-all shadow-lg hover:shadow-xl font-medium flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={isCreating || isUpdating}
                >
                  {isCreating || isUpdating ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                      {showEditModal ? "Memperbarui..." : "Menyimpan..."}
                    </>
                  ) : (
                    <>
                      <Save size={16} />
                      {showEditModal ? "Perbarui Agenda" : "Simpan Agenda"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <dialog id="agendaOptionModal" className="modal modal-middle">
        <Toaster position="top-center" />
        <div className="modal-box bg-gradient-to-br from-white to-blue-50 border border-blue-200 shadow-2xl dark:from-gray-900 dark:to-blue-950 dark:border-blue-800 max-w-md p-0 overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-lg">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-lg">Agenda Options</h3>
                  <p className="text-blue-100 text-sm">Manage your agenda</p>
                </div>
              </div>
              <form method="dialog">
                <button className="btn btn-ghost btn-circle btn-sm text-white hover:bg-white/20">
                  <X className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>

          {/* Content */}
          <div className="p-6">
            <div className="space-y-3">
              {/* Edit Button */}
              <button
                onClick={() => {
                  // Format tanggal untuk input date (YYYY-MM-DD)
                  const formattedDate = new Date(selectedAgenda?.tanggal)
                    .toISOString()
                    .split("T")[0];

                  // Keep assignedFor as full user objects for preview
                  const assignedForUsers = selectedAgenda.assignedFor || [];

                  // Set selected agenda dengan data yang sudah diformat
                  setSelectedAgenda({
                    ...selectedAgenda,
                    assignedFor: assignedForUsers,
                    tanggal: formattedDate,
                  });

                  // Set form data dengan struktur yang benar
                  setFormData({
                    highlight: selectedAgenda.highlight || "",
                    tanggal: formattedDate,
                    assignedBy: selectedAgenda.assignedBy?._id || "",
                    assignedFor: assignedForUsers, // Keep as user objects for preview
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
                className="w-full flex items-center justify-between p-4 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 group"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/20 rounded-lg group-hover:scale-110 transition-transform">
                    <Pencil className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <span className="font-semibold block">Edit Agenda</span>
                    <span className="text-blue-100 text-xs">
                      Update agenda details
                    </span>
                  </div>
                </div>
                <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                  <Pencil className="w-4 h-4" />
                </div>
              </button>

              {/* Delete Button */}
              <button
                onClick={handleDelete}
                className="w-full flex items-center justify-between p-4 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 group"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/20 rounded-lg group-hover:scale-110 transition-transform">
                    <Trash2 className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <span className="font-semibold block">Delete Agenda</span>
                    <span className="text-red-100 text-xs">
                      Permanently remove
                    </span>
                  </div>
                </div>
                <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                  <Trash2 className="w-4 h-4" />
                </div>
              </button>
            </div>

            {/* Quick Info */}
            {selectedAgenda && (
              <div className="mt-6 p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                <h4 className="font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-500" />
                  Quick Info
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Date:</span>
                    <span className="font-medium text-gray-700 dark:text-gray-300">
                      {new Date(selectedAgenda.tanggal).toLocaleDateString(
                        "id-ID"
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Assigned to:</span>
                    <span className="font-medium text-gray-700 dark:text-gray-300">
                      {selectedAgenda.assignedFor.length} people
                    </span>
                  </div>
                  {selectedAgenda.highlight && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Highlight:</span>
                      <span className="font-medium text-gray-700 dark:text-gray-300 truncate max-w-[120px]">
                        {selectedAgenda.highlight}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="modal-action p-4 bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
            <form method="dialog" className="w-full">
              <button className="w-full btn btn-outline border-gray-300 hover:border-gray-400 text-gray-700 dark:border-gray-600 dark:hover:border-gray-500 dark:text-gray-300 rounded-xl">
                Close
              </button>
            </form>
          </div>
        </div>

        {/* Backdrop */}
        <form method="dialog" className="modal-backdrop">
          <button>close</button>
        </form>
      </dialog>
      <BulkPaste
        key={"bulk_paste"}
        handleSubmitData={handleSubmitBulkData}
        isFirstRowInclude={isFirstRowInclude}
        setIsFirstRowInclude={setIsFirstRowInclude}
        isPendingSubmitingData={isPendingSubmitingData}
        parsed={parsed}
        setParsed={setParsed}
        mapping={mapping}
        setMapping={setMapping}
        infos={[
          "highlight sebagai identifier utama, jika sama maka itu masih satu agenda",
          `tanggal format "bebas"`,
          "attachments itu buat link gambar jika perlu, kosongkan jika tidak perlu",
        ]}
      />
    </div>
  );
}
