import { Router } from "express";
import Agenda from "../models/Agenda.model.js";

const router = Router();
router.post("/create", async (req, res) => {
  const {
    customerId,
    tanggal,
    assignedFor,
    productTawaran,
    productWajib,
    todo,
    note,
    attachments,
  } = req.body;

  try {
    const newAgenda = await Agenda.create({
      customer: customerId,
      tanggal: new Date(tanggal).toISOString(),
      assignedBy: req.user._id,
      assignedFor: assignedFor || [],
      productTawaran:
        productTawaran?.map((item) => ({
          product: item.product,
          targetQty: item.targetQty,
        })) || [],
      productWajib:
        productWajib?.map((item) => ({
          product: item.product,
          targetQty: item.targetQty,
        })) || [],
      todo:
        todo?.map((item) => ({
          task: item.task,
          done: item.done || false,
        })) || [],
      note: note,
      attachments: attachments?.map((attachment) => attachment.data) || [],
      org: req.user.org,
    });

    res.json({ message: "Agenda berhasil dibuat", data: newAgenda });
  } catch (error) {
    console.error("Error creating agenda:", error);
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat menyimpan agenda.",
      error: error.message,
    });
  }
});

router.get("/list", async (req, res) => {
  try {
    const { searchKey } = req.query;

    let query = { org: req.user.org };

    if (searchKey) {
      query = {
        ...query,
        highlight: { $regex: searchKey, $options: "i" },
      };
    }

    const agendas = await Agenda.find(query)
      .populate("assignedBy", "username")
      .populate("assignedFor", "username")
      .sort({ tanggal: -1 })
      .lean();

    return res.json({ data: agendas });
  } catch (error) {
    console.error("Error fetching agendas:", error);
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat mengambil data agenda.",
      error: error.message,
    });
  }
});

router.get("/my-agenda-today", async (req, res) => {
  try {
    const today = new Date();
    const myAgendas = await Agenda.find({
      org: req.user.org,
      tanggal: {
        $gte: today.setHours(0, 0, 0, 0),
        $lt: today.setHours(23, 59, 59, 999),
      },
      assignedFor: {
        $in: [req.user._id],
      },
    })
      .populate("customer", "No Name")
      .populate("assignedBy", "name email")
      .populate("assignedFor", "name email")
      .populate("productWajib.product", "name")
      .sort({ tanggal: -1 });
    return res.json({ data: myAgendas });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

// Update todo item
router.put("/update-todo/:agendaId", async (req, res) => {
  try {
    const { agendaId } = req.params;
    const { todoIndex, done } = req.body;

    const agenda = await Agenda.findOne({
      _id: agendaId,
      org: req.user.org,
    });

    if (!agenda) {
      return res.status(404).json({ message: "Agenda tidak ditemukan" });
    }

    if (todoIndex >= 0 && todoIndex < agenda.todo.length) {
      agenda.todo[todoIndex].done = done;
      await agenda.save();

      return res.json({
        message: "Todo berhasil diperbarui",
        data: agenda,
      });
    } else {
      return res.status(400).json({ message: "Index todo tidak valid" });
    }
  } catch (error) {
    console.error("Error updating todo:", error);
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat memperbarui todo.",
      error: error.message,
    });
  }
});

export default router;
