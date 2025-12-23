import { create } from "zustand";

//zustand
export const useUserInfo = create((set) => ({
  userInfo: null,
  setUserInfo: (userInfo) => set((state) => ({ userInfo })),
  clearUserInfo: () => set(() => ({ userInfo: null })),
}));

export const useEditor = create((set) => {
  const defaultFlow = {
    title: "",
    desc: "",
    request: [],
    status: [],
    isAllowanceModeRequest: false,
    allowedVendorToRequest: [],
    allowedSpecificUserToRequest: [],
    mode: "public",
    noApprovalNeeded: false,
  };

  return {
    currentEditingInputID: "",
    flow: defaultFlow,
    setCurrentEditingInputID: (id) =>
      set((state) => ({ currentEditingInputID: id })),
    setFlow: (updater) =>
      set((state) => ({
        flow:
          typeof updater === "function"
            ? updater(state.flow)
            : { ...defaultFlow, ...updater }, // ← merge dengan default untuk isi kosong
      })),
  };
});

export const useUploadPhoto = create((set) => ({
  isUploading: false,
  setIsUploading: (isUploading) => set({ isUploading }),
  url: "",
  setUrl: (url) => set({ url }),
  uploadError: null,
  setUploadError: (error) => set({ uploadError: error }),
}));

export const useResponseCollector = create((set) => ({
  instanceTitle: "",
  overallStatus: "in-progress",
  requestData: {}, // object { [input._id]: jawaban }
  customer: null,
  statuses: [], //pilih current dengan [flowInstance.currentStatusIndex]
  currentStatusIndex: null,
  selectedAuthorized: [],
  setSelectedAuthorized: (selected) => set({ selectedAuthorized: selected }),
  setCurrentStatusIndex: (index) => set({ currentStatusIndex: index }),
  // Optional helper jika mau set langsung dari key dan value
  setCustomer: (customer) => set({ customer }),
  setRequestData: (key, value) =>
    set((state) => ({
      requestData: {
        ...state.requestData,
        [key]: value,
      },
    })),
  resetRequestData: () =>
    set({
      instanceTitle: "",
      requestData: {},
      published: false,
      overallStatus: "in-progress",
    }),

  setOveralStatus: (status) => set({ overallStatus: status }),
  setInstanceTitle: (text) => set({ instanceTitle: text }),
  setRequirement: (currentStatusIndex, inputId, value) => {
    set((state) => {
      const newStatuses = [...state.statuses];

      const currentStatus = newStatuses[currentStatusIndex];

      if (!currentStatus) return { statuses: state.statuses }; // Guard

      newStatuses[currentStatusIndex] = {
        ...currentStatus,
        requirementsData: {
          ...currentStatus.requirementsData,
          [inputId]: value,
        },
      };

      return { statuses: newStatuses };
    });
  },

  setFullRequestData: (newRequestData) => set({ requestData: newRequestData }),
  setStatuses: (statusDataArray) => set({ statuses: statusDataArray }),
  // absensi
}));

export const useCoordinate = create((set) => ({
  status: "Menentukan Lokasi Anda...",
  setStatus: (status) => set({ status }),
  isInside: false,
  setIsInside: (isInside) => set({ isInside }),
  userPos: [],
  setUserPos: (coords) => set({ userPos: coords }),
  //absensi end
}));

export const useUnfinishedList = create((set) => ({
  unfinished: [],
  isLoading: false,
  lastUpdated: null,
  isOpen: false,
  setIsOpen: (bool) => set({ isOpen: bool }),
  setUnfinished: (unfinished) => set({ unfinished, lastUpdated: new Date() }),
  setIsLoading: (isLoading) => set({ isLoading }),
  clearUnfinished: () => set({ unfinished: [], lastUpdated: null }),
}));
