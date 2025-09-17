import mongoose from "mongoose";

const flowInstanceSchema = new mongoose.Schema(
  {
    // Referensi ke template Flow yang digunakan
    instanceTitle: {
      type: String,
      required: true,
    },
    flowTemplate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FlowAndPoint",
      required: true,
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "UserRefrensi",
      required: true,
    },
    requestData: {
      //response request
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    currentStatusIndex: {
      type: Number, // Indeks dari array status di flowTemplate
      default: 0, // Dimulai dari status pertama
    },
    //absensi :
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
    },
    coordsClockIn: {
      type: {
        type: String,
        enum: ["Point"],
        required: true,
      },
      coordinates: {
        type: [Number], // [lng, lat]
        required: true,
      },
    },
    coordsClockOut: {
      type: {
        type: String,
        enum: ["Point"],
      },
      coordinates: {
        type: [Number], // [lng, lat]
      },
    },
    timeClockIn: Date,
    timeClockOut: Date,
    faceClockIn: String, //url
    faceClockOut: String, //url
    noteClockIn: {
      type: String,
      required: true,
    }, //menjadi planning
    noteClockOut: {
      type: String,
      required: true,
    }, //menjadi hasil kunjungan
    isRequestFinished: Boolean,
    statusClockIn: {
      type: String,
      enums: ["out-of-range", "in-range"],
    },
    statusClockOut: {
      type: String,
      enums: ["out-of-range", "in-range"],
    },
    // absensi end
    statuses: [
      {
        statusTitle: {
          type: String,
          required: true,
        },
        statusDesc: {
          type: String,
          required: true,
        },
        requirementsData: {
          type: mongoose.Schema.Types.Mixed, // Objek { [input._id]: value }
          default: {},
        },
        // Properti yang akan berubah seiring berjalannya alur kerja
        completed: {
          type: Boolean,
          default: false,
        },
        completedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "UserRefrensi",
        },
        completedAt: {
          type: Date,
        },
        verdict: {
          //yang nentuin ini adalah approval button
          type: String,
          enum: ["approved", "rejected", "pending"],
          default: "pending",
        },
        rejectedReason: String,
        isPrivateAuthorized: {
          type: Boolean,
          default: false,
        },
      },
    ],
    // Properti tambahan untuk melacak alur kerja secara keseluruhan
    overallStatus: {
      type: String,
      enum: [
        "draft", //ini cuma request tapi tidak public, hanya dirinnya sendiri yg bisa liat, dan requirement/status tidak bisa diisi
        "in-progress", //ini sudah public dan akan memberikan notifikasi sesuai orang yang bertanggung jawab pada currentStatusIndex
        "completed", // ini sudah lewat dan barang sudah didapat
        "rejected", //ini sudah lewat dan request berakhir ditolak
      ],
      default: "draft",
    },
    org: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Org",
      required: true,
    },
    globalIndex: {
      type: String,
      required: true,
    },
  },
  { timestamps: true } // createdAt dan updatedAt untuk setiap permintaan
);

flowInstanceSchema.index({ coordsClockIn: "2dsphere" });
flowInstanceSchema.index({ coordsClockOut: "2dsphere" });

const FlowInstance = mongoose.model("FlowInstance", flowInstanceSchema);
export default FlowInstance;
