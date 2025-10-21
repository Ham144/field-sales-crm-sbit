import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import PengelolaSideBarMenu from "@/components/PengelolasSideBarMenu";
import { Toaster, toast } from "sonner";
import { FolderSearch, Pencil, Plus, Trash2 } from "lucide-react";
import vendorApi from "@/api/vendorApi";
import { searchAccount } from "@/api/authApi";

const VendorManagement = () => {
  const queryClient = useQueryClient();
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [name, setName] = useState("");
  const modalRef = React.useRef(null);
  const [members, setMembers] = useState([]);

  const { data: vendors, isLoading: isLoadingVendors } = useQuery({
    queryKey: ["vendors"],
    queryFn: vendorApi.getAllvendor,
  });

  const [searchKeyUserName, setSearchKeyUserName] = useState("");
  const { data: users } = useQuery({
    queryKey: ["users", searchKeyUserName],
    queryFn: async () => await searchAccount({ username: searchKeyUserName }),
  });

  const { mutateAsync: createVendorMutation } = useMutation({
    mutationKey: ["vendors"],
    mutationFn: async (data) => await vendorApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries("vendors");
      setMembers([]);
      modalRef.current.close();
      setSearchKeyUserName("");
    },
    onError: (er) => {
      toast.error(er?.response?.data?.message || "Gagal membuat vendor");
    },
  });

  const { mutateAsync: editVendorMutation } = useMutation({
    mutationFn: async ({ id, data }) => await vendorApi.edit(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries("vendors");
      modalRef.current.close();
      setSearchKeyUserName("");
    },
    onError: (er) => {
      toast.error(er?.response?.data?.message || "Gagal mengubah vendor");
    },
  });

  const handleCreate = () => {
    setSelectedVendor(null);
    setName("");
    setMembers([]);
    modalRef.current.showModal();
  };

  const handleEdit = (vendor) => {
    setSelectedVendor(vendor);
    setName(vendor.name);
    setMembers(vendor.members?.map((m) => m._id) || []);
    modalRef.current.showModal();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const vendorData = { name: name.toUpperCase(), members };
    if (selectedVendor) {
      editVendorMutation({
        id: selectedVendor._id,
        data: vendorData,
      });
    } else {
      createVendorMutation(vendorData);
    }
  };

  const handleCheckboxChange = (user) => {
    if (members.includes(user._id)) {
      setMembers(members.filter((id) => id !== user._id));
    } else {
      setMembers([...members, user._id]);
    }
  };

  if (isLoadingVendors) {
    return (
      <div className="flex w-full justify-center items-center min-h-screen">
        <span className="loading loading-ring loading-lg"></span>
      </div>
    );
  }

  return (
    <PengelolaSideBarMenu>
      <div className="container mx-auto p-4 md:p-8 lg:p-12">
        {/* Vendor Management Card */}
        <div className="card backdrop shadow-xl p-6 md:p-8">
          <div className="flex justify-between items-center mb-6 flex-wrap">
            <h1 className="text-3xl  text-primary font-semibold">
              Vendor Management
            </h1>
            <button
              onClick={handleCreate}
              className="btn btn-primary text-white rounded-lg btn-md md:btn-lg transform transition-transform duration-200 hover:scale-105 shadow-lg"
            >
              <Plus />
              Create New Vendor
            </button>
          </div>

          {/* Table Section */}
          <div className="backdrop rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                {/* Table Head */}
                <thead className="">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Vendor Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Members Preview
                    </th>

                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>

                {/* Table Body */}
                <tbody className="backdrop divide-y divide-gray-200">
                  {vendors?.map((vendor) => (
                    <tr
                      key={vendor._id}
                      className="hover:bg-gray-50 transition-colors duration-150"
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-blue-600 font-medium">
                              {vendor.name?.charAt(0).toUpperCase()}
                            </span>
                          </div>

                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">
                              {vendor.name}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1">
                          {vendor.members.slice(0, 3).map((member, index) => (
                            <span
                              key={member._id}
                              className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                            >
                              {member.username}
                            </span>
                          ))}
                          {vendor.members.length > 3 && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                              +{vendor.members.length - 3} more
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex justify-end space-x-2">
                          <button
                            onClick={() => handleEdit(vendor)}
                            className="inline-flex items-center px-3 py-1.5 border border-blue-300 rounded-md shadow-sm text-sm font-medium text-blue-700 bg-white hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all"
                          >
                            <Pencil className="h-4 w-4 mr-1.5" />
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {/* Empty State */}
                  {Array.isArray(vendors) && vendors.length === 0 && (
                    <tr>
                      <td colSpan="2" className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center justify-center">
                          <FolderSearch className="h-12 w-12 text-gray-400 mb-3" />
                          <h3 className="text-lg font-medium text-gray-900 mb-1">
                            No vendors found
                          </h3>
                          <p className="text-sm text-gray-500">
                            Create your first vendor to get started
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Modal for Create/Edit Vendor */}
        <dialog ref={modalRef} className="modal modal-bottom sm:modal-middle">
          <Toaster position="top-center" />{" "}
          {/* Assuming Toaster is for notifications */}
          <div className="modal-box p-6 sm:p-8 bg-white rounded-lg shadow-2xl">
            <h3 className="font-bold text-2xl text-gray-800 mb-4 ">
              {selectedVendor ? "Edit Vendor" : "Create New Vendor"}
            </h3>
            <form onSubmit={handleSubmit}>
              {/* Vendor Name Input */}
              <div className="form-control mb-4">
                <label className="label" htmlFor="name">
                  <span className="label-text text-gray-700 font-medium">
                    Vendor Name
                  </span>
                </label>
                <input
                  type="text"
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input input-bordered w-full focus:ring-2 focus:ring-primary focus:border-transparent transition-all duration-200"
                  placeholder="e.g., AMAZON, NVIDIA"
                  required
                />
                <label className="label" htmlFor="name">
                  <span className="label-text text-gray-700 font-medium">
                    Search Username
                  </span>
                </label>
                <input
                  type="text"
                  id="searchKeyUsername"
                  value={searchKeyUserName}
                  onChange={(e) => setSearchKeyUserName(e.target.value)}
                  className="input input-bordered w-full focus:ring-2 focus:ring-primary focus:border-transparent transition-all duration-200"
                  placeholder="masukkan calon member"
                />

                <div className="flex flex-col p-2 rounded-sm">
                  {users?.length &&
                    users?.map((user) => (
                      <div className="flex w-full p-2 rounded-sm border-b-2  justify-between">
                        <label htmlFor="">{user.username}</label>
                        <input
                          type="checkbox"
                          checked={members.includes(user._id)}
                          className="checkbox"
                          onChange={() => handleCheckboxChange(user)}
                          name={user.username}
                        />
                      </div>
                    ))}
                </div>
              </div>

              {/* Modal Actions */}
              <div className="modal-action mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  className="btn btn-ghost btn-outline transform transition-transform duration-200 hover:scale-105"
                  onClick={() => {
                    modalRef.current.close();
                    setSearchKeyUserName("");
                    setMembers([]);
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary  transform transition-transform duration-200 hover:scale-105 text-white rounded-md"
                >
                  {selectedVendor ? "Save Changes" : "Create Vendor"}
                </button>
              </div>
            </form>
          </div>
        </dialog>
      </div>
    </PengelolaSideBarMenu>
  );
};

export default VendorManagement;
