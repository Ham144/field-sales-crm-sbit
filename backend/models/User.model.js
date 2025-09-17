import mongoose from "mongoose";

//ingat ya username boleh sama,  dia bisa punya beberapa akun gitu yang terdaftar di org yg beda
//jadi bisa ada dua akun csi/yafizham yang punya akun di csi dan ril
//oleh karena itu diperlukan pemilihan tenant (org) untuk setiap login agar ga salah masuk karena username sama
const userSchema = new mongoose.Schema(
  //tetap pakai _id ya untuk link, biar bisa populate
  {
    phone: {
      //ini identifikasi utama
      type: String,
    },
    username: {
      type: String,
      required: true,
      unique: true,
    },
    displayName: String,
    role: {
      type: String,
      required: true,
      enum: ["member", "viewer", "owner", "supertenant"], //supertenant hanya ada 1 dan di buat langsung dari database tidak ada fitur yang bisa menetapkan disediakan untuk menjadikan user supertenant
      default: "member", //member setara dengan viewer hanya saja viewer bisa melihat semua proses terlepas dari departmentna
    },
    password: String, //ini untuk authMethod 'app'
    authMethod: {
      type: String,
      required: true,
      enum: ["app", "ldap"],
      default: "ldap",
    },
    org: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Org",
      },
    ],
    description: {
      type: String,
      default: "SMD",
      enums: ["IT", "SMD"],
    },
    otp: String,
    otpExpired: Date,
    otpTried: Number, //maks 5
  },
  { timestamps: true }
);

userSchema.index(
  //pokoknya tidak ada lagi duplikat user bahkan antar organization
  { phone: 1 },
  { unique: true, partialFilterExpression: { phone: { $type: "string" } } }
);

const UserRefrensi = new mongoose.model("UserRefrensi", userSchema);
export default UserRefrensi;
