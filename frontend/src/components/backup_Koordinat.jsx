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
  const [userPos, setUserPos] = useState(null);
  const { status, setStatus, isInside, setIsInside } = useCoordinate();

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
  }, [refresh]);

  useEffect(() => {
    // hitung jarak sederhana (Haversine)
    function getResultHaversine() {
      const [latitude, longitude] = userPos;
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
        setStatus("✅ Anda berada di dalam area radius" + radius + "m");
        setIsInside(true);
      } else {
        setStatus("❌ Anda berada di luar area radius " + radius + "m");
        setIsInside(false);
      }
    }
    if (officeLat && officeLng && userPos) {
      getResultHaversine();
    } else {
      setIsInside(false);
      setStatus("Menunggu lokasi Anda atau koordinat kantor...");
    }
  }, [officeLat, officeLng, userPos, radius]);

  return (
    <div>
      <div className="badge badge-primary text-center w-full py-3 text-white ">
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
        <MapContainer
          center={[officeLat, officeLng]}
          zoom={18}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

          {/* Marker Kantor */}
          <Marker position={[officeLat, officeLng]}>
            <Popup>Kantor</Popup>
          </Marker>

          {/* Lingkaran Radius */}
          <Circle
            center={[officeLat, officeLng]}
            radius={radius}
            pathOptions={{ color: "blue", fillOpacity: 0.2 }}
          />
          {/* Marker User */}
          {userPos && (
            <CircleMarker center={userPos} radius={5}>
              <Popup>Lokasi Anda</Popup>
            </CircleMarker>
          )}
        </MapContainer>
      </div>
    </div>
  );
}
