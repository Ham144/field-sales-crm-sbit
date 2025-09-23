import { Router } from "express";
import Agenda from "../models/Agenda.model.js";

const router = Router();
router.post("/create", async (req, res) => {
  const {
    highlight,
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
      highlight,
      tanggal: new Date(tanggal).toISOString(),
      assignedBy: req.user._id,
      assignedFor: assignedFor || [],
      productTawaran:
        productTawaran?.map((item) => ({
          No: item.No,
          Brand: item.Brand,
          Description: item.Description,
          targetQty: item.targetQty,
        })) || [],
      productWajib:
        productWajib?.map((item) => ({
          No: item.No,
          Brand: item.Brand,
          Description: item.Description,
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
    if (error.code === 11000) {
      return res
        .status(400)
        .json({ message: "Agenda dengan highlight ini sudah ada" });
    }
    console.error("Error creating agenda:", error);
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat menyimpan agenda.",
      error: error.message,
    });
  }
});

router.put("/update/:agendaId", async (req, res) => {
  const { agendaId } = req.params;

  const {
    highlight,
    tanggal,
    assignedFor,
    productTawaran,
    productWajib,
    todo,
    note,
    attachments,
  } = req.body;

  try {
    const newAgenda = await Agenda.updateOne(
      { _id: agendaId, org: req.user.org },
      {
        $set: {
          highlight,
          tanggal: new Date(tanggal).toISOString(),
          assignedBy: req.user._id,
          assignedFor: assignedFor || [],
          productTawaran:
            productTawaran?.map((item) => ({
              No: item.No,
              Brand: item.Brand,
              Description: item.Description,
              targetQty: item.targetQty,
            })) || [],
          productWajib:
            productWajib?.map((item) => ({
              No: item.No,
              Brand: item.Brand,
              Description: item.Description,
              targetQty: item.targetQty,
            })) || [],
          todo:
            todo?.map((item) => ({
              task: item.task,
              done: item.done || false,
            })) || [],
          note,
          attachments: attachments?.map((attachment) => attachment.data) || [],
        },
      },
      { new: true }
    );

    res.json({ message: "Agenda berhasil di update", data: newAgenda });
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(400)
        .json({ message: "Agenda dengan highlight ini sudah ada" });
    }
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
    const now = new Date();

    // awal hari UTC
    const start = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate(),
        0,
        0,
        0,
        0
      )
    );

    // akhir hari UTC
    const end = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate(),
        23,
        59,
        59,
        999
      )
    );

    const myAgendas = await Agenda.find({
      org: req.user.org,
      tanggal: { $gte: start, $lte: end },
      assignedFor: { $in: [req.user._id] },
    })
      .populate("assignedBy", "name email")
      .populate("assignedFor", "name email")
      .populate("productTawaran")
      .populate("productWajib")
      .populate({
        path: "todo",
        populate: {
          path: "doneBy",
          model: "UserRefrensi",
          select: { username: 1 },
        },
      })
      .sort({ tanggal: -1 });

    return res.json({ data: myAgendas });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

//ini bukan toggle, ini satu arah ga bisa di undo
router.put("/checklist-todo", async (req, res) => {
  const { agendaId, todoId } = req.body;

  try {
    const agenda = await Agenda.findOne({
      _id: agendaId,
      org: req.user.org,
    });

    if (!agenda) {
      return res.status(404).json({ message: "Agenda tidak ditemukan" });
    }

    // Cari todo berdasarkan _id
    const todoIndex = agenda.todo.findIndex(
      (todo) => todo._id.toString() === todoId
    );

    if (todoIndex === -1) {
      return res.status(404).json({ message: "Todo tidak ditemukan" });
    }

    if (agenda.todo[todoIndex].done) {
      return res
        .status(402)
        .json({ message: "Todo Telah diselesaikan oleh yang lain" });
    }

    agenda.todo[todoIndex].done = true;
    agenda.todo[todoIndex].doneBy = req.user._id;

    await agenda.save();
    return res.json({
      message: "Todo berhasil diperbarui",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

router.delete("/delete/:id", async (req, res) => {
  const { id } = req.params;
  if (!id) {
    return res.status(400).json({ message: "Id is required" });
  }

  try {
    const deletedAgenda = await Agenda.findOneAndDelete({
      _id: id,
      org: req.user.org,
    });

    if (!deletedAgenda) {
      return res.status(404).json({ message: "Agenda tidak ditemukan" });
    }

    return res.json({ message: "Agenda berhasil dihapus" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

export default router;
