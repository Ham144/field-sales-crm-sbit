import { Router } from "express";
import Input from "../models/Input.model.js";
import FlowAndPoint from "../models/FlowAndPoint.model.js";
import FlowInstance from "../models/FlowInstance.model.js";
import mongoose from "mongoose";
import Vendor from "../models/Vendor.model.js";
import authorize from "../middlewares/authorize.js";
import { userService } from "../utils/userServices.js";

const router = Router();

router.post("/createFlow", async (req, res) => {
  const {
    title,
    desc,
    request,
    status,
    isAllowanceModeRequest,
    allowedVendorToRequest,
    allowedSpecificUserToRequest,
    mode,
    logics, //todo
    noApprovalNeeded,
    isClockOutRequired,
  } = req.body;

  if (!title || !desc) {
    return res.status(400).json({ message: "Title and desc required" });
  }

  if (!request || request.length === 0) {
    return res
      .status(400)
      .json({ message: "Form request setidaknya 1 input aktif" });
  }

  if ((!status || status.length === 0) && !noApprovalNeeded) {
    return res
      .status(400)
      .json({ message: "Status setidaknya 1 status aktif" });
  }

  //jika noApprovalNeeded: tidak boleh ada approval/status
  if (noApprovalNeeded) {
    if (status.length !== 0) {
      return res.status(400).json({
        message: "tidak boleh ada status dalam flow jika noApprovalNeeded",
      });
    }
  }

  try {
    const newFlowAndPoint = new FlowAndPoint();
    let inputRequest = [];

    // buang _id nya untuk request menghindari duplikasi
    for (let input of request) {
      const { _id, ...rest } = input; // buang _id
      if (input.tipe === "table") {
        const selectTipeIndex = input?.table.keysType.findIndex(
          (key) => key === "select",
        );

        if (selectTipeIndex !== -1 && input.table.sourceDataList.length === 0) {
          return res.status(400).json({
            message:
              "Di dalam table terdapat tipe select, tapi sourceDataList masih kosong: " +
              input?.title,
          });
        }
      }

      if (
        (input.tipe == "select" || input.tipe == "multipleCheckbox") &&
        !input.sourceData
      ) {
        return res.status(400).json({
          message:
            "Source data harus diisi jika tipe select/multipleCheckbox" +
            " " +
            input?.title,
        });
      }

      const newInput = await Input.create({
        ...rest,
        org: req.user.org, // ✅ Tambahkan ini
      });

      inputRequest.push(newInput._id);
    }

    const statuses = [];
    // Buat status dengan requirements
    for (let statusItem of status) {
      const requirementIds = [];

      //cegah kalau authorized tidak ada pada salah satu status
      if (statusItem?.authorized?.length == 0) {
        return res.status(400).json({
          message:
            "Salah satu status anda buat tidak memiliki orang yang diizinkan untuk approve : " +
            statusItem?.title,
        });
      }

      //cegah tidak ada requirements
      if (statusItem?.requirements?.length == 0) {
        return res.status(400).json({
          message:
            "Salah satu status anda buat tidak memiliki requirement : " +
            statusItem?.title,
        });
      }

      //cegah authorized tidak terdaftar & build snapshots
      const authorizedFound = await userService.findManyByIds(
        statusItem?.authorized,
      );
      if (authorizedFound?.length != statusItem?.authorized.length) {
        return res.status(400).json({
          message:
            "Salah satu status anda buat memiliki akun yang tidak dikenal untuk approve : " +
            statusItem?.title,
        });
      }
      const authorizedSnapshots = authorizedFound.map((u) => ({
        _id: String(u._id),
        username: u.username,
        email: u.email,
        org: String(u.org),
        description: u.description,
      }));

      //buang _id nya menghidani 11000
      for (let requirement of statusItem.requirements) {
        const { _id, ...restReq } = requirement; // buang _id

        if (requirement.tipe === "table") {
          const hasSelectType =
            requirement?.table?.keysType?.includes("select");

          if (
            hasSelectType &&
            (!Array.isArray(requirement.table.sourceDataList) ||
              requirement.table.sourceDataList.length === 0)
          ) {
            return res.status(400).json({
              message:
                "Di dalam table terdapat tipe select, tapi sourceDataList masih kosong: " +
                (statusItem?.title || ""),
            });
          }
        }

        if (
          (requirement.tipe == "select" ||
            requirement.tipe == "multipleCheckbox") &&
          !requirement.sourceData
        ) {
          return res.status(400).json({
            message:
              "Source data harus diisi jika tipe select/multipleCheckbox" +
              " " +
              statusItem?.title,
          });
        }
        const newRequirement = await Input.create({
          ...restReq,
          org: req.user.org, // ✅ Tambahkan ini juga
        });
        requirementIds.push(newRequirement._id);
      }

      statuses.push({
        uuid: statusItem?.uuid, // ✅ Tambahkan uuid dari frontend
        title: statusItem?.title,
        desc: statusItem?.desc,
        authorized: authorizedSnapshots || [],
        completed: false,
        requirements: requirementIds,
      });
    }

    if (
      isAllowanceModeRequest !== "undefined" &&
      isAllowanceModeRequest !== null &&
      isAllowanceModeRequest
    ) {
      newFlowAndPoint.isAllowanceModeRequest = isAllowanceModeRequest;

      if (mode == "vendor") {
        if (!allowedVendorToRequest || allowedVendorToRequest.length === 0) {
          return res.status(400).json({
            error: "Jika Mode vendor aktiv, setidaknya pilih satu vendor",
          });
        }
        // Validasi bahwa semua isi adalah ObjectId valid
        const validVendor = await Vendor.find({
          _id: { $in: allowedVendorToRequest },
        });

        if (validVendor.length !== allowedVendorToRequest.length) {
          return res
            .status(400)
            .json({ error: "Beberapa vendor id tidak valid" });
        }

        newFlowAndPoint.allowedVendorToRequest = allowedVendorToRequest;
        newFlowAndPoint.allowedSpecificUserToRequest = [];
      } else if (mode == "private") {
        if (
          !allowedSpecificUserToRequest ||
          allowedSpecificUserToRequest.length === 0
        ) {
          return res.status(400).json({
            error:
              "Jika Mode private aktiv, setidaknya pilih satu spesifik user",
          });
        }
        // Validasi & build snapshots
        const validUsers = await userService.findManyByIds(
          allowedSpecificUserToRequest,
        );

        if (validUsers.length !== allowedSpecificUserToRequest.length) {
          return res.status(400).json({ error: "Beberapa userId tidak valid" });
        }

        newFlowAndPoint.allowedSpecificUserToRequest = validUsers.map((u) => ({
          _id: String(u._id),
          username: u.username,
          email: u.email,
          org: String(u.org),
          description: u.description,
        }));
        newFlowAndPoint.allowedVendorToRequest = [];
      } else {
        newFlowAndPoint.allowedVendorToRequest = [];
        newFlowAndPoint.allowedSpecificUserToRequest = [];
      }
    } else {
      newFlowAndPoint.isAllowanceModeRequest = false;
      newFlowAndPoint.allowedVendorToRequest = [];
      newFlowAndPoint.allowedSpecificUserToRequest = [];
    }

    // Set data final
    newFlowAndPoint.mode = mode;
    newFlowAndPoint.title = title;
    newFlowAndPoint.desc = desc;
    newFlowAndPoint.request = inputRequest;
    newFlowAndPoint.status = statuses;
    newFlowAndPoint.logics = logics;
    newFlowAndPoint.noApprovalNeeded = noApprovalNeeded;
    newFlowAndPoint.isClockOutRequired = isClockOutRequired;
    const userId = req.user._id;

    if (!userId) return res.status(401).json({ message: "Unauthorized" });
    const meSnapshot = {
      _id: String(req.user._id),
      username: req.user.username,
      email: req.user.email,
      org: String(req.user.org),
      description: req.user.description,
    };
    const existing = newFlowAndPoint.designedBy?.findIndex(
      (d) => String(d?._id) === String(userId),
    );
    if (existing == -1) {
      newFlowAndPoint.designedBy.push(meSnapshot);
    }

    newFlowAndPoint.org = req.user.org;

    await newFlowAndPoint
      .save()
      .then(() => {
        console.log("✅ Berhasil simpan ke Mongo");
        return res.json({
          message: "berhasil menambahkan flow",
          newFlowAndPoint,
        });
      })
      .catch((err) => {
        console.error("❌ Gagal simpan ke Mongo:", err.message);
        return res.status(500).json({ message: err.message });
      });
  } catch (error) {
    console.log("error flowAndPoint.route /createFlow", error.message);
    return res.status(500).json({
      message: error.message,
      error: error.message,
    });
  }
});

router.get("/list/forOwner", authorize, async (req, res) => {
  const { searchKey } = req.query;

  try {
    let query = {
      org: req.user.org, // ✅ Scope tenant
    };

    if (searchKey && searchKey.trim() !== "") {
      query.title = { $regex: searchKey, $options: "i" };
    }

    const rawList = await FlowAndPoint.find(query)
      .select(
        "title desc isAllowanceModeRequest designedBy mode allowedVendorToRequest status",
      )
      .populate("allowedVendorToRequest", "_id name")
      .sort({ createdAt: -1 })
      .lean();

    const flowListFiltered = rawList.map((template) => {
      if (template.isAllowanceModeRequest === false) {
        return {
          ...template,
          allowedVendorToRequest: "all",
        };
      }
      return template;
    });

    return res.status(200).json({
      message: "Berhasil mengambil data flow",
      data: flowListFiltered,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
});

router.get("/list/forRequest", async (req, res) => {
  const { searchKey } = req.query;

  try {
    let query = {
      org: req.user.org, // ✅ Scope tenant
    };

    if (searchKey && searchKey.trim() !== "") {
      query.title = { $regex: searchKey, $options: "i" };
    }

    const rawList = await FlowAndPoint.find(query)
      .select(
        "title desc isAllowanceModeRequest designedBy mode allowedVendorToRequest allowedSpecificUserToRequest status noApprovalNeeded",
      )
      .populate("allowedVendorToRequest", "_id name members")
      .sort({ createdAt: -1 })
      .lean();

    const flowListFiltered = rawList.filter((template) => {
      const userId = req.user?._id?.toString();
      const fullDesc = req.user?.description?.toUpperCase() || "";
      const vendorDescParts = fullDesc.split("_");
      const vendorCandidates = [fullDesc];
      if (vendorDescParts.length > 1) {
        vendorCandidates.push(vendorDescParts[1]);
      }

      if (template.mode === "private") {
        return (
          Array.isArray(template.allowedSpecificUserToRequest) &&
          template.allowedSpecificUserToRequest.some(
            (u) => u?._id?.toString() === userId,
          )
        );
      }

      if (template.mode === "vendor") {
        return (
          Array.isArray(template.allowedVendorToRequest) &&
          template.allowedVendorToRequest.some((ven) => {
            const matchesName = vendorCandidates.includes(
              ven?.name?.toString().toUpperCase(),
            );
            const matchesMember = ven?.members?.some(
              (m) => m?._id?.toString() === userId,
            );
            return matchesName || matchesMember;
          })
        );
      }

      // Sisanya, default ke public
      if (template.mode === "public") {
        return true;
      }

      // Opsional: fallback jika tidak ada mode
      return false;
    });

    return res.status(200).json({
      message: "Berhasil mengambil data flow",
      data: flowListFiltered,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
});

router.get("/list/forLibrary", authorize, async (req, res) => {
  try {
    const flowList = await FlowAndPoint.find({
      org: { $ne: req.user.org },
    })
      //tanpa scope org
      .select("title desc isAllowanceModeRequest  mode") // ⚠️ HAPUS allowedVendorToRequest dari sini
      .populate({
        path: "request",
      })
      .populate({
        path: "status",
      })
      .populate("allowedVendorToRequest", "_id name") // ✅ populate ulang dengan field yg benar
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      message: "Berhasil mengambil data flow",
      data: flowList,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
});

router.get("/getFlowById/:id", async (req, res) => {
  const { id } = req.params;

  if (!id) {
    return res.status(400).json({ message: "ID required" });
  }

  try {
    const flow = await FlowAndPoint.findOne({
      _id: id,
      org: req.user.org, // ✅ Scope tenant
    })
      .populate({
        path: "request",
        populate: [{ path: "sourceData", model: "SourceData" }],
      })
      .populate("status.requirements")
      .populate("status.authorized")
      .populate("designedBy", "username  _id authMethod role");

    if (!flow) {
      return res.status(404).json({ message: "Flow tidak ditemukan" });
    }

    return res.status(200).json({
      message: "Berhasil mengambil data flow",
      data: flow,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
});

function isValidObjectIdStrict(id) {
  return (
    mongoose.Types.ObjectId.isValid(id) &&
    String(new mongoose.Types.ObjectId(id)) === id
  );
}

router.put("/update/:id", async (req, res) => {
  const id = req.params.id;
  const {
    title,
    desc,
    request,
    status,
    isAllowanceModeRequest,
    allowedVendorToRequest,
    allowedSpecificUserToRequest,
    mode,
    logics,
    noApprovalNeeded,
    isClockOutRequired,
  } = req.body;

  // Validasi input dasar
  if (!title || !desc) {
    return res.status(400).json({ message: "Title dan deskripsi diperlukan." });
  }

  if (!request || request.length === 0) {
    return res.status(400).json({
      message: "Form request harus memiliki setidaknya 1 input aktif.",
    });
  }

  if ((!status || status.length === 0) && !noApprovalNeeded) {
    return res.status(400).json({
      message: "Harus ada setidaknya 1 status dalam flow.",
    });
  }

  if (noApprovalNeeded) {
    if (status.length !== 0) {
      return res.status(400).json({
        message: "tidak boleh ada status dalam flow jika noApprovalNeeded",
      });
    }
  }

  try {
    const existingFlow = await FlowAndPoint.findOne({
      _id: id,
      org: req.user.org,
    });
    if (!existingFlow) {
      return res.status(404).json({ message: "Flow tidak ditemukan." });
    }

    //validasi jika isAllowanceModeRequest ada atau tidak
    if (
      isAllowanceModeRequest !== "undefined" &&
      isAllowanceModeRequest !== null &&
      isAllowanceModeRequest
    ) {
      if (mode == "vendor") {
        if (allowedVendorToRequest.length === 0) {
          return res.status(400).json({
            message: "jika mode vendor aktif: setidaknya pilih satu divisi",
          });
        }
        existingFlow.isAllowanceModeRequest = isAllowanceModeRequest;
        existingFlow.allowedVendorToRequest = allowedVendorToRequest;
        existingFlow.allowedSpecificUserToRequest = [];
      } else if (mode == "private") {
        if (allowedSpecificUserToRequest.length === 0) {
          return res.status(400).json({
            message:
              "jika mode private aktif: setidaknya pilih satu specific user",
          });
        }
        //get object of allowedSpecificUserToRequest
        const allowedSpecificUserToRequestObj = await userService.findManyByIds(
          allowedSpecificUserToRequest,
        );
        if (
          allowedSpecificUserToRequestObj.length !==
          allowedSpecificUserToRequest.length
        ) {
          return res.status(400).json({ error: "Beberapa userId tidak valid" });
        }

        existingFlow.allowedSpecificUserToRequest =
          allowedSpecificUserToRequestObj.map((u) => ({
            _id: String(u._id),
            username: u.username,
            email: u.email,
            org: String(u.org),
            description: u.description,
          }));
        existingFlow.isAllowanceModeRequest = isAllowanceModeRequest;
        existingFlow.allowedVendorToRequest = [];
      } else {
        existingFlow.isAllowanceModeRequest = false;
        existingFlow.allowedVendorToRequest = [];
        existingFlow.allowedSpecificUserToRequest = [];
      }
    } else {
      existingFlow.isAllowanceModeRequest = false;
      existingFlow.allowedVendorToRequest = [];
      existingFlow.allowedSpecificUserToRequest = [];
    }

    // Validasi: user saat ini adalah salah satu desainer
    const youAreTheDesigner = existingFlow.designedBy.find(
      (d) => String(d?._id) === String(req.user._id),
    );
    // Buang _id hanya kalau _id memang tidak valid (misal berasal dari frontend bodoh)
    const sanitizedInputs = [];

    for (let input of request) {
      const { _id, ...restInput } = input;

      if (input.tipe === "table") {
        const selectTipeIndex = input?.table.keysType.findIndex(
          (key) => key === "select",
        );

        if (selectTipeIndex !== -1 && input.table.sourceDataList.length === 0) {
          return res.status(400).json({
            message:
              "edit: Di dalam table terdapat tipe select, tapi sourceDataList masih kosong: " +
              input?.title,
          });
        }
      }

      if (isValidObjectIdStrict(_id)) {
        // ✅ Update input yang sudah ada
        await Input.findByIdAndUpdate(
          _id,
          {
            ...restInput,
            updatedAt: new Date(),
          },
          { new: true },
        );
        sanitizedInputs.push(_id); // langsung pakai
      } else {
        const newInput = await Input.create({
          ...restInput, // pastikan _id tidak ikut
          createdBy: req.user._id,
          org: req.user.org,
        });
        sanitizedInputs.push(newInput._id);
      }
    }

    const updatedStatuses = [];
    for (const s of status) {
      const authorizedIds = s.authorized;

      // Validasi user & build snapshots
      const foundUsers = await userService.findManyByIds(authorizedIds);
      if (foundUsers.length !== authorizedIds.length) {
        return res
          .status(400)
          .json({ message: `User tidak valid di status: ${s.title}` });
      }
      const authorizedSnapshots = foundUsers.map((u) => ({
        _id: String(u._id),
        username: u.username,
        email: u.email,
        org: String(u.org),
        description: u.description,
      }));

      const requirementIds = [];

      for (let requirement of s.requirements) {
        const { _id, ...restReq } = requirement;

        if (requirement.tipe === "table") {
          const selectTipeIndex = requirement?.table.keysType.findIndex(
            (key) => key === "select",
          );

          if (
            selectTipeIndex !== -1 &&
            requirement.table.sourceDataList.length === 0
          ) {
            return res.status(400).json({
              message:
                "Di dalam table terdapat tipe select, tapi sourceDataList masih kosong: " +
                requirement?.title,
            });
          }
        }

        if (isValidObjectIdStrict(_id)) {
          // ✅ Update input yang sudah ada
          await Input.findByIdAndUpdate(
            _id,
            {
              ...restReq,
              updatedAt: new Date(),
            },
            { new: true },
          );
          requirementIds.push(_id);
        } else {
          const newRequirement = await Input.create({
            ...restReq,
            createdBy: req.user._id,
            org: req.user.org,
          });
          requirementIds.push(newRequirement._id);
        }
      }

      updatedStatuses.push({
        uuid: s.uuid,
        title: s.title,
        desc: s.desc,
        authorized: authorizedSnapshots,
        requirements: requirementIds,
      });
    }

    // Update flow
    existingFlow.mode = mode;
    existingFlow.title = title;
    existingFlow.desc = desc;
    existingFlow.request = sanitizedInputs;
    existingFlow.status = updatedStatuses;
    existingFlow.logics = logics;
    existingFlow.noApprovalNeeded = noApprovalNeeded;
    existingFlow.isClockOutRequired = isClockOutRequired;

    // Tambahkan desainer baru jika belum ada
    if (!youAreTheDesigner) {
      existingFlow.designedBy.push({
        _id: String(req.user._id),
        username: req.user.username,
        email: req.user.email,
        org: String(req.user.org),
        description: req.user.description,
      });
    }

    await existingFlow.save();

    return res.json({
      message: "Flow berhasil diperbarui.",
    });
  } catch (error) {
    console.error("Error updating flow:", error);
    return res.status(500).json({
      message: "Terjadi kesalahan pada server.",
      error: error.message,
    });
  }
});

router.post("/duplicate/:_id", async (req, res) => {
  const { _id } = req.params;

  try {
    const existingFlow = await FlowAndPoint.findOne({
      _id: _id,
      org: req.user.org,
    });
    if (!existingFlow) {
      return res.status(404).json({ message: "Flow tidak ditemukan." });
    }

    const uniqueAddition =
      " (Copy) " + // Spasi ditambahkan agar ada jarak dengan waktu
      new Date().toLocaleTimeString("id-ID", {
        // Gunakan 'id-ID' untuk format waktu Indonesia (24 jam)
        hour: "2-digit", // Angka 2 digit (misal: 09, 15)
        minute: "2-digit", // Angka 2 digit (misal: 05, 30)
        second: "2-digit", // Angka 2 digit (misal: 07, 45)
        hourCycle: "h23", // Memastikan format 24 jam (00-23)
      });

    await FlowAndPoint.create({
      title: existingFlow.title + uniqueAddition,
      desc: existingFlow.desc,
      request: existingFlow.request,
      status: existingFlow.status,
      designedBy: [req.user._id],
      isAllowanceModeRequest: existingFlow.isAllowanceModeRequest,
      allowedVendorToRequest: existingFlow.allowedVendorToRequest,
      org: req.user.org,
      mode: existingFlow?.mode,
      logics: existingFlow?.logics,
    });

    return res.json({
      message: "Flow berhasil duplikat.",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Terjadi kesalahan server" });
  }
});

router.delete("/delete/:id", async (req, res) => {
  const { id } = req.params;

  try {
    //hapus instances nya
    const query = {
      flowTemplate: id,
      org: req.user.org,
    };

    const deletedInstancesCount = await FlowInstance.countDocuments(query);
    await FlowInstance.deleteMany(query);

    await FlowAndPoint.findOneAndDelete({ _id: id, org: req.user.org });
    return res.json({
      message: `berhasil menghapus data flow${
        deletedInstancesCount > 0 ? " beserta proses yang terkait" : ""
      }`,
      deletedInstancesCount,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Terjadi kesalahan server" });
  }
});

router.post("/clone-from-other-org/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const existingFlow = await FlowAndPoint.findOne({ _id: id })
      .select(
        "title desc isAllowanceModeRequest allowedVendorToRequest mode designedBy request status org",
      )
      .populate({
        path: "status.requirements",
        model: "Input",
      })
      .populate({
        path: "request",
        populate: [{ path: "sourceData", model: "SourceData" }],
      })
      .populate("org", "organizationName");

    if (!existingFlow) {
      return res.status(404).json({ message: "Flow tidak ditemukan." });
    }

    const requests = await Promise.all(
      existingFlow.request?.map(async (request) => {
        const newInput = await Input.create({
          title: request.title,
          help: request.help,
          tipe: request.tipe,
          isNullable: request.isNullable,
          sourceData: request.sourceData,
          table: request.table
            ? {
                keys: request.table.keys || [],
                keysType: request.table.keysType || [],
                sourceDataList: request.table.sourceDataList || [],
              }
            : {},
          org: req.user.org,
        });
        return newInput._id;
      }),
    );

    const statuses = await Promise.all(
      existingFlow.status.map(async (status) => {
        const requirementsIds = await Promise.all(
          status.requirements.map(async (requirement) => {
            const newRequirement = await Input.create({
              title: requirement.title,
              help: requirement.help,
              tipe: requirement.tipe,
              isNullable: requirement.isNullable,
              sourceData: requirement.sourceData,
              table: requirement.table
                ? {
                    keys: requirement.table.keys || [],
                    keysType: requirement.table.keysType || [],
                    sourceDataList: requirement.table.sourceDataList || [],
                  }
                : {},
              org: req.user.org,
            });
            return newRequirement._id;
          }),
        );

        return {
          uuid: status.uuid, // ✅ Tambahkan uuid saat cloning
          title: status.title,
          desc: status.desc,
          authorized: [], // kosongkan saat cloning
          requirements: requirementsIds,
        };
      }),
    );

    await FlowAndPoint.create({
      title:
        existingFlow.title +
        " (cloned template from " +
        existingFlow.org.organizationName +
        ")",
      desc: existingFlow.desc,
      request: requests,
      status: statuses,
      designedBy: existingFlow.designedBy,
      isAllowanceModeRequest: false,
      allowedVendorToRequest: [],
      allowedSpecificUserToRequest: [],
      org: req.user.org,
      mode: "public",
    });

    return res.json({
      message:
        "Flow berhasil di-clone ke organisasi anda dari " +
        existingFlow.org.organizationName,
    });
  } catch (error) {
    console.error("Clone flow error:", error);
    return res.status(500).json({ message: "Terjadi kesalahan server" });
  }
});

export default router;
