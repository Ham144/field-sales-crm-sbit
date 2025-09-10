import axiosInstance from "@/api/axiosInstance";
import { useCoordinate } from "@/store";
import {} from "@tanstack/react-query";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  MapContainer,
  TileLayer,
  Marker,
  CircleMarker,
  Circle,
  Popup,
} from "react-leaflet";

export default function Koordinat({
  refresh = false, //refresh lokasi
  officeLat = -6.1385033,
  officeLng = 106.8264749,
  radius = 50,
}) {
  // Lokasi Customer
  const { status, setStatus, setIsInside, setUserPos, userPos } =
    useCoordinate();

  // Ambil lokasi user
  useEffect(() => {
    setStatus("Menentukan Lokasi Anda...");
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setUserPos([latitude, longitude]);
        },
        (err) => {
          toast.error(err?.message || "Gagal mendapatkan lokasi");
          setStatus("Gagal mendapatkan lokasi");
        }
      );
    } else {
      setStatus("Browser tidak mendukung geolocation");
    }
  }, [refresh, setUserPos, setStatus]);

  useEffect(() => {
    // hitung jarak sederhana (Haversine)
    function getResultHaversine() {
      // Validasi userPos sebelum destructuring
      if (!userPos || !Array.isArray(userPos) || userPos.length < 2) {
        setIsInside(false);
        setStatus("Menunggu lokasi Anda...");
        return;
      }

      const [latitude, longitude] = userPos;

      // Validasi koordinat yang valid
      if (
        typeof latitude !== "number" ||
        typeof longitude !== "number" ||
        isNaN(latitude) ||
        isNaN(longitude)
      ) {
        setIsInside(false);
        setStatus("Koordinat tidak valid");
        return;
      }

      const R = 6371e3;
      const dLat = ((latitude - officeLat) * Math.PI) / 180;
      const dLon = ((longitude - officeLng) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((officeLat * Math.PI) / 180) *
          Math.cos((latitude * Math.PI) / 180) *
          Math.sin(dLon / 2) *
          Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const distance = R * c;

      if (distance <= radius) {
        setStatus("✅ Anda berada di dalam area radius " + radius + "m");
        setIsInside(true);
      } else {
        setStatus("❌ Anda berada di luar area radius " + radius + "m");
        setIsInside(false);
      }
    }

    // Validasi semua parameter sebelum menghitung jarak
    if (
      officeLat &&
      officeLng &&
      userPos &&
      Array.isArray(userPos) &&
      userPos.length >= 2
    ) {
      getResultHaversine();
    } else {
      setIsInside(false);
      setStatus("Menunggu lokasi Anda atau koordinat refrensi...");
    }
  }, [officeLat, officeLng, userPos, radius, setStatus, setIsInside]);

  // Validasi koordinat office sebelum render map
  const isValidOfficeCoords =
    officeLat &&
    officeLng &&
    typeof officeLat === "number" &&
    typeof officeLng === "number" &&
    !isNaN(officeLat) &&
    !isNaN(officeLng);

  return (
    <div>
      <div className="bg-primary rounded-sm text-center w-full py-3 text-white ">
        {status}
      </div>
      <div
        style={{
          height: "200px",
          width: "100%",
          marginTop: "1rem",
          border: "4px solid #4b0082",
        }}
      >
        {isValidOfficeCoords ? (
          <MapContainer
            center={[officeLat, officeLng]}
            zoom={18}
            style={{ height: "100%", width: "100%" }}
          >
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

            {/* Marker Customer */}
            <Marker position={[officeLat, officeLng]}>
              <Popup>Customer Location</Popup>
            </Marker>

            {/* Lingkaran Radius */}
            <Circle
              center={[officeLat, officeLng]}
              radius={radius}
              pathOptions={{ color: "blue", fillOpacity: 0.2 }}
            />
            {/* Marker User */}
            {userPos && Array.isArray(userPos) && userPos.length >= 2 && (
              <CircleMarker center={userPos} radius={5}>
                <Popup>Lokasi Anda</Popup>
              </CircleMarker>
            )}
          </MapContainer>
        ) : (
          <div className="flex items-center justify-center h-full bg-gray-100">
            <p className="text-gray-500">Koordinat customer tidak valid</p>
          </div>
        )}
      </div>
    </div>
  );
}
