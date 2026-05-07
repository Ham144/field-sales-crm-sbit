import mongoose from "mongoose";
import { userSchema } from "./FlowInstance.model.js";

//Ingat: INI HANYA TEMPLATE UNTUK EDITOR, untuk penggunaan sebenarnya itu adalah model FlowInstance.model.js
const flowSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      unique: true,
    },
    desc: {
      type: String,
      required: true,
    },
    request: [
      {
        type: String,
        ref: "Input",
      },
    ],
    status: [
      {
        uuid: String,
        title: {
          type: String,
          required: true,
        },
        desc: {
          type: String,
          required: true,
        },
        authorized: [userSchema],
        requirements: [
          {
            type: String,
            ref: "Input",
          },
        ],
      },
    ],
    isAllowanceModeRequest: Boolean, //jika true maka akan cek apakah hanya untuk deparment tertentu. yg coba create request dengan flow template ini terdaftar di allowedVendorToRequest
    mode: {
      //harusnya ini aja bisa gantikan field diatas tapi tunda dulu
      type: String,
      enums: ["public", "private", "vendor"],
      required: true,
    },
    allowedVendorToRequest: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Vendor",
      },
    ],
    allowedSpecificUserToRequest: [userSchema],

    designedBy: [userSchema],
    logics: [
      {
        requirementId: String,
        logicType: String,
        operator: String,
        value: String,
        jumpToStatusUuid: String,
      },
    ],
    noApprovalNeeded: {
      type: Boolean,
      default: false,
      required: true,
    },
    isClockOutRequired: {
      type: Boolean,
      default: true,
    },
    org: {
      //_id only
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

const Flow = mongoose.model("FlowAndPoint", flowSchema);
export default Flow;
