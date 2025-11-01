import { Router } from "express";
import Agenda from "../models/Agenda.model.js";
import { userService } from "../utils/userServices.js";
import { productService } from "../utils/productService.js";
import { toISOStringFlexible } from "../utils/toISOstringFlexible.js";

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
    // build assignedBy snapshot from token or service
    let assignedBySnapshot = null;
    if (req?.user?.username) {
      assignedBySnapshot = {
        _id: String(req.user._id),
        username: req.user.username,
        email: req.user.email,
        org: String(req.user.org),
        description: req.user.description,
      };
    } else {
      const me = await userService.findById(req.user._id);
      assignedBySnapshot = me
        ? {
            _id: String(me._id),
            username: me.username,
            email: me.email,
            org: String(me.org),
            description: me.description,
          }
        : null;
    }

    // build assignedFor snapshots
    let assignedForSnapshots = [];
    if (Array.isArray(assignedFor) && assignedFor.length > 0) {
      const members = await userService.findManyByIds(assignedFor);
      assignedForSnapshots = members.map((m) => ({
        _id: String(m._id),
        username: m.username,
        email: m.email,
        org: String(m.org),
        description: m.description,
      }));
    }

    const newAgenda = await Agenda.create({
      highlight,
      tanggal: new Date(tanggal).toISOString(),
      assignedBy: assignedBySnapshot,
      assignedFor: assignedForSnapshots,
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
      org: String(req.user.org),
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
    // build assignedBy snapshot from token or service
    let assignedBySnapshot = null;
    if (req?.user?.username) {
      assignedBySnapshot = {
        _id: String(req.user._id),
        username: req.user.username,
        email: req.user.email,
        org: String(req.user.org),
        description: req.user.description,
      };
    } else {
      const me = await userService.findById(req.user._id);
      assignedBySnapshot = me
        ? {
            _id: String(me._id),
            username: me.username,
            email: me.email,
            org: String(me.org),
            description: me.description,
          }
        : null;
    }

    // build assignedFor snapshots
    let assignedForSnapshots = [];
    if (Array.isArray(assignedFor) && assignedFor.length > 0) {
      const members = await userService.findManyByIds(assignedFor);
      assignedForSnapshots = members.map((m) => ({
        _id: String(m._id),
        username: m.username,
        email: m.email,
        org: String(m.org),
        description: m.description,
      }));
    }

    const newAgenda = await Agenda.updateOne(
      { _id: agendaId, org: req.user.org },
      {
        $set: {
          highlight,
          tanggal: new Date(tanggal).toISOString(),
          assignedBy: assignedBySnapshot,
          assignedFor: assignedForSnapshots,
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

router.post("/bulk-mutation", async (req, res) => {
  const data = req.body;

  if (!data?.length)
    return res.status(400).json({ message: "Data tidak valid" });

  try {
    for (const item of data) {
      const highlight = item[0];
      const tanggal = item[1];
      const assignedFor = item[2];
      const productTawaran_No = item[3];
      const productTawaran_targetQty = item[4];
      const productWajib_No = item[5];
      const productWajib_targetQty = item[6];
      const todo = item[7];
      const note = item[8];
      const attachments = item[9];

      const assignedForObj =
        assignedFor && (await userService.findByUsername(assignedFor));
      const productTawaranObj = productTawaran_No
        ? await productService.findByNo(productTawaran_No).catch(() => {
            throw Error(`Product ${productTawaran_No} tidak ditemukan`);
          })
        : null;

      const productWajibObj = productWajib_No
        ? await productService.findByNo(productWajib_No).catch(() => {
            throw Error(`Product ${productWajib_No} tidak ditemukan`);
          })
        : null;

      if (productTawaranObj) {
        productTawaranObj.targetQty = productTawaran_targetQty;
      }
      if (productWajibObj) {
        productWajibObj.targetQty = productWajib_targetQty;
      }

      await Agenda.updateOne(
        { highlight: highlight, org: req.user.org },
        {
          $set: {
            highlight: highlight && highlight,
            tanggal: tanggal && toISOStringFlexible(tanggal),
            assignedBy: req.user,
            assignedFor: assignedForObj && assignedForObj,
            productTawaran: productTawaranObj && productTawaranObj,
            productWajib: productWajibObj && productWajibObj,
            todo: {
              task: todo,
            },
            note: note,
            attachments: attachments,
          },
        },
        { new: true, upsert: true }
      );
    }
    return res.json({
      message: "Bulk update mutation berhasil",
    });
  } catch (error) {
    console.error("Error creating agenda:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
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

    const agendas = await Agenda.find(query).sort({ tanggal: -1 }).lean();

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
      // match against embedded user snapshots
      "assignedFor._id": String(req.user._id),
    })
      .sort({ tanggal: -1 })
      .lean();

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
    agenda.todo[todoIndex].doneBy = {
      _id: String(req.user._id),
      username: req.user.username,
      email: req.user.email,
      org: String(req.user.org),
      description: req.user.description,
    };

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
