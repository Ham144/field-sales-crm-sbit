import mongoose from "mongoose";
import { userSchema } from "./FlowInstance.model.js";

//satu agenda di bagi bagi ke banyak user yang diassign (pakai filter vendor)
//satu agenda tidak terikat ke satu customer
//
const agendaSchema = new mongoose.Schema(
  {
    highlight: {
      // judul pendek saja untuk penamaan agenda
      type: String,
      required: true,
      unique: true,
    },
    tanggal: {
      //kapan agenda akan muncul
      type: Date,
      required: true,
    },
    assignedBy: userSchema,
    assignedFor: [userSchema],
    productTawaran: [
      //ini non-editable, mutasi hanya dengan input tipe put order,
      {
        No: String,
        Brand: String,
        Description: String,
        targetQty: {
          type: Number,
          default: 1,
        },
        realQty: {
          type: Number,
          default: 0,
        }, //tidak perlu dicatat siapa yang ngerjain karena bagi bagi, lebih akurat di hasil tipe put order
      },
    ],
    productWajib: [
      {
        No: String,
        Brand: String,
        Description: String,
        targetQty: {
          type: Number,
          default: 1,
        },
        realQty: {
          type: Number,
          default: 0,
        },
      },
    ],
    todo: [
      //ini editable
      {
        task: { type: String, required: true },
        done: { type: Boolean, default: false },
        doneBy: userSchema,
      },
    ],
    note: String,
    org: {
      //_id only
      type: String,
      required: true,
    },
    attachments: [
      {
        type: String,
      },
    ],
  },
  [{ timestamps: true }]
);

const Agenda = mongoose.model("Agenda", agendaSchema);
export default Agenda;
