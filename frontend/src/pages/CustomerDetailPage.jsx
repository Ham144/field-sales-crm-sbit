import CustomerApi from "@/api/CustomerApi";
import Koordinat from "@/components/Koordinat";
import { useMutation, useQuery } from "@tanstack/react-query";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useParams, useSearchParams } from "react-router-dom";

const CustomerDetailPage = () => {
  const { no } = useParams();

  const [customerData, setCustomerData] = useState();

  const { mutateAsync: getCustomerByNo, isPending: isPendingCustomer } =
    useMutation({
      mutationFn: () => CustomerApi.PostCustomerDetailByNo(no),
      mutationKey: ["getCustomerByNo", no],
      onSuccess: (res) => {
        setCustomerData(res.data);
      },
      onError: (err) => {
        toast.error(
          err.response.data.message ||
            "gagal menemukan customer degan cust no tersebut"
        );
      },
    });

  useEffect(() => {
    if (no) getCustomerByNo();
  }, []);

  if (isPendingCustomer) {
    return <div>Sedang memuat...</div>;
  }

  return (
    <div className="p-4 max-w-3xl mx-auto space-y-4">
      {/* Customer Info */}
      <div className="card bg-base-100 shadow-xl">
        <div className="card-body">
          <h2 className="card-title text-xl">{customerData?.Name}</h2>
          <p className="text-sm text-gray-500">
            Customer No: {customerData?.No}
          </p>

          <Koordinat
            officeLat={customerData?.location?.coordinates[1]}
            officeLng={customerData?.location?.coordinates[0]}
            radius={50}
            key={"customer-detail"}
          />

          <div className="divider"></div>

          <p className="text-sm text-gray-500">
            Created: {new Date(customerData?.createdAt).toLocaleString()}
          </p>
          <p className="text-sm text-gray-500">
            Updated: {new Date(customerData?.updatedAt).toLocaleString()}
          </p>
        </div>
      </div>

      {/* Sales Menu */}
      <div className="bg-white p-2 rounded-sm">
        <h3 className="text-lg font-semibold mb-2">Sales Menu</h3>
        <div className="grid grid-cols-3 sm:grid-cols-3 gap-4">
          <button className="btn btn-outline flex flex-col h-20">
            📋 <span className="text-sm mt-1">Visit</span>
          </button>
          <button className="btn btn-outline flex flex-col h-20">
            🛒 <span className="text-sm mt-1">Order</span>
          </button>
          <button className="btn btn-outline flex flex-col h-20">
            ⏱ <span className="text-sm mt-1">History</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default CustomerDetailPage;
