import React, { useRef, useState, useEffect } from "react";
import { Camera, X, AlertCircle } from "lucide-react";

const CameraModal = ({ isOpen, onClose, onCapture }) => {
  const videoRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [error, setError] = useState(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (isOpen) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [isOpen]);

  const startCamera = async () => {
    setError(null);
    setIsReady(false);
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      setStream(s);
      if (videoRef.current) {
        videoRef.current.srcObject = s;
        videoRef.current.onloadedmetadata = () => {
          setIsReady(true);
        };
      }
    } catch (err) {
      setError(
        "Gagal mengakses kamera. Pastikan Anda memberikan izin kamera dan menggunakan HTTPS.",
      );
      console.error(err);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    setIsReady(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current || !isReady) return;

    const video = videoRef.current;
    const canvas = document.createElement("canvas");

    // Set canvas dimensions to match video stream
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext("2d");

    // Flip horizontal if using front camera for a more natural selfie look
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (blob) {
          const file = new File([blob], `selfie_${Date.now()}.jpg`, {
            type: "image/jpeg",
          });
          onCapture(file);
          onClose();
        }
      },
      "image/jpeg",
      0.85,
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-lg bg-white rounded-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-300">
        {/* Header */}
        <div className="p-5 flex justify-between items-center border-b bg-gray-50">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Camera size={18} className="text-blue-600" />
            </div>
            <h3 className="font-bold text-gray-800">Ambil Foto Selfie</h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-200 rounded-full transition-colors text-gray-500"
          >
            <X size={20} />
          </button>
        </div>

        {/* Camera Feed */}
        <div className="relative aspect-[3/4] bg-neutral-900 overflow-hidden">
          {error ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-8 text-center">
              <div className="p-4 bg-red-500/20 rounded-full mb-4">
                <AlertCircle size={40} className="text-red-400" />
              </div>
              <p className="text-sm font-medium mb-6 opacity-90">{error}</p>
              <button
                onClick={startCamera}
                className="btn btn-primary btn-sm px-6 rounded-full"
              >
                Coba Lagi
              </button>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover scale-x-[-1]"
              />
              {!isReady && (
                <div className="absolute inset-0 flex items-center justify-center bg-neutral-900">
                  <div className="flex flex-col items-center gap-3">
                    <span className="loading loading-spinner loading-lg text-blue-500"></span>
                    <p className="text-white/70 text-sm">
                      Menyiapkan kamera...
                    </p>
                  </div>
                </div>
              )}
              {/* Camera Overlay Guide */}
              {isReady && (
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div className="w-[70%] h-[60%] border-2 border-white/30 rounded-[100px] border-dashed shadow-[0_0_0_9999px_rgba(0,0,0,0.4)]"></div>
                </div>
              )}

              {/* Shutter Button Overlay */}
              {isReady && (
                <div className="absolute bottom-8 left-0 right-0 flex flex-col items-center z-10">
                  <button
                    onClick={capturePhoto}
                    className="group relative flex items-center justify-center"
                  >
                    {/* Outer Ring */}
                    <div className="absolute -inset-3 rounded-full border-4 border-white/30 animate-pulse"></div>
                    {/* Capture Button */}
                    <div className="w-20 h-20 rounded-full bg-white shadow-2xl flex items-center justify-center active:scale-90 transition-all duration-200">
                      <div className="w-16 h-16 rounded-full border-2 border-gray-200 flex items-center justify-center">
                        <Camera size={32} className="text-gray-800" />
                      </div>
                    </div>
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Info */}
        <div className="p-6 flex flex-col items-center bg-gray-900 text-white">
          <p className="text-xs font-bold uppercase tracking-widest opacity-60">
            Selfie Capture
          </p>
          <p className="mt-2 text-[10px] opacity-40">
            Posisikan wajah Anda di dalam area kotak
          </p>
        </div>
      </div>
    </div>
  );
};

export default CameraModal;
