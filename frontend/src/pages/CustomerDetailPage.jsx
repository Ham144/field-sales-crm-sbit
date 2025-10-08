import CustomerApi from "@/api/CustomerApi";
import Koordinat from "@/components/Koordinat";
import { useMutation, useQuery } from "@tanstack/react-query";
import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Logs, Map, Notebook, Rocket, Image } from "lucide-react";

const CustomerDetailPage = () => {
  const { no } = useParams();
  const [activeTab, setActiveTab] = useState("map"); // Default tab adalah map

  const navigate = useNavigate();
  const { data: CustomerDetail, isPending: isPendingCustomer } = useQuery({
    queryFn: () => CustomerApi.getCustomerDetailInfo(no),
    queryKey: ["getCustomerByNo", no],
  });

  // Tab components
  const renderTabContent = () => {
    switch (activeTab) {
      case "map":
        return (
          <Koordinat
            officeLat={CustomerDetail?.customerData?.location?.coordinates[1]}
            officeLng={CustomerDetail?.customerData?.location?.coordinates[0]}
            radius={50}
            key={"customer-detail"}
          />
        );
      case "visit":
        return (
          <div className="p-4 text-center">
            <h3 className="text-lg font-semibold mb-2">Visit Management</h3>
            <p className="text-gray-600">
              Fitur untuk mengelola kunjungan customer
            </p>
          </div>
        );
      case "sales":
        return (
          <div className="p-4 text-center">
            <h3 className="text-lg font-semibold mb-2">Sales Order</h3>
            <p className="text-gray-600">Fitur untuk mengelola sales order</p>
          </div>
        );
      case "report":
        return (
          <div className="p-4 text-center">
            <h3 className="text-lg font-semibold mb-2">Laporan</h3>
            <p className="text-gray-600">Fitur untuk membuat laporan</p>
          </div>
        );
      case "gallery":
        return (
          <div className="p-4 text-center">
            <h3 className="text-lg font-semibold mb-2">Gallery</h3>
            <p className="text-gray-600">Fitur untuk mengelola galeri foto</p>
          </div>
        );
      default:
        return null;
    }
  };

  if (isPendingCustomer) {
    return <div>Sedang memuat...</div>;
  }

  return (
    <div className="p-4 max-w-3xl mx-auto space-y-4">
      {/* Customer Info Header */}
      <div className="card bg-base-100 shadow-xl">
        <div className="card-body">
          <div className="flex justify-between">
            <button onClick={() => navigate(-1)} className="btn">
              <ArrowLeft />
            </button>
            <h2 className="card-title text-xl">
              {CustomerDetail?.customerData?.Name}
            </h2>
          </div>
          <p className="text-sm text-gray-500 text-end">
            Customer No: {CustomerDetail?.customerData?.No}
          </p>

          <div className="divider"></div>

          <p className="text-sm text-gray-500">
            Created:{" "}
            {new Date(CustomerDetail?.customerData?.createdAt).toLocaleString()}
          </p>
          <p className="text-sm text-gray-500">
            Updated:{" "}
            {new Date(CustomerDetail?.customerData?.updatedAt).toLocaleString()}
          </p>
        </div>
      </div>
      {/* Tab Navigation */}
      <div className="bg-white p-4 rounded-lg shadow-sm">
        <h3 className="text-lg font-semibold mb-4">Sales Menu</h3>
        <div className="grid grid-cols-5 gap-2">
          {[
            { id: "map", icon: Map, label: "Map" },
            { id: "visit", icon: Rocket, label: "Visit" },
            { id: "sales", icon: Logs, label: "Sales Order" },
            { id: "report", icon: Notebook, label: "Laporkan" },
            { id: "gallery", icon: Image, label: "Gallery" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center p-3 rounded-lg transition-all duration-200 ${
                activeTab === tab.id
                  ? "bg-blue-500 text-white shadow-md"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              <tab.icon className="w-5 h-5 mb-1" />
              <span className="text-xs font-medium">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="bg-white p-4 rounded-lg shadow-sm min-h-[400px]">
        {renderTabContent()}
      </div>
    </div>
  );
};

export default CustomerDetailPage;
