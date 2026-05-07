import { Router } from "express";

import FlowInstance from "../models/FlowInstance.model.js";
import FlowAndPoint from "../models/FlowAndPoint.model.js";
import mongoose from "mongoose";
import { sendApprovalRequestEmail } from "../utils/emailService.js";
import generateGlobalIndex from "../utils/generateGlobalIndex.js";
import DownloadedProcess from "../models/DownloadedProcess.model.js";
import generateExcelFile from "../utils/generateExcelFile.js";
import checkOperator from "../utils/checkingOperator.js";
import ExcelJS from "exceljs";
import Customer from "../models/Customer.model.js";
import { userService } from "../utils/userServices.js";
import salesOrderService from "../utils/sendSalesOrderService.js";
import safeGet from "../utils/safeGetUtil.js";
import checkSameCustomerAgain from "../utils/checkSameCustomerAgain.js";
import Vendor from "../models/Vendor.model.js";
import CustomerVisitBook from "../models/CustomerVisitBook.model.js";
import axios from "axios";

const router = Router();

// Helper untuk membaca baris putOrder dari struktur terbaru (hanya pakai tableData)
function getPutOrderRows(raw) {
  if (raw && typeof raw === "object" && Array.isArray(raw.tableData)) {
    return raw.tableData;
  }
  if (Array.isArray(raw)) {
    // fallback legacy: masih mendukung array lama
    return raw;
  }
  return [];
}

export async function checkDuplidateGlobalIndex(globalIndex) {
  const duplicatedGlobalIndex = await FlowInstance.findOne({
    globalIndex: globalIndex,
  }).lean();

  if (duplicatedGlobalIndex) {
    return true;
  } else {
    return false;
  }
}

//ini tidak dipakai lagi sebagaigantinya /edit/:instanceId  yg jadi fungsi utama
router.post("/request/new", async (req, res) => {
  const {
    instanceTitle,
    flowTemplateId,
    overallStatus,
    requestData,
    selectedAuthorized,
  } = req.body;

  if (!selectedAuthorized?.length) {
    return res.status(400).json({
      message: "selectedAuthorized setidaknya satu diisi.",
    });
  }

  // 1. Validasi awal untuk keberadaan data utama
  if (!instanceTitle || !flowTemplateId || !overallStatus || !requestData) {
    return res.status(400).json({
      message:
        "instanceTitle, flowTemplateId, overallStatus, dan requestData wajib diisi.",
    });
  }

  try {
    const userId = req.user._id;
    const fullDesc = req.user?.description?.toUpperCase() || "";
    const vendorDescParts = fullDesc.split("_");
    const vendorNameHint = vendorDescParts.length > 1 ? vendorDescParts[1] : fullDesc;
    const vendorNameHintFull = fullDesc;
    // build requestedBy snapshot from token or service
    const requestedBySnapshot = req?.user?.username
      ? {
          _id: String(req.user._id),
          username: req.user.username,
          email: req.user.email,
          org: String(req.user.org),
          description: req.user.description,
        }
      : (() => null)();
    const globalIndex = await generateGlobalIndex(req, "globalIndex");

    //cari vendor saya
    let myvendor = await Vendor.findOne({
      org: req.user.org,
      "members._id": String(userId),
    });

    if (!myvendor && (vendorNameHint || vendorNameHintFull)) {
      myvendor = await Vendor.findOne({
        org: req.user.org,
        $or: [
          { name: vendorNameHint },
          { name: vendorNameHintFull },
          { name: vendorNameHint?.toUpperCase() },
          { name: vendorNameHintFull?.toUpperCase() },
        ],
      });
    }

    if (!myvendor) {
      return res.status(400).json({
        message: "Vendor tidak ditemukan untuk akun ini",
      });
    }

    const isVendorInclude = await FlowAndPoint.findOne({
      _id: flowTemplateId,
      org: req.user.org,
      allowedVendorToRequest: { $in: [myvendor._id] },
    }).lean();

    const isUserPrivateInclude = await FlowAndPoint.findOne({
      _id: flowTemplateId,
      org: req.user.org,
      "allowedSpecificUserToRequest._id": String(userId),
    });

    const template = await FlowAndPoint.findOne({
      _id: flowTemplateId,
      org: req.user.org,
    }).populate([
      { path: "request" }, // Populate dokumen Input di dalam array request
      { path: "status.authorized" }, // Populate user refrensi jika perlu
    ]);

    if (!template) {
      return res.status(400).json({ message: "Flow template tidak ditemukan" });
    }
    //validasi apakah si user boleh untuk buat request
    if (template.isAllowanceModeRequest) {
      if (template.mode === "private") {
        if (!isUserPrivateInclude) {
          return res.status(400).json({
            message:
              "Flow template ini private dan anda tidak memiliki autorisasi untuk melakukan request ini",
          });
        }
      }
      if (template.mode == "vendor") {
        if (!isVendorInclude) {
          return res.status(400).json({
            message: "Vendor anda tidak terdaftar untuk melakukan request ini",
          });
        }
      }
    }
    // 3. PENYELESAIAN MASALAH UTAMA: Gunakan loop `for...of` untuk validasi
    // Loop `for...of` akan 'menunggu' (pause) pada setiap `await` di dalamnya.
    // Kita juga langsung menggunakan hasil populate, tidak perlu query ke DB lagi.
    for (const inputField of template.request) {
      // `inputField` sekarang adalah dokumen 'Input' yang lengkap, bukan hanya ID.
      if (!inputField.isNullable) {
        // Cek jika field yang wajib diisi tidak ada di requestData atau nilainya kosong
        const value = requestData[inputField._id.toString()];
        if (value === undefined || value === null || value === "") {
          // Berikan pesan error yang lebih jelas menggunakan judul dari template
          return res.status(400).json({
            message: `Input '${
              inputField.title || inputField._id
            }' wajib diisi.`,
          });
        }
      }
    }

    // 4. PENINGKATAN: Inisialisasi array `statuses` untuk FlowInstance baru
    // Berdasarkan `status` dari `flowTemplate`

    // Check if there's a putOrder field that requires no approval
    const putOrderField = (template.request || []).find(
      (r) => r.tipe === "putOrder",
    );
    const noApprovalNeeded = putOrderField && overallStatus === "in-progress";

    const statusesFromTemplate = noApprovalNeeded
      ? [] // No approval needed for putOrder with in-progress status
      : template.status.map((s) => ({
          statusTitle: s.title,
          statusDesc: s.desc,
          requirementsData: {}, // Default kosong
          completed: false,
          verdict: "pending",
          isPrivateAuthorized: template.isPrivateRequest,
        }));

    // 5. Jika semua validasi berhasil, buat instance baru
    const flowInstance = await FlowInstance.create({
      instanceTitle: instanceTitle,
      flowTemplate: flowTemplateId,
      requestedBy: requestedBySnapshot,
      requestData: requestData,
      overallStatus: overallStatus,
      statuses: statusesFromTemplate, // Tambahkan status yang sudah diinisialisasi
      currentStatusIndex: 0, // Mulai dari index 0
      org: req.user.org,
      vendor: myvendor._id,
      globalIndex: globalIndex,
    });

    // --- Start Email Notification Logic for First Approver (yang dipilih) ---
    try {
      if (flowInstance.overallStatus === "in-progress") {
        let nextApprovers = selectedAuthorized;

        nextApprovers = await userService.findManyByIds(nextApprovers);

        if (nextApprovers.length > 0) {
          await sendApprovalRequestEmail(
            nextApprovers,
            flowInstance,
            req?.user?.username || "System (Initial Request)",
          );
        }
      }

      return res
        .status(201) // Gunakan 201 Created untuk resource baru
        .json({ message: "Flow instance berhasil dibuat", data: flowInstance });
    } catch (emailError) {
      return res.status(500).json({
        message: "Terjadi kesalahan saat mengirim email",
        error: emailError,
      });
    }
  } catch (error) {
    // Tangani kemungkinan error duplikasi `instanceTitle` jika ada unique index
    if (error.code === 11000) {
      return res.status(409).json({
        message: `Instance dengan judul '${instanceTitle}' sudah ada.`,
        error: error,
      });
    }
    console.log("Error saat membuat flow instance:", error);
    return res
      .status(500)
      .json({ message: "Internal Server Error", error: error.message });
  }
});

//untuk edit flow
//  yg telah dibuat
//MAIN
router.put("/edit/:instanceId", async (req, res) => {
  try {
    const { instanceId } = req.params;
    const {
      instanceTitle,
      overallStatus,
      requestData,
      clockOutData,
      faceClockIn,
      forceFinished,
    } = req.body;

    // Validasi: jika ada clockOutData tapi faceClockOut kosong
    if (clockOutData && !clockOutData.faceClockOut) {
      return res.status(400).json({
        message:
          "Foto wajah Clock Out tidak ditemukan, silahkan ambil foto wajah saat clock out",
      });
    }

    // Validasi instanceId
    if (!instanceId) {
      return res.status(400).json({
        message: "Instance ID diperlukan",
      });
    }

    // Validasi format ObjectId
    if (!mongoose.isValidObjectId(instanceId)) {
      return res.status(400).json({
        message: "Format Instance ID tidak valid",
      });
    }

    // Cari flow instance yang ada
    const flowInstance = await FlowInstance.findOne({
      _id: new mongoose.Types.ObjectId(instanceId),
      org: req.user.org,
    })
      .populate({
        path: "flowTemplate",
        select: "status.authorized",
      })
      .populate("customer", "Name No location");

    if (!flowInstance) {
      return res.status(404).json({
        message: "Flow instance tidak ditemukan",
      });
    }

    // Extract clockOutData jika ada
    let timeClockOut, faceClockOut, noteClockOut, coordsClockOut, isInside;
    if (clockOutData) {
      ({ timeClockOut, faceClockOut, noteClockOut, coordsClockOut, isInside } =
        clockOutData);

      // Normalisasi format koordinat clock out
      if (coordsClockOut) {
        if (
          coordsClockOut.type === "Point" &&
          Array.isArray(coordsClockOut.coordinates) &&
          coordsClockOut.coordinates.length === 2
        ) {
          const [lng, lat] = coordsClockOut.coordinates;
          // Validasi koordinat yang valid untuk MongoDB
          if (
            typeof lng === "number" &&
            typeof lat === "number" &&
            lng >= -180 &&
            lng <= 180 &&
            lat >= -90 &&
            lat <= 90
          ) {
            // Format GeoJSON sudah benar, langsung gunakan
            flowInstance.coordsClockOut = coordsClockOut;
          } else {
            console.error("Invalid coordinates:", coordsClockOut.coordinates);
            return res.status(400).json({
              message: "Koordinat tidak valid",
            });
          }
        } else if (
          Array.isArray(coordsClockOut) &&
          coordsClockOut.length === 2
        ) {
          const [lat, lng] = coordsClockOut;
          // Validasi koordinat yang valid untuk MongoDB
          if (
            typeof lng === "number" &&
            typeof lat === "number" &&
            lng >= -180 &&
            lng <= 180 &&
            lat >= -90 &&
            lat <= 90
          ) {
            // Format array sederhana [lat, lng], konversi ke GeoJSON [lng, lat]
            flowInstance.coordsClockOut = {
              type: "Point",
              coordinates: [lng, lat], // [lat, lng] -> [lng, lat]
            };
          } else {
            console.error("Invalid coordinates:", coordsClockOut);
            return res.status(400).json({
              message: "Koordinat tidak valid",
            });
          }
        }
      }
    }

    // Tentukan apakah sudah selesai atau hanya ingin mengupdate
    // Jika ada data clock out lengkap, maka request sudah selesai
    if ((timeClockOut && faceClockOut && coordsClockOut) || forceFinished) {
      flowInstance.isRequestFinished = true;
      if (forceFinished) {
        flowInstance.timeClockOut = new Date().toISOString();
      }
    }

    // Update data yang dikirim
    const updatedData = {
      instanceTitle,
      overallStatus,
      requestData,
      timeClockOut,
      faceClockOut,
      noteClockOut,
      isInside,
      faceClockIn,
    };

    // Update hanya field yang tidak undefined
    Object.keys(updatedData).forEach((key) => {
      if (updatedData[key] !== undefined) {
        // Defensive check for image fields to prevent CastError
        if (
          (key === "faceClockIn" || key === "faceClockOut") &&
          typeof updatedData[key] !== "string"
        ) {
          console.warn(
            `Attempted to set ${key} with non-string value:`,
            updatedData[key],
          );
          return; // Skip this field
        }
        flowInstance[key] = updatedData[key];
      }
    });

    // Derive statusClockOut from isInside when provided
    if (typeof isInside !== "undefined") {
      flowInstance.statusClockOut = isInside ? "in-range" : "out-of-range";
    }

    // Jika request sudah selesai, lakukan validasi lengkap
    if (flowInstance.isRequestFinished) {
      // Ambil template untuk validasi
      const template = await FlowAndPoint.findOne({
        org: req.user.org,
        _id: flowInstance.flowTemplate, // gunakan flowTemplate dari instance yang sudah ada
      }).populate("request");

      if (!template) {
        return res.status(404).json({ message: "Flow template not found" });
      }

      // Validasi Clock Out jika diwajibkan
      if (template.isClockOutRequired !== false) {
        if (
          !flowInstance.timeClockOut ||
          !flowInstance.faceClockOut ||
          !flowInstance.coordsClockOut
        ) {
          flowInstance.isRequestFinished = false; // Reset status jika belum clock out
          return res.status(400).json({
            message:
              "Clock Out (Ambil Foto & Lokasi) wajib dilakukan sebelum menyelesaikan e-form ini.",
          });
        }
      }

      // Validasi required fields
      for (const inputField of template.request) {
        if (!inputField.isNullable) {
          const value = requestData[inputField._id.toString()];
          if (value === undefined || value === null || value === "") {
            return res.status(400).json({
              message: `Input '${
                inputField.title || inputField._id
              }' wajib diisi.`,
            });
          }
        }
      }

      // Update statuses jika belum ada
      if (!flowInstance.statuses || flowInstance.statuses.length === 0) {
        const statusesFromTemplate = (template.status || []).map((s) => ({
          statusTitle: s.title,
          statusDesc: s.desc,
          requirementsData: {},
          completed: false,
          verdict: "pending",
          isPrivateAuthorized: template.isPrivateRequest,
        }));
        flowInstance.statuses = statusesFromTemplate;
        flowInstance.currentStatusIndex = 0;
      }
      // --- Email Notification Dihilanngkan---

      //update customer recomendation jika ada
      // cari input bertipe "putOrder" pada template
      const putOrderField = (template.request || []).find(
        (r) => r.tipe === "putOrder",
      );

      const date = new Date();
      const today = new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
      );

      const isFound = await CustomerVisitBook.findOne({
        visitDate: {
          $gte: today,
          $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000),
        },
        isVisited: false,
        username: req.user.username,
        customer: flowInstance.customer._id,
      });
      if (!isFound) {
        console.log("Customer visit book not found");
      }
      const visitBookEdited = await CustomerVisitBook.updateOne(
        {
          visitDate: {
            $gte: today,
            $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000),
          },
          isVisited: false,
          username: req.user.username,
          customer: flowInstance.customer._id,
        },
        {
          $set: {
            isVisited: true,
          },
        },
      );
      if (!visitBookEdited) {
        console.log(
          "mencoba update visit book di masa depan, karena gagal menemukan yg hari ini",
        );
        //code disni
      }

      if (putOrderField) {
        const putOrderRows = getPutOrderRows(
          flowInstance.requestData?.[putOrderField._id.toString()],
        );

        const putOrderMetadata =
          flowInstance.requestData?.[putOrderField._id.toString()];

        const normalizedRows = Array.isArray(putOrderRows)
          ? putOrderRows.map((row) => {
              if (row && Array.isArray(row.values)) {
                const [no, brand, description, qty] = row.values;
                return { no, brand, description, qty };
              }
              return row;
            })
          : [];

        // Check if this is a putOrder that needs no approval
        // Logic: if there's putOrder field and request is finished, process it directly
        const noApprovalNeeded =
          putOrderField &&
          flowInstance.overallStatus === "in-progress" &&
          template.noApprovalNeeded;

        if (normalizedRows.length > 0 && noApprovalNeeded) {
          const customerNo = flowInstance?.customer?.No;
          if (customerNo) {
            const products = normalizedRows.map((row) => ({
              No: row.no,
              qty: row.qty,
              brand: row.brand,
              description: row.description,
            }));

            // Convert date format from YYYY-MM-DD to dd/mm/yyyy
            let formattedDeliveryDate = putOrderMetadata?.RequestDeliveryDate;
            if (formattedDeliveryDate) {
              try {
                const date = new Date(formattedDeliveryDate);
                if (!isNaN(date.getTime())) {
                  const day = String(date.getDate()).padStart(2, "0");
                  const month = String(date.getMonth() + 1).padStart(2, "0");
                  const year = date.getFullYear();
                  formattedDeliveryDate = `${day}/${month}/${year}`;
                }
              } catch (error) {
                console.error("Error formatting date:", error);
                formattedDeliveryDate = null;
              }
            }

            const { success, error } = await salesOrderService.sendSalesOrder({
              customerNo,
              keterangan:
                putOrderMetadata?.Keterangan || flowInstance.globalIndex,
              products,
              requestDeliveryDate: formattedDeliveryDate,
              userInfo: req.user,
            });

            if (!success) {
              return res.status(400).json({
                message: JSON.stringify(error),
              });
            }

            if (success) {
              flowInstance.overallStatus = "completed";
            } else {
              //batalkan muncul di process ada put order gagal
              flowInstance.isRequestFinished = false;
            }
          }
        }

        // Update customer recommendations
        if (normalizedRows.length > 0) {
          //bersihkan recomendations > 90days
          const recomendationSet = new Set(
            flowInstance?.customer?.recomendations
              ?.filter(
                (item) => item.UpdatedAt > Date.now() - 90 * 24 * 60 * 60,
              )
              ?.map((item) => item.No),
          );
          normalizedRows.forEach((item) => {
            if (!recomendationSet.has(item.no)) {
              recomendationSet.add(item.no);
            }
          });

          const newRecomendations = normalizedRows
            .filter((item) => {
              return !recomendationSet.has(item.no);
            })
            .map((item) => {
              return {
                No: item.no,
                UpdatedAt: Date.now(),
                Brand: item.brand,
                Description: item.description,
                PreviousQuantity: item.qty,
              };
            });

          await Customer.updateOne(
            { _id: flowInstance.customer._id, org: req.user.org },
            {
              recomendations: [
                ...(flowInstance?.customer?.recomendations ?? []),
                ...(newRecomendations ?? []),
              ],
            },
          );
        }
      } else {
        flowInstance.overallStatus = "completed";
      }
    }

    // Simpan perubahan
    await flowInstance.save();

    return res.json({
      message: flowInstance.isRequestFinished
        ? "Request berhasil diselesaikan dan dikirim untuk approval"
        : "Request berhasil diupdate",
      data: flowInstance,
    });
  } catch (error) {
    console.log("Error saat mengupdate flow instance:", error);
    return res
      .status(500)
      .json({ message: "Internal Server Error", error: error.message });
  }
});

router.patch("/background/update-image/:instanceId", async (req, res) => {
  const { instanceId } = req.params;
  const { faceClockIn, faceClockOut } = req.body;

  try {
    const updateFields = {};

    if (faceClockIn !== undefined) {
      updateFields.faceClockIn = faceClockIn;
    }

    if (faceClockOut !== undefined) {
      updateFields.faceClockOut = faceClockOut;
    }

    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({ message: "No fields to update" });
    }

    await FlowInstance.updateOne({ _id: instanceId }, { $set: updateFields });

    return res.json({ message: "url updated" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Internal Server Error",
      error: error.message,
    });
  }
});

//light mode list
router.get("/getFlowInstanceList/:instanceId?", async (req, res) => {
  try {
    const { instanceId } = req.params;
    const {
      flowTemplateCategory,
      overallStatus,
      requestedBy,
      requestDate,
      isMyRequestOnly,
      isMyVendorOnly,
      limit = "10",
      page = "1",
      search,
    } = req.query;

    const isMyRequest = isMyRequestOnly === "true";
    const isMyVendor = isMyVendorOnly === "true";

    const limitNum = Math.max(1, parseInt(limit) || 10);
    const pageNum = Math.max(1, parseInt(page) || 1);

    // Base query
    const finalQuery = {
      org: req.user.org,
      isRequestFinished: true,
    };

    // -------------------------------------------
    // 1. Override by instanceId (highest priority)
    // -------------------------------------------
    if (instanceId) {
      finalQuery._id = new mongoose.Types.ObjectId(instanceId);
    }

    // -------------------------------------------
    // 2. Tab Mode Filter
    // -------------------------------------------
    if (!instanceId) {
      if (isMyRequest) {
        // My Request mode
        finalQuery["requestedBy._id"] = req.user._id;
      } else if (isMyVendor) {
        // My Vendor mode
        const vendor = await Vendor.findOne({
          org: req.user.org,
          "members._id": req.user._id,
        });

        const authorizedTemplateIds = await FlowAndPoint.find({
          org: req.user.org,
          "status.authorized._id": req.user._id,
        }).distinct("_id");

        let vendorTemplates = [];

        if (vendor) {
          vendorTemplates = await FlowAndPoint.find({
            org: req.user.org,
            allowedVendorToRequest: vendor._id,
          }).distinct("_id");
        }

        const allowedTemplates = [...vendorTemplates, ...authorizedTemplateIds];

        if (allowedTemplates.length === 0) {
          return res.json({ data: [], totalPage: 0, totalData: 0 });
        }

        finalQuery.flowTemplate = { $in: allowedTemplates };
      }
      // else => freedom mode (no tab filter)
    }

    // -------------------------------------------
    // 3. Filter : flowTemplateCategory
    // -------------------------------------------
    if (
      flowTemplateCategory &&
      mongoose.isValidObjectId(flowTemplateCategory)
    ) {
      const tpl = new mongoose.Types.ObjectId(flowTemplateCategory);

      if (finalQuery.flowTemplate) {
        // Intersect
        finalQuery.flowTemplate = {
          $in: Array.isArray(finalQuery.flowTemplate?.$in)
            ? finalQuery.flowTemplate.$in.filter((id) => id.equals(tpl))
            : [tpl],
        };
      } else {
        finalQuery.flowTemplate = tpl;
      }
    }

    // -------------------------------------------
    // 4. Filter : overallStatus
    // -------------------------------------------
    if (overallStatus) {
      finalQuery.overallStatus = overallStatus;
    }

    // -------------------------------------------
    // 5. Filter : requestedBy (ignored if tab My Request)
    // -------------------------------------------
    if (!isMyRequest && requestedBy) {
      if (mongoose.isValidObjectId(requestedBy)) {
        finalQuery["requestedBy._id"] = requestedBy;
      } else {
        const userDoc = await userService.findByUsername(requestedBy);
        if (userDoc) {
          finalQuery["requestedBy._id"] = userDoc._id;
        }
      }
    }

    // -------------------------------------------
    // 6. Filter : requestDate (createdAt range)
    // -------------------------------------------
    if (requestDate) {
      const start = new Date(requestDate);
      start.setHours(0, 0, 0, 0);

      const end = new Date(requestDate);
      end.setHours(23, 59, 59, 999);

      finalQuery.createdAt = { $gte: start, $lte: end };
    }

    // -------------------------------------------
    // 7. Search
    // -------------------------------------------
    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim(), "i");

      finalQuery.$or = [{ instanceTitle: regex }, { globalIndex: regex }];
    }

    // -------------------------------------------
    // EXECUTE QUERY
    // -------------------------------------------
    const totalData = await FlowInstance.countDocuments(finalQuery);
    const totalPage = Math.ceil(totalData / limitNum);

    const data = await FlowInstance.find(finalQuery)
      .select("-requestData")
      .populate({
        path: "flowTemplate",
        select: "title desc status.authorized",
        populate: {
          path: "status.authorized",
          model: "UserRefrensi",
          select: "_id username email",
        },
      })
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);

    return res.json({ data, totalPage, totalData });
  } catch (err) {
    console.error(err);
    return res.status(400).json({ message: err.message });
  }
});

//ini lengkap dapatin template nya beserta instance flow nya
router.get("/flowInstanceById/:id", async (req, res) => {
  const rawId = req.params.id;
  if (!rawId) {
    return res.status(400).json({
      message: "Id diperlukan",
    });
  }
  // Validasi dan normalisasi ObjectId
  let id = rawId;
  if (typeof rawId === "string" && rawId.length === 48) {
    const first = rawId.slice(0, 24);
    const second = rawId.slice(24);
    if (first === second) {
      id = first; // normalisasi id yang terduplikasi 2x
    }
  }
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      message: "Id tidak valid",
      received: rawId,
    });
  }

  try {
    const flowInstance = await FlowInstance.findOne({
      _id: id,
      org: req.user.org,
    })
      .populate({
        path: "flowTemplate",
        populate: [
          { path: "request", model: "Input" },
          { path: "status.requirements", model: "Input" },
        ],
      })
      .populate("customer", "Name No location");

    //jika currentStatusIndex saat ini memliki logic jumpTo maka merge authorized dengan status.authorized dengan target status jumpTo
    const currentLogicIdx = flowInstance?.flowTemplate.logics.findIndex(
      (logic) =>
        flowInstance.flowTemplate.status[
          flowInstance.currentStatusIndex
        ].requirements.some(
          (requirement) => String(requirement._id) === logic.requirementId,
        ),
    );

    if (currentLogicIdx != -1) {
      const currentLogic = flowInstance.flowTemplate.logics[currentLogicIdx];
      const jumpToStatusUuidExtracted = flowInstance.flowTemplate.status.find(
        (status) => String(status?.uuid) === currentLogic.jumpToStatusUuid,
      );

      flowInstance.flowTemplate.status[
        flowInstance.currentStatusIndex
      ].authorized = [
        ...flowInstance.flowTemplate.status[flowInstance.currentStatusIndex]
          .authorized,
        ...jumpToStatusUuidExtracted.authorized,
      ];
    }

    //untuk mencegah error karena flowTemplate status bertambah
    let isDiff = false;
    if (
      flowInstance.statuses.length != flowInstance.flowTemplate.status.length
    ) {
      for (let i = 0; i < flowInstance.flowTemplate.status.length; i++) {
        // Jika status belum ada, buat baru
        if (!flowInstance.statuses[i]) {
          flowInstance.statuses[i] = {
            statusTitle: flowInstance.flowTemplate.status[i].title,
            statusDesc: flowInstance.flowTemplate.status[i].desc,
            requirementsData: {},
            completed: false,
            verdict: "pending",
            isPrivateAuthorized: false,
          };
        } else {
          // Update status yang sudah ada
          flowInstance.statuses[i].statusTitle =
            flowInstance.flowTemplate.status[i].title;
          flowInstance.statuses[i].statusDesc =
            flowInstance.flowTemplate.status[i].desc;
        }
      }

      await flowInstance.save();
      isDiff = true;
    }

    return res.json({
      message: isDiff
        ? "Terjadi perbedaan status dengan template dan telah disesuikan"
        : "berhasil mengambil data flow instance",
      data: flowInstance,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

//submit maju 1 step atau maju berdasarkan logic jika ada
// Bulk approval endpoint - simplified version for bulk operations
router.post("/bulk-approve", async (req, res) => {
  const { instanceIds } = req.body;

  if (!Array.isArray(instanceIds) || instanceIds.length === 0) {
    return res.status(400).json({ message: "Instance IDs tidak boleh kosong" });
  }

  const results = [];
  const errors = [];

  for (const instanceId of instanceIds) {
    try {
      const flowInstance = await FlowInstance.findOne({
        _id: instanceId,
        org: req.user.org,
      })
        .populate({
          path: "flowTemplate",
          populate: [
            { path: "request", model: "Input" },
            { path: "status.requirements", model: "Input" },
          ],
        })
        .populate("customer", "Name No location");

      if (!flowInstance) {
        // NON-FLOW INSTANCE (Sales Order manual)
        try {
          await salesOrderService.confirmSalesOrder(instanceId, req.user);
        } catch (err) {
          console.log(err);
          errors.push({
            instanceId,
            error: err?.message || JSON.stringify(err),
          });
          continue;
        }
        results.push({ instanceId, type: "non-flow", success: true });
        continue;
      }

      // FLOW INSTANCE
      await handleFlowApproval(flowInstance, req.user);
      results.push({ instanceId, type: "flow", success: true });
    } catch (err) {
      console.error("Bulk approve error:", err);
      errors.push({
        instanceId,
        error: err?.message || JSON.stringify(err),
      });
    }
  }

  return res.json({
    message: `Bulk approval selesai`,
    summary: {
      success: results.length,
      failed: errors.length,
    },
    results,
    errors,
  });
});

async function handleFlowApproval(flowInstance, user) {
  if (flowInstance.overallStatus !== "in-progress") {
    throw new Error("Status tidak dalam progress");
  }

  const currentIndex = flowInstance.currentStatusIndex;
  const currentTemplate = flowInstance.flowTemplate.status[currentIndex];

  const isAuthorized = (currentTemplate.authorized || []).some(
    (u) => String(u._id) === String(user._id),
  );

  if (!isAuthorized) {
    throw new Error("User tidak berhak menyetujui tahap ini");
  }

  // Update current status
  flowInstance.statuses[currentIndex] = {
    ...flowInstance.statuses[currentIndex].toObject(),
    completed: true,
    verdict: "approved",
    completedAt: new Date(),
    completedBy: {
      _id: String(user._id),
      username: user.username,
      email: user.email,
      org: String(user.org),
      description: user.description,
    },
  };

  // Last step?
  if (currentIndex === flowInstance.flowTemplate.status.length - 1) {
    flowInstance.overallStatus = "completed";
  } else {
    flowInstance.currentStatusIndex += 1;
  }

  await flowInstance.save();
}

router.post("/submitStatusFulfillment/:instanceId", async (req, res) => {
  const { statuses: currentIndexStatusResponse, selectedAuthorized } = req.body;

  const instanceId = req.params.instanceId;

  if (!currentIndexStatusResponse) {
    return res.status(400).json({ message: "Gagal, status data tidak ada" });
  }

  try {
    const userId = req.user._id;

    const flowInstance = await FlowInstance.findOne({
      _id: instanceId,
      org: req.user.org,
    })
      .populate({
        path: "flowTemplate",
        populate: [
          { path: "request", model: "Input" },
          { path: "status.requirements", model: "Input" },
        ],
      })
      .populate("customer", "Name No location");

    if (!flowInstance) {
      return res.status(400).json({
        message: "gagal, tidak ditemukan data instance ",
      });
    }

    if (flowInstance.overallStatus != "in-progress") {
      if (flowInstance.overallStatus == "draft") {
        return res.status(400).json({
          message:
            "Gagal, overall status tidak public, ubah daft menjadi in-progress pada request nya",
        });
      }

      return res.status(400).json({
        message:
          "Gagal, overall status tidak berlaku untuk diisi karena bukan in-progress",
      });
    }

    //ambil instance requirement untuk meriksa verdict, isPrivateAuthorized
    const currentStatusIndex = flowInstance.currentStatusIndex;
    const requirementInstance = flowInstance.statuses[currentStatusIndex];

    //ambil template requirement untuk meriksa authorizedUsers
    const requirementsTemplate =
      flowInstance.flowTemplate.status[currentStatusIndex];

    const isAuthorizedUser = (requirementsTemplate.authorized || []).some(
      (user) => String(user?._id) === String(userId),
    );
    if (!isAuthorizedUser) {
      return res
        .status(400)
        .json({ message: "Gagal, anda tidak berhak menyelesaikan ini" });
    }

    const verdictOfRequirement = currentIndexStatusResponse.verdict;
    if (!verdictOfRequirement) {
      return res
        .status(400)
        .json({ message: "Gagal, anda perlu memutuskan lanjut atau tidak" });
    }

    //validasi body.status[$].requirements apakah semua sudah di isi yg
    if (verdictOfRequirement == "approved") {
      for (const requirement of requirementsTemplate.requirements) {
        const filled =
          currentIndexStatusResponse?.requirementsData?.[
            requirement._id?.toString()
          ] ?? currentIndexStatusResponse?.requirementsData?.[requirement._id];

        if (!requirement.isNullable && !filled) {
          return res.status(400).json({
            message: `Input '${
              requirement.title || requirement._id
            }' wajib diisi.`,
          });
        }
      }
    }

    flowInstance.statuses = flowInstance.statuses.map((status, index) => {
      if (index === currentStatusIndex) {
        return {
          ...status.toObject(),
          requirementsData: currentIndexStatusResponse.requirementsData,
          completed: true,
          completedBy: {
            _id: String(req.user._id),
            username: req.user.username,
            email: req.user.email,
            org: String(req.user.org),
            description: req.user.description,
          },
          verdict: verdictOfRequirement,
          completedAt: new Date(),
          rejectedReason:
            verdictOfRequirement === "rejected"
              ? currentIndexStatusResponse?.rejectedReason
              : null,
        };
      }
      return status;
    });

    if (verdictOfRequirement === "rejected") {
      flowInstance.overallStatus = "rejected";
    }

    if (verdictOfRequirement === "approved") {
      if (currentStatusIndex == flowInstance.flowTemplate.status.length - 1) {
        // logic kirim SO ke .24
        const putOrderInput = (flowInstance.flowTemplate.request || []).find(
          (r) => r.tipe === "putOrder",
        );

        const putOrderIdStr = putOrderInput._id.toString();
        const putOrderTable = getPutOrderRows(
          flowInstance.requestData?.[putOrderIdStr],
        );

        const putOrderMetadata = flowInstance.requestData?.[putOrderIdStr];

        if (putOrderInput && putOrderTable?.length > 0) {
          const customerNo = flowInstance?.customer?.No;
          if (!customerNo) {
            return res.status(400).json({
              message: "Gagal mengirim SO: customer No tidak tersedia",
            });
          }

          const products = putOrderTable
            .map((row) => ({
              No: safeGet(row, 0),
              qty: safeGet(row, 3),
              brand: safeGet(row, 1),
              description: safeGet(row, 2),
            }))
            .filter((p) => p.No);

          // Convert date format from YYYY-MM-DD to dd/mm/yyyy
          let formattedDeliveryDate = putOrderMetadata?.RequestDeliveryDate;
          if (formattedDeliveryDate) {
            try {
              const date = new Date(formattedDeliveryDate);
              if (!isNaN(date.getTime())) {
                const day = String(date.getDate()).padStart(2, "0");
                const month = String(date.getMonth() + 1).padStart(2, "0");
                const year = date.getFullYear();
                formattedDeliveryDate = `${day}/${month}/${year}`;
              }
            } catch (error) {
              console.error("Error formatting date:", error);
              formattedDeliveryDate = null;
            }
          }

          const realRequestor = await userService.findByUsername(
            flowInstance.requestedBy.username,
          );
          realRequestor.org = req.user.org;

          const isSuccess = await salesOrderService.sendSalesOrder({
            customerNo,
            keterangan:
              putOrderMetadata?.Keterangan || flowInstance.globalIndex,
            products,
            requestDeliveryDate: formattedDeliveryDate,
            userInfo: realRequestor,
          });
          if (isSuccess) {
            flowInstance.overallStatus = "completed";
            // Update customer recommendations

            const putOrderField = (
              flowInstance.flowTemplate.request || []
            ).find((r) => r.tipe === "putOrder");
            const putOrderRows = getPutOrderRows(
              flowInstance.requestData?.[putOrderField._id.toString()],
            );
            const normalizedRows = Array.isArray(putOrderRows)
              ? putOrderRows.map((row) => {
                  if (row && Array.isArray(row.values)) {
                    const [no, brand, description, qty] = row.values;
                    return { no, brand, description, qty };
                  }
                  return row;
                })
              : [];

            if (normalizedRows.length > 0) {
              //bersihkan recomendations > 90days
              const recomendationSet = new Set(
                flowInstance?.customer?.recomendations
                  ?.filter(
                    (item) => item.UpdatedAt > Date.now() - 90 * 24 * 60 * 60,
                  )
                  ?.map((item) => item.No),
              );
              normalizedRows.forEach((item) => {
                if (!recomendationSet.has(item.no)) {
                  recomendationSet.add(item.no);
                }
              });

              const newRecomendations = normalizedRows
                .filter((item) => {
                  return !recomendationSet.has(item.no);
                })
                .map((item) => {
                  return {
                    No: item.no,
                    UpdatedAt: Date.now(),
                    Brand: item.brand,
                    Description: item.description,
                    PreviousQuantity: item.qty,
                  };
                });

              await Customer.updateOne(
                { _id: flowInstance.customer._id, org: req.user.org },
                {
                  recomendations: [
                    ...(flowInstance?.customer?.recomendations ?? []),
                    ...(newRecomendations ?? []),
                  ],
                },
              );
            }
          } else {
            return res.status(400).json({
              message: "SO Gagal dibuat",
            });
          }
        } else {
          // ? Periksa apakah ada logics yang relevan untuk status saat ini
          const currentStatus =
            flowInstance.flowTemplate.status[flowInstance.currentStatusIndex];
          const relevantLogics = flowInstance.flowTemplate?.logics?.filter(
            (logic) => {
              // Hanya ambil logics yang requirementId-nya ada di status saat ini
              return currentStatus.requirements.some(
                (requirement) =>
                  String(requirement._id) === logic.requirementId,
              );
            },
          );

          if (relevantLogics && relevantLogics.length > 0) {
            // ? Gunakan relevantLogics yang sudah difilter
            const matchingLogicRequirement = relevantLogics[0]; // Ambil logic pertama yang relevan

            //extract jawaban saat ini
            const actual =
              flowInstance.statuses[currentStatusIndex].requirementsData[
                matchingLogicRequirement?.requirementId
              ];

            //mulai logic routing
            if (matchingLogicRequirement?.logicType === "jumpTo") {
              console.log(
                actual,
                matchingLogicRequirement.value,
                matchingLogicRequirement.operator,
              );
              const actualToCheck =
                typeof actual === "object" ? JSON.stringify(actual) : actual;
              const isOperatorSatisfied = checkOperator({
                actual: actualToCheck,
                operator: matchingLogicRequirement.operator,
                expected: matchingLogicRequirement.value,
              });
              if (isOperatorSatisfied) {
                const targetLogicIndex =
                  flowInstance.flowTemplate.status.findIndex(
                    (status) =>
                      status.uuid === matchingLogicRequirement.jumpToStatusUuid,
                  );
                flowInstance.currentStatusIndex = targetLogicIndex;
              } else {
                flowInstance.currentStatusIndex += 1;
              }
            } else if (matchingLogicRequirement?.logicType === "completedIf") {
              const isOperatorSatisfied = checkOperator({
                actual,
                operator: matchingLogicRequirement.operator,
                expected: matchingLogicRequirement.value,
              });
              if (isOperatorSatisfied) {
                flowInstance.overallStatus = "completed";
                flowInstance.currentStatusIndex =
                  flowInstance.flowTemplate.status.length;
              } else {
                flowInstance.currentStatusIndex += 1;
              }
            } else if (matchingLogicRequirement?.logicType === "rejectedIf") {
              const isOperatorSatisfied = checkOperator({
                actual,
                operator: matchingLogicRequirement.operator,
                expected: matchingLogicRequirement.value,
              });
              if (isOperatorSatisfied) {
                flowInstance.overallStatus = "rejected";
              } else {
                flowInstance.currentStatusIndex += 1;
              }
            } else if (
              matchingLogicRequirement?.logicType === "preventNextIf"
            ) {
              const isOperatorSatisfied = checkOperator({
                actual,
                operator: matchingLogicRequirement.operator,
                expected: matchingLogicRequirement.value,
              });
              if (isOperatorSatisfied) {
                return res.status(403).json({
                  message:
                    "logic preventNextIf terpenuhi, anda tidak boleh mengisi input demikian: " +
                    actual,
                });
              } else {
                flowInstance.currentStatusIndex += 1;
              }
            } else {
              return res.status(400).json({
                message: "Terdapat logicType yang tidak dikenali ",
              });
            }
          } else {
            flowInstance.currentStatusIndex += 1;
            if (
              flowInstance.currentStatusIndex >=
              flowInstance.flowTemplate.status.length
            ) {
              flowInstance.overallStatus = "completed";
            }
          }
        }
      }

      // --- Start Email Notification Logic ---
      if (verdictOfRequirement === "approved") {
        try {
          // 2. Notify the next approvers if the flow is not yet complete.
          if (flowInstance.overallStatus === "in-progress") {
            let nextApprovers = selectedAuthorized;

            nextApprovers = await userService.findManyByIds(nextApprovers);

            if (nextApprovers.length > 0) {
              await sendApprovalRequestEmail(
                nextApprovers,
                flowInstance,
                req?.user?.username,
              );
            }
          }
        } catch (emailError) {
          // Log the error but don't fail the request
          console.error("Email notification failed:", emailError);
        }
      }
    }
    // --- End Email Notification Logic ---
    await flowInstance.save();

    return res.json({
      message:
        "berhasil menyelesaikan proses anda, proses " +
        requirementInstance.statusTitle +
        "telah selesai.",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Gagal, Internal server error" });
  }
});

router.put("/rollback/:id", async (req, res) => {
  const id = req.params.id;

  try {
    const flowInstance = await FlowInstance.findOne({
      _id: id,
      org: req.user.org,
    }).populate({
      path: "flowTemplate",
      select: "status.authorized",
      populate: [
        {
          path: "status.authorized",
          model: "UserRefrensi",
          select: "_id username email",
        },
      ],
    });

    if (!flowInstance) {
      return res.status(400).json({ message: "request tidak ditemukan" });
    }

    if (
      flowInstance.overallStatus == "in-progress" &&
      flowInstance.currentStatusIndex == 0
    ) {
      return res.status(400).json({
        message:
          "gagal: proses telah di paling awal email telah dikirim sebelumnya",
      });
    }

    flowInstance.overallStatus = "in-progress";
    flowInstance.currentStatusIndex = 0;
    flowInstance.statuses = flowInstance.statuses.map((status) => {
      status.completed = false;
      status.completedBy = null;
      status.completedAt = null;
      status.rejectedReason = null;
      status.requirementsData = null;
      status.verdict = "pending";
      return status;
    });
    await flowInstance.save();

    await sendApprovalRequestEmail(
      flowInstance.flowTemplate.status[0].authorized,
      flowInstance,
      req.user.username,
    );

    return res.json({
      message: "Berhasil mengupdate, prosess kembali ke awal",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Terjadi kesalahan server" });
  }
});

router.put("/undo/:id", async (req, res) => {
  const { targetStatusIndex } = req.body;

  if (targetStatusIndex === undefined) {
    return res.status(400).json({ message: "status tujuan tak boleh kosong" });
  }

  try {
    // Ambil instance + otorisasi
    const flowInstance = await FlowInstance.findOne({
      _id: req.params.id,
      org: req.user.org,
    }).populate({ path: "flowTemplate", select: "status" });

    if (!flowInstance) {
      return res
        .status(404)
        .json({ message: "Flow instance tidak ditemukan." });
    }

    if (flowInstance.currentStatusIndex <= 0) {
      return res
        .status(400)
        .json({ message: "Tidak bisa undo dari status awal." });
    }

    // Otorisasi: yang boleh undo adalah authorized di step saat ini (sebelum mundur)
    const stepBeingUndoneIndex = flowInstance.currentStatusIndex;

    //main
    if (flowInstance.currentStatusIndex < targetStatusIndex) {
      return res
        .status(400)
        .json({ message: "Tidak bisa undo ke step di atas." });
    }
    flowInstance.currentStatusIndex = targetStatusIndex;

    // RESET jawaban yang didepan targetstatusIndex (yang akan diisi ulang)
    for (
      let i = flowInstance?.currentStatusIndex;
      i < flowInstance.statuses.length;
      i++
    ) {
      flowInstance.statuses[i].completed = false;
      flowInstance.statuses[i].completedBy = null; //ObjectId
      flowInstance.statuses[i].completedAt = null; //Date
      flowInstance.statuses[i].rejectedReason = null; //String
      flowInstance.statuses[i].verdict = "pending"; //String
      flowInstance.statuses[i].requirementsData = {}; // sesuai default schema
    }

    // Hapus step yang di depan (yang barusan di-undo)
    flowInstance.statuses.splice(stepBeingUndoneIndex, 1);

    flowInstance.overallStatus = "in-progress";

    // Pastikan perubahan nested terdeteksi (kadang perlu)
    flowInstance.markModified("statuses");

    await flowInstance.save();

    return res.json({
      message:
        "Berhasil undo satu langkah; jawaban di step aktif sudah dikosongkan.",
      currentStatusIndex: flowInstance.currentStatusIndex,
      statusesLength: flowInstance.statuses.length,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Terjadi kesalahan server." });
  }
});

router.delete("/delete/:instanceId", async (req, res) => {
  const instanceId = req.params.instanceId;

  try {
    const flowInstance = await FlowInstance.findOneAndDelete({
      _id: instanceId,
      org: req.user.org,
      isRequestFinished: false,
    });

    if (!flowInstance) {
      return res
        .status(400)
        .json({ message: "instance telah di publik atau tidak ditemukan" });
    }

    return res.json({
      message: "berhasil menghapus data flow instance",
      data: flowInstance,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

// Get tasks assigned to the current user
router.get("/my-tasks", async (req, res) => {
  const userId = req.user._id;
  const orgId = req.user.org;
  const { searchKey, only, selectedVendor, selectedUsersString, requestDate } =
    req.query;

  if (!userId || !orgId) {
    return res.status(400).json({ message: "User or organization not found" });
  }

  try {
    // Build match query with optional search filter
    const matchQuery = {
      overallStatus: "in-progress",
      org: String(orgId),
      isRequestFinished: true,
    };

    if (requestDate) {
      console.log(requestDate);
      const start = new Date(requestDate);
      start.setHours(0, 0, 0, 0);

      const end = new Date(requestDate);
      end.setHours(23, 59, 59, 999);

      matchQuery.createdAt = { $gte: start, $lte: end };
    }

    // Add search filter if searchKey is provided
    if (searchKey && searchKey.trim() !== "") {
      const searchRegex = new RegExp(searchKey.trim(), "i");
      matchQuery.$or = [
        { globalIndex: { $regex: searchRegex } },
        { instanceTitle: { $regex: searchRegex } },
      ];
    }

    let selectedUserNames = [];
    if (selectedUsersString?.length) {
      selectedUserNames = selectedUsersString.split(",");
      matchQuery["requestedBy.username"] = { $in: selectedUserNames };
    }

    if (selectedVendor) {
      const vendorFilterValueRaw = Array.isArray(selectedVendor)
        ? selectedVendor[0]
        : selectedVendor;
      const vendorFilterValue =
        typeof vendorFilterValueRaw === "string"
          ? vendorFilterValueRaw.trim()
          : vendorFilterValueRaw;

      if (
        typeof vendorFilterValue === "string" &&
        mongoose.isValidObjectId(vendorFilterValue)
      ) {
        matchQuery.vendor = new mongoose.Types.ObjectId(vendorFilterValue);
      }
    }

    let tasks = await FlowInstance.aggregate([
      // Stage 1: Match initial documents that are in-progress and belong to the user's org
      {
        $match: matchQuery,
      },
      // Stage 2: Lookup to join with the flowandpoints collection to get template details
      {
        $lookup: {
          from: "flowandpoints", // The collection name for the FlowAndPoint model
          localField: "flowTemplate",
          foreignField: "_id",
          as: "flowTemplateDetails",
        },
      },
      // Stage 3: Deconstruct the flowTemplateDetails array field from the input documents to output a document for each element
      {
        $unwind: "$flowTemplateDetails",
      },
      // Stage 4: Add a new field 'currentStatusObject' which holds the status object at the current index
      {
        $addFields: {
          currentStatusObject: {
            $arrayElemAt: [
              "$flowTemplateDetails.status",
              "$currentStatusIndex",
            ],
          },
        },
      },
      // Stage 5: Normalize authorized into array of string IDs and match current user
      {
        $addFields: {
          authorizedIdsAsString: {
            $map: {
              input: { $ifNull: ["$currentStatusObject.authorized", []] },
              as: "a",
              in: {
                $toString: {
                  $ifNull: ["$$a._id", "$$a"], // supports either embedded {_id} or raw ObjectId
                },
              },
            },
          },
        },
      },
      {
        $match: {
          $expr: {
            $in: [{ $literal: String(userId) }, "$authorizedIdsAsString"],
          },
        },
      },
      // Stage 8: Sort documents by creation date in descending order
      {
        $sort: {
          createdAt: -1,
        },
      },
      // Stage 9: Lookup inputs from flowTemplate request (using pipeline to handle array)
      {
        $lookup: {
          from: "inputs",
          let: { requestIds: "$flowTemplateDetails.request" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $in: [
                    { $toString: "$_id" },
                    {
                      $map: {
                        input: "$$requestIds",
                        as: "reqId",
                        in: { $toString: "$$reqId" },
                      },
                    },
                  ],
                },
              },
            },
          ],
          as: "inputsDetail",
        },
      },
      // Stage 10: Project to shape the final output documents
      {
        $project: {
          _id: 1,
          instanceTitle: 1,
          createdAt: 1,
          debugTitle: 1,
          currentStatusTitle: "$currentStatusObject.title",
          requestedByUsername: "$requestedBy.username",
          flowTemplateTitle: "$flowTemplateDetails.title",
          globalIndex: 1,
          requestData: 1,
          inputsDetail: 1,
        },
      },
    ]);

    // tambahkan putOrder tertunda dari buat so langsung
    if (only === "putOrder" || only === "noPutOrder") {
      tasks = tasks.filter((task, i) => {
        // Find putOrder input from inputsDetail
        const putOrderInput = task.inputsDetail?.find(
          (input) => input && input.tipe === "putOrder",
        );

        if (!putOrderInput) {
          // If no putOrder input found, return true for noPutOrder, false for putOrder
          return only === "noPutOrder";
        }

        // Get putOrder data from requestData using input ID
        // Try both string and ObjectId format
        const putOrderId = putOrderInput._id;
        const putOrderIdStr =
          typeof putOrderId === "string"
            ? putOrderId
            : putOrderId?.toString() || String(putOrderId);

        // Check requestData with both possible key formats
        const putOrderData =
          task.requestData?.[putOrderIdStr] ||
          (putOrderId && task.requestData?.[String(putOrderId)]);

        if (!putOrderData) {
          // No putOrder data found, return based on filter type
          return only === "noPutOrder";
        }

        // Use helper function to get rows from tableData
        const putOrderRows = getPutOrderRows(putOrderData);

        // Check if there's at least one row in tableData with non-empty values[0] (no field)
        const hasValidPutOrder = putOrderRows.some(
          (row) =>
            row &&
            row.values &&
            Array.isArray(row.values) &&
            row.values.length > 0 &&
            row.values[0] !== undefined &&
            row.values[0] !== null &&
            String(row.values[0]).trim() !== "",
        );

        if (only === "putOrder") {
          return hasValidPutOrder;
        } else if (only === "noPutOrder") {
          return !hasValidPutOrder;
        }

        return true;
      });
    }

    // Fetch SO pending data and merge with FlowInstance tasks
    let mappedSOTasks = [];
    if (only !== "noPutOrder") {
      try {
        const baseURL = process.env.MAIN_BACKEND;
        const searchparams = new URLSearchParams();
        searchparams.append("extDoc", selectedUsersString);

        const excDocSelectedUsersComma = selectedUsersString;
        if (selectedVendor) {
          excDocSelectedUsersComma = selectedUsersString + "," + selectedVendor;
        }
        const soIsPendingResponse = await axios.get(
          `${baseURL}/so/api/v1/salesOrder/list`,
          {
            headers: req.headers,
            params: {
              status: "pending",
              searchKey: searchKey,
              extDoc: excDocSelectedUsersComma,
              requestDate: requestDate,
            },
          },
        );

        const soPendingData = soIsPendingResponse?.data?.data || [];
        // Map SO pending data to match frontend task format
        mappedSOTasks = soPendingData.map((so) => {
          // Map SalesLine to tableData format
          const tableData = (so.SalesLine || []).map((line) => ({
            values: [
              line.ItemNo || "", // no
              line.Brand || "", // brand
              line.Description || "", // description
              line.Qty || 0, // qty
            ],
          }));

          return {
            _id: so._id,
            instanceTitle: so.DocumentNo || "SO Langsung",
            globalIndex: so.return_value || so.DocumentNo || "",
            createdAt: so.createdAt || new Date(),
            currentStatusTitle: "SO langsung",
            requestedByUsername: so.ExtDoc,
            flowTemplateTitle: "SO Langsung",
            inputsDetail: [
              {
                _id: "just_for_match",
                tipe: "putOrder",
              },
            ],
            requestData: {
              just_for_match: {
                tableData: tableData,
              },
            },
          };
        });
      } catch (soError) {
        // Log error but don't fail the entire request
        // SO data is optional, FlowInstance tasks should still be returned
      }
    }

    // Merge FlowInstance tasks with SO pending tasks
    tasks = [...tasks, ...mappedSOTasks];

    return res.json({
      message: "Successfully retrieved your tasks.",
      data: tasks,
    });
  } catch (error) {
    console.error("Error fetching user tasks:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

router.get("/download/:month", async (req, res) => {
  try {
    const { month } = req.params; // format: "2025-06"

    // Validasi format month
    if (!/^\d{4}-\d{2}$/.test(month)) {
      return res.status(400).json({
        message:
          "Format bulan tidak valid. Gunakan format YYYY-MM (contoh: 2025-01)",
      });
    }

    // Cek apakah sudah ada record di database
    let record = await DownloadedProcess.findOne({
      month,
      org: req.user.org,
    });

    if (!record) {
      // Generate Excel buffer
      const excelBuffer = await generateExcelFile(month); //util Excel Js customer complex juga

      // Buat nama file
      const filename = `process-history-${month}.xlsx`;

      // Set header untuk download
      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${filename}"`,
      );
      res.setHeader("Content-Length", excelBuffer.length);

      // Kirim buffer langsung
      res.send(excelBuffer);

      // Simpan record ke database untuk tracking
      try {
        await DownloadedProcess.create({
          month,
          filePath: filename, // Simpan nama file saja
          org: req.user.org,
          downloadedAt: new Date(),
        });
      } catch (dbError) {
        // Log error tapi jangan gagalkan download
        console.error("Failed to save download record:", dbError);
      }
    } else {
      // Jika sudah ada record, generate ulang untuk data terbaru
      const excelBuffer = await generateExcelFile(month);

      const filename = `process-history-${month}.xlsx`;

      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${filename}"`,
      );
      res.setHeader("Content-Length", excelBuffer.length);

      res.send(excelBuffer);

      // Update timestamp
      try {
        await DownloadedProcess.findOneAndUpdate(
          { month, org: req.user.org },
          { downloadedAt: new Date() },
        );
      } catch (dbError) {
        console.error("Failed to update download record:", dbError);
      }
    }
  } catch (error) {
    console.error("Error generating Excel file:", error);
    res.status(500).json({
      message: "Gagal menggenerate file Excel",
      error: error.message,
    });
  }
});

router.post("/download-detail", async (req, res) => {
  const { flowTemplateId, month } = req.body;

  if (!flowTemplateId || !month) {
    return res.status(400).json({
      message: "flowTemplateId dan month wajib diisi.",
    });
  }

  try {
    // Ambil template lengkap untuk membangun header
    const flowTemplate = await FlowAndPoint.findOne({
      _id: flowTemplateId,
      org: req.user.org,
    })
      .populate({ path: "request", model: "Input" })
      .populate({ path: "status.requirements", model: "Input" })
      .populate({
        path: "status.authorized",
        model: "UserRefrensi",
        select: "_id username",
      })
      .lean();

    if (!flowTemplate) {
      return res.status(404).json({ message: "Flow template not found" });
    }

    // Siapkan workbook
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Detail dalam satu row");

    // Kolom dasar
    const columns = [
      { header: "Flow Template", key: "meta_flowTemplate", width: 24 },
      { header: "Description", key: "meta_desc", width: 30 },
      { header: "Instance Title", key: "meta_instanceTitle", width: 24 },
      { header: "Global Index", key: "meta_globalIndex", width: 18 },
      { header: "Requested By", key: "meta_requestedBy", width: 20 },
      { header: "Requested At", key: "meta_createdAt", width: 18 },
      { header: "Overall Status", key: "meta_overallStatus", width: 16 },
      {
        header: "Current Status Index",
        key: "meta_currentStatusIndex",
        width: 8,
      },
    ];

    // Kolom untuk request (berdasarkan template.request)
    for (const reqInput of flowTemplate.request || []) {
      const valueKey = `req_${reqInput._id}`;
      const typeKey = `req_${reqInput._id}_type`;
      columns.push({
        header: reqInput.title || valueKey,
        key: valueKey,
        width: 24,
      });
      if (reqInput.tipe === "table") {
        // Show all table columns (including image columns, but data will be filtered)
        const tableKeys = Array.isArray(reqInput.table?.keys)
          ? reqInput.table.keys
          : [];

        if (tableKeys.length > 0) {
          const tableKey = `req_${reqInput._id}_tableKeys`;
          const tableHeader = tableKeys.join(" | ");
          columns.push({ header: tableHeader, key: tableKey, width: 30 });
        }
      }
    }

    // Tambahkan separator pertama setelah request data
    if ((flowTemplate.status || []).length > 0) {
      columns.push({
        header: ` | Next approval | `,
        key: `sep_0`,
        width: 6,
      });
    }

    // Kolom untuk status dan requirements
    for (let i = 0; i < (flowTemplate.status || []).length; i++) {
      const statusTemplate = flowTemplate.status[i];

      // Tambahkan separator sebelum setiap status (kecuali status pertama)
      if (i > 0) {
        columns.push({
          header: ` | Next approval | `,
          key: `sep_${i}`,
          width: 6,
        });
      }

      columns.push({
        header: statusTemplate.title,
        key: `st_${i}_title`,
        width: 24,
      });
      columns.push({
        header: `Authorized for ${statusTemplate.title}`,
        key: `st_${i}_authorized`,
        width: 30,
      });

      for (const req of statusTemplate.requirements || []) {
        const rKey = `st_${i}_req_${req._id}`;
        const rTypeKey = `st_${i}_req_${req._id}_type`;
        columns.push({ header: req.title || rKey, key: rKey, width: 24 });
        if (req.tipe === "table") {
          // Show all table columns (including image columns, but data will be filtered)
          const tableKeys = Array.isArray(req.table?.keys)
            ? req.table.keys
            : [];

          if (tableKeys.length > 0) {
            const rTableKey = `st_${i}_req_${req._id}_tableKeys`;
            const rTableHeader = tableKeys.join(" | ");
            columns.push({ header: rTableHeader, key: rTableKey, width: 30 });
          }
        }
      }
    }

    worksheet.columns = columns;

    // Styling header
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "2cd451" },
    };

    // Ambil instances untuk bulan
    let query = {};

    //make iso date
    const year = parseInt(month.split("-")[0]);
    const monthNumber = parseInt(month.split("-")[1]);
    const startDate = new Date(year, monthNumber - 1, 1);
    const endDate = new Date(year, monthNumber, 0, 23, 59, 59, 999);

    query = {
      flowTemplate: flowTemplateId,
      org: req.user.org,
      createdAt: {
        $gte: new Date(startDate),
        $lt: new Date(endDate),
      },
    };

    const instances = await FlowInstance.find(query)
      .populate("requestedBy", "username")
      .lean();

    if (!instances?.length) {
      return res
        .status(421)
        .json({ message: "Tidak ada data dengan konfigurasi ini" });
    }
    // ----------------- START: helper baru (letakkan sebelum `for (const inst of instances)`) -----------------

    // Pastikan kita selalu index dengan string id
    const idToStr = (id) => (typeof id === "string" ? id : String(id));

    // Normalisasi tiap row table ke object sesuai table.keys
    const normalizeTableRows = (tableData, keys) => {
      if (!Array.isArray(tableData)) return [];

      // fallback keys array
      const cols = Array.isArray(keys) ? keys : [];

      return tableData.map((row) => {
        // Case: row is array -> map by position into keys
        if (Array.isArray(row)) {
          const obj = {};
          cols.forEach((k, i) => {
            obj[k] = row[i] !== undefined ? row[i] : "";
          });
          return obj;
        }

        // Case: row is object
        if (row && typeof row === "object") {
          // If object already contains the expected keys, pick those
          const hasAnyKey = cols.some((k) =>
            Object.prototype.hasOwnProperty.call(row, k),
          );
          if (hasAnyKey) {
            const obj = {};
            cols.forEach((k) => {
              obj[k] = row[k] !== undefined ? row[k] : "";
            });
            return obj;
          }

          // If object doesn't contain expected keys, try "fuzzy" match:
          // - If the object has a single key which looks like header combined, try to split or use value
          const rowKeys = Object.keys(row);
          if (rowKeys.length === 1) {
            const soleKey = rowKeys[0];
            const val = row[soleKey];

            // If value is array -> maybe it's the original row array
            if (Array.isArray(val)) {
              const obj = {};
              cols.forEach((k, i) => {
                obj[k] = val[i] !== undefined ? val[i] : "";
              });
              return obj;
            }

            // If soleKey contains separators " | " and val is scalar -> map by separators if possible
            if (typeof soleKey === "string" && soleKey.includes("|")) {
              // If val is array or object try to distribute; else fallback to use val as first column
              if (Array.isArray(val)) {
                const obj = {};
                cols.forEach((k, i) => {
                  obj[k] = val[i] !== undefined ? val[i] : "";
                });
                return obj;
              }
              // fallback: use the scalar value for first column
              const obj = {};
              cols.forEach((k, i) => {
                obj[k] = i === 0 ? val : "";
              });
              return obj;
            }
          }

          // Last fallback: attempt to match by partial includes
          const obj = {};
          cols.forEach((k) => {
            const foundKey =
              rowKeys.find((rk) => rk === k) ||
              rowKeys.find((rk) =>
                rk
                  .toString()
                  .toLowerCase()
                  .includes(k.toString().toLowerCase()),
              ) ||
              null;
            obj[k] = foundKey ? row[foundKey] : "";
          });
          return obj;
        }

        // Not an object/array -> return as-is into first column
        const fallback = {};
        cols.forEach((k, i) => {
          fallback[k] = i === 0 ? row : "";
        });
        return fallback;
      });
    };

    // Filter image columns and convert values into safe form (string)
    const filterImageColumnsFromTable = (
      tableData,
      keys = [],
      keysType = [],
    ) => {
      if (!Array.isArray(tableData)) return tableData;
      // normalize to objects with expected keys
      const normalized = normalizeTableRows(tableData, keys);
      return normalized.map((row) => {
        if (!row || typeof row !== "object") return row;
        const filtered = {};
        keys.forEach((key, idx) => {
          const kt = Array.isArray(keysType) ? keysType[idx] : undefined;
          const value = row[key];
          if (kt === "image") {
            // show url if string and looks like url, else empty
            if (typeof value === "string" && value.startsWith("http"))
              filtered[key] = value;
            else filtered[key] = "";
          } else {
            // non-image: stringify scalar or keep object as string
            if (value === undefined || value === null) filtered[key] = "";
            else if (typeof value === "object")
              filtered[key] = JSON.stringify(value);
            else filtered[key] = String(value);
          }
        });
        return filtered;
      });
    };

    // formatValue upgraded
    const formatValue = (tipe, val, keys = [], keysType = []) => {
      if (val === undefined || val === null) return "";
      if (tipe === "date") {
        try {
          return new Date(val).toLocaleDateString("id-ID");
        } catch {
          return String(val);
        }
      }
      if (tipe === "table") {
        // Normalize + filter image columns
        const filtered = filterImageColumnsFromTable(val, keys, keysType);
        // If empty array or all rows are empty objects -> return empty string
        if (!Array.isArray(filtered) || filtered.length === 0) return "";

        const allEmpty = filtered.every((r) => {
          if (r && typeof r === "object") {
            // check if all values are empty string
            return Object.values(r).every(
              (v) => v === "" || v === null || v === undefined,
            );
          }
          return !r;
        });
        if (allEmpty) return "";

        // return readable JSON. If you prefer CSV, transform here.
        return JSON.stringify(filtered);
      }
      if (typeof val === "object") return JSON.stringify(val);
      return String(val);
    };

    // ----------------- END: helper baru -----------------

    // Tambahkan baris per instance
    for (const inst of instances) {
      const row = {
        meta_flowTemplate: flowTemplate.title,
        meta_desc: flowTemplate.desc,
        meta_instanceTitle: inst.instanceTitle,
        meta_globalIndex: inst.globalIndex,
        meta_requestedBy: inst.requestedBy?.username || "",
        meta_createdAt: new Date(inst.createdAt).toLocaleDateString("id-ID"),
        meta_overallStatus: inst.overallStatus,
        meta_currentStatusIndex:
          inst.currentStatusIndex + "/" + inst.statuses.length,
      };
      // MAP requestData (di dalam for (const inst of instances) { ... })
      for (const reqInput of flowTemplate.request || []) {
        const inputId = idToStr(reqInput._id);
        const vKey = `req_${inputId}`; // gunakan string id sebagai key kolom juga (lebih aman)
        const tKey = `req_${inputId}_type`;
        const tbKey = `req_${inputId}_tableKeys`;
        const rawVal = inst.requestData ? inst.requestData[inputId] : undefined;

        row[vKey] = formatValue(
          reqInput.tipe,
          rawVal,
          reqInput.table?.keys,
          reqInput.table?.keysType,
        );
        // optional: tampilkan tipe hanya kalau bukan table, atau hapus sama sekali kalau ga mau debug
        row[tKey] = reqInput.tipe === "table" ? "" : reqInput.tipe;

        if (reqInput.tipe === "table") {
          const tableKeys = Array.isArray(reqInput.table?.keys)
            ? reqInput.table.keys
            : [];
          if (tableKeys.length > 0) {
            row[tbKey] = tableKeys.join(" | ");
          }
        }
      }

      // MAP statuses requirements (di bagian mapping statuses)
      for (let i = 0; i < (flowTemplate.status || []).length; i++) {
        const stTpl = flowTemplate.status[i];
        const stInst = inst.statuses?.[i] || {};
        // ...
        for (const req of stTpl.requirements || []) {
          const reqIdStr = idToStr(req._id);
          const rKey = `st_${i}_req_${reqIdStr}`;
          const rTypeKey = `st_${i}_req_${reqIdStr}_type`;
          const rawVal = stInst?.requirementsData
            ? stInst.requirementsData[reqIdStr]
            : undefined;

          row[rKey] = formatValue(
            req.tipe,
            rawVal,
            req.table?.keys,
            req.table?.keysType,
          );
          row[rTypeKey] = req.tipe === "table" ? "" : req.tipe;

          if (req.tipe === "table") {
            const tableKeys = Array.isArray(req.table?.keys)
              ? req.table.keys
              : [];
            if (tableKeys.length > 0) {
              const rTableKey = `st_${i}_req_${reqIdStr}_tableKeys`;
              row[rTableKey] = tableKeys.join(" | ");
            }
          }
        }
      }

      worksheet.addRow(row);
    }

    // Kirim sebagai file download
    const filename = `process-detail-${month}.xlsx`;
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    const buffer = await workbook.xlsx.writeBuffer();
    res.setHeader("Content-Length", buffer.length);
    return res.status(200).send(buffer);
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

router.post("/download-detail-table-column", async (req, res) => {
  const { flowTemplateId, month } = req.body;

  if (!flowTemplateId || !month) {
    return res.status(400).json({
      message: "flowTemplateId dan month wajib diisi.",
    });
  }

  try {
    const flowTemplate = await FlowAndPoint.findOne({
      _id: flowTemplateId,
      org: req.user.org,
    })
      .populate({ path: "request", model: "Input" })
      .populate({ path: "status.requirements", model: "Input" })
      .populate({
        path: "status.authorized",
        model: "UserRefrensi",
        select: "_id username",
      })
      .lean();

    if (!flowTemplate) {
      return res.status(404).json({ message: "Flow template not found" });
    }

    // ---------- Helpers ----------
    const idToStr = (id) => (typeof id === "string" ? id : String(id));

    const normalizeTableRows = (tableData, keys) => {
      if (!Array.isArray(tableData)) return [];
      const cols = Array.isArray(keys) ? keys : [];

      return tableData.map((row) => {
        if (Array.isArray(row)) {
          const obj = {};
          cols.forEach((k, i) => {
            obj[k] = row[i] !== undefined ? row[i] : "";
          });
          return obj;
        }

        if (row && typeof row === "object") {
          const rowKeys = Object.keys(row);
          const hasAnyKey = cols.some((k) =>
            Object.prototype.hasOwnProperty.call(row, k),
          );
          if (hasAnyKey) {
            const obj = {};
            cols.forEach((k) => {
              obj[k] = row[k] !== undefined ? row[k] : "";
            });
            return obj;
          }

          if (rowKeys.length === 1) {
            const soleKey = rowKeys[0];
            const val = row[soleKey];
            if (Array.isArray(val)) {
              const obj = {};
              cols.forEach((k, i) => {
                obj[k] = val[i] !== undefined ? val[i] : "";
              });
              return obj;
            }
            // fallback: scalar -> first column
            const obj = {};
            cols.forEach((k, i) => {
              obj[k] = i === 0 ? val : "";
            });
            return obj;
          }

          // partial fuzzy match
          const obj = {};
          cols.forEach((k) => {
            const foundKey =
              rowKeys.find((rk) => rk === k) ||
              rowKeys.find((rk) =>
                rk
                  .toString()
                  .toLowerCase()
                  .includes(k.toString().toLowerCase()),
              ) ||
              null;
            obj[k] = foundKey ? row[foundKey] : "";
          });
          return obj;
        }

        // scalar fallback
        const fallback = {};
        cols.forEach((k, i) => {
          fallback[k] = i === 0 ? row : "";
        });
        return fallback;
      });
    };

    const filterImageColumnsFromTable = (
      tableData,
      keys = [],
      keysType = [],
    ) => {
      if (!Array.isArray(tableData)) return [];
      const normalized = normalizeTableRows(tableData, keys);
      return normalized.map((row) => {
        const filtered = {};
        keys.forEach((key, idx) => {
          const kt = Array.isArray(keysType) ? keysType[idx] : undefined;
          const value = row[key];
          if (kt === "image") {
            if (typeof value === "string" && value.startsWith("http"))
              filtered[key] = value;
            else filtered[key] = "";
          } else {
            if (value === undefined || value === null) filtered[key] = "";
            else if (typeof value === "object")
              filtered[key] = JSON.stringify(value);
            else filtered[key] = String(value);
          }
        });
        return filtered;
      });
    };

    const formatValue = (tipe, val, keys = [], keysType = []) => {
      if (val === undefined || val === null) return "";
      if (tipe === "date") {
        try {
          return new Date(val).toLocaleDateString("id-ID");
        } catch {
          return String(val);
        }
      }
      if (tipe === "table") {
        const filtered = filterImageColumnsFromTable(val, keys, keysType);
        if (!Array.isArray(filtered) || filtered.length === 0) return [];
        return filtered; // for table: return array-of-rows (we'll handle it outside)
      }
      if (typeof val === "object") return JSON.stringify(val);
      return String(val);
    };
    // ---------- end helpers ----------

    // ---------- Workbook & single sheet ----------
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Detail dalam satu row");

    // Meta columns
    const metaColumns = [
      { header: "Template", key: "meta_flowTemplate", width: 24 },
      { header: "Template Desc", key: "meta_desc", width: 30 },
      { header: "Judul Kunjungan", key: "meta_instanceTitle", width: 24 },
      { header: "Customer", key: "meta_customer", width: 24 },
      { header: "Clock In Coords", key: "meta_coordsClockIn", width: 24 },
      { header: "Clock Out Coords", key: "meta_coordsClockOut", width: 24 },
      { header: "Clock In Time", key: "meta_timeClockIn", width: 24 },
      { header: "Clock Out Time", key: "meta_timeClockOut", width: 24 },
      { header: "Clock In Photo", key: "meta_faceClockIn", width: 24 },
      { header: "Clock Out Photo", key: "meta_faceClockOut", width: 24 },
      { header: "Note Clock In", key: "meta_noteClockIn", width: 24 },
      { header: "Note Clock Out", key: "meta_noteClockOut", width: 24 },
      { header: "Status Clock In", key: "meta_statusClockIn", width: 20 },
      { header: "Status Clock Out", key: "meta_statusClockOut", width: 20 },
      { header: "Vendor", key: "meta_vendor", width: 24 },
      { header: "Global Index", key: "meta_globalIndex", width: 18 },
      { header: "Nama Sales", key: "meta_requestedBy", width: 20 },
      { header: "Waktu Dibuat", key: "meta_createdAt", width: 18 },
      { header: "Status Kunjungan", key: "meta_overallStatus", width: 16 },
      {
        header: "Tahap Approval",
        key: "meta_currentStatusIndex",
        width: 12,
      },
    ];

    // We'll build columns dynamic: non-table fields + table keys expanded
    const columns = [...metaColumns];

    // Collect table inputs globally to decide header naming (if more than 1 table => prefix)
    const tableInputs = []; // { idStr, title, keys, keysType, source, statusIndex }
    // 1) request inputs
    for (const reqInput of flowTemplate.request || []) {
      const inputId = idToStr(reqInput._id);
      if (reqInput.tipe === "table") {
        tableInputs.push({
          idStr: inputId,
          title: reqInput.title || `req_${inputId}`,
          keys: Array.isArray(reqInput.table?.keys) ? reqInput.table.keys : [],
          keysType: Array.isArray(reqInput.table?.keysType)
            ? reqInput.table.keysType
            : [],
          source: "request",
        });
      } else {
        columns.push({
          header: reqInput.title || `req_${inputId}`,
          key: `req_${inputId}`,
          width: 24,
        });
      }
    }

    // 2) statuses requirements
    for (let i = 0; i < (flowTemplate.status || []).length; i++) {
      const stTpl = flowTemplate.status[i];
      columns.push({
        header: stTpl.title,
        key: `st_${i}_title`,
        width: 24,
      });
      columns.push({
        header: `Authorized for ${stTpl.title}`,
        key: `st_${i}_authorized`,
        width: 30,
      });

      for (const req of stTpl.requirements || []) {
        const rId = idToStr(req._id);
        if (req.tipe === "table") {
          tableInputs.push({
            idStr: rId,
            title: req.title || `st_${i}_req_${rId}`,
            keys: Array.isArray(req.table?.keys) ? req.table.keys : [],
            keysType: Array.isArray(req.table?.keysType)
              ? req.table.keysType
              : [],
            source: `status`,
            statusIndex: i,
          });
        } else {
          columns.push({
            header: req.title || `st_${i}_req_${rId}`,
            key: `st_${i}_req_${rId}`,
            width: 24,
          });
        }
      }
    }

    // Decide header naming: if more than 1 tableInputs overall -> prefix title|col, else use col only
    const prefixTables = tableInputs.length > 1;

    // Add expanded columns for all table inputs (tableInputs order preserved)
    // We'll generate unique internal keys (safe for ExcelJS) but readable headers
    tableInputs.forEach((t, ti) => {
      const prefix = prefixTables ? `${t.title} | ` : "";
      t.keys.forEach((colName, ci) => {
        const colKey = `tbl_${t.idStr}_${ci}`; // internal unique key
        columns.push({
          header: `${prefix}${colName}`,
          key: colKey,
          width: 22,
        });
        // store mapping to use when filling rows
        if (!t._colMap) t._colMap = [];
        t._colMap.push({ colName, colKey, ci });
      });
    });

    worksheet.columns = columns;
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "2cd451" },
    };

    // Ambil instances
    const year = parseInt(month.split("-")[0]);
    const monthNumber = parseInt(month.split("-")[1]);
    const startDate = new Date(year, monthNumber - 1, 1);
    const endDate = new Date(year, monthNumber, 0, 23, 59, 59, 999);

    const query = {
      flowTemplate: flowTemplateId,
      org: req.user.org,
      createdAt: {
        $gte: new Date(startDate),
        $lt: new Date(endDate),
      },
    };

    const instances = await FlowInstance.find(query)
      .populate("requestedBy")
      .populate("customer", "Name")
      .populate("vendor")
      .lean();

    if (!instances?.length) {
      return res
        .status(421)
        .json({ message: "Tidak ada data dengan konfigurasi ini" });
    }

    // For each instance, create as many rows as the max table-row-count among its table inputs
    for (const inst of instances) {
      // Prepare non-table base values
      const baseMeta = {
        meta_flowTemplate: flowTemplate.title,
        meta_desc: flowTemplate.desc,
        meta_instanceTitle: inst.instanceTitle,
        meta_customer: inst.customer?.Name || "",
        meta_coordsClockIn: inst.coordsClockIn?.coordinates
          ? `[${inst.coordsClockIn.coordinates[0]}, ${inst.coordsClockIn.coordinates[1]}]`
          : "",
        meta_coordsClockOut: inst.coordsClockOut?.coordinates
          ? `[${inst.coordsClockOut.coordinates[0]}, ${inst.coordsClockOut.coordinates[1]}]`
          : "",
        meta_timeClockIn: inst.timeClockIn
          ? indonesianTime(inst.timeClockIn)
          : "",
        meta_timeClockOut: inst.timeClockOut
          ? indonesianTime(inst.timeClockOut)
          : "",
        meta_faceClockIn: inst.faceClockIn || "",
        meta_faceClockOut: inst.faceClockOut || "",
        meta_noteClockIn: inst.noteClockIn || "",
        meta_noteClockOut: inst.noteClockOut || "",
        meta_statusClockIn: inst.statusClockIn || "",
        meta_statusClockOut: inst.statusClockOut || "",
        meta_vendor: inst.vendor?.name || "",
        meta_globalIndex: inst.globalIndex,
        meta_requestedBy: inst.requestedBy?.username || "",
        meta_createdAt: new Date(inst.createdAt).toLocaleDateString("id-ID"),
        meta_overallStatus: inst.overallStatus,
        meta_currentStatusIndex:
          inst.currentStatusIndex + 1 + "/" + inst.statuses.length,
      };

      // Non-table request fields
      for (const reqInput of flowTemplate.request || []) {
        if (reqInput.tipe === "table") continue;
        const inputIdStr = idToStr(reqInput._id);
        const vKey = `req_${inputIdStr}`;
        const rawVal = inst.requestData?.[inputIdStr];
        baseMeta[vKey] = formatValue(
          reqInput.tipe,
          rawVal,
          reqInput.table?.keys,
          reqInput.table?.keysType,
        );
      }

      // Non-table status requirements
      for (let i = 0; i < (flowTemplate.status || []).length; i++) {
        const stTpl = flowTemplate.status[i];
        const stInst = inst.statuses?.[i] || {};
        baseMeta[`st_${i}_title`] = stTpl.title;
        baseMeta[`st_${i}_authorized`] = (stTpl.authorized || [])
          .map((u) => u?.username)
          .filter(Boolean)
          .join(", ");

        for (const req of stTpl.requirements || []) {
          if (req.tipe === "table") continue;
          const rIdStr = idToStr(req._id);
          const rKey = `st_${i}_req_${rIdStr}`;
          const rawVal = stInst?.requirementsData?.[rIdStr];
          baseMeta[rKey] = formatValue(
            req.tipe,
            rawVal,
            req.table?.keys,
            req.table?.keysType,
          );
        }
      }

      // For each table input, get its rows for this instance
      const tableRowsPerInput = tableInputs.map((t) => {
        let rawVal;
        if (t.source === "request") rawVal = inst.requestData?.[t.idStr];
        else if (t.source === "status") {
          const idx = t.statusIndex;
          rawVal = inst.statuses?.[idx]?.requirementsData?.[t.idStr];
        }
        const rows = filterImageColumnsFromTable(
          rawVal || [],
          t.keys,
          t.keysType,
        );
        return rows;
      });

      // Determine max rows across table inputs for this instance (min 1 so we still output 1 row if no table)
      const maxRows = Math.max(
        1,
        ...tableRowsPerInput.map((r) => (Array.isArray(r) ? r.length : 0)),
      );

      // produce rows
      for (let ri = 0; ri < maxRows; ri++) {
        const rowObj = {};

        // meta only on first row of the instance (ri === 0). If you prefer to repeat, change logic.
        if (ri === 0) {
          Object.assign(rowObj, baseMeta);
        } else {
          // leave meta blank to reduce clutter (easy to change)
          for (const m of metaColumns) rowObj[m.key] = "";
        }

        // fill table columns: for each table input, each column
        for (let ti = 0; ti < tableInputs.length; ti++) {
          const t = tableInputs[ti];
          const rows = tableRowsPerInput[ti] || [];
          const currentRow = rows[ri] || {};
          // t._colMap has mapping {colName, colKey}
          (t._colMap || []).forEach(({ colName, colKey }) => {
            rowObj[colKey] = currentRow[colName] ?? "";
          });
        }

        // Add row to worksheet
        worksheet.addRow(rowObj);
      }
    }

    // Kirim file
    const filename = `process-detail-${month}.xlsx`;
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    const buffer = await workbook.xlsx.writeBuffer();
    res.setHeader("Content-Length", buffer.length);
    return res.status(200).send(buffer);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

router.get("/getUnfinishedList", async (req, res) => {
  try {
    const flowInstances = await FlowInstance.find({
      "requestedBy._id": String(req.user._id),
      org: req.user.org,
      isRequestFinished: false,
    })
      .select(
        "instanceTitle  requestDate globalIndex statusClockIn globalIndex flowTemplate",
      )
      .populate({
        path: "customer",
        model: "Customer",
      });
    return res.json({
      data: flowInstances,
      message: "Berhasil mendapatkan",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

// Endpoint untuk clock-in
router.post("/create-absensi", async (req, res) => {
  //validasi
  try {
    const {
      flowTemplateId,
      customer,
      coordsClockIn,
      timeClockIn,
      faceClockIn,
      noteClockIn,
      isInside,
    } = req.body;

    if (
      await checkSameCustomerAgain({
        customerId: customer,
        org: req.user.org,
        req,
      })
    ) {
      return res.status(400).json({
        message: "Anda mengunjungi customer ini lagi dalam waktu terlalu dekat",
      });
    }

    // Validasi data yang diperlukan
    if (!flowTemplateId || !customer || !coordsClockIn || !timeClockIn) {
      return res.status(400).json({
        success: false,
        message:
          "Data absensi tidak lengkap. Pastikan customer, koordinat, waktu, dan foto wajah sudah diisi.",
      });
    }

    // Cek apakah flow template ada
    const template = await FlowAndPoint.findById(flowTemplateId).populate([
      { path: "request" }, // Populate dokumen Input di dalam array request
    ]);
    if (!template) {
      return res.status(404).json({
        success: false,
        message: "Flow template tidak ditemukan.",
      });
    }

    const fullDesc = req.user?.description?.toUpperCase() || "";
    const vendorDescParts = fullDesc.split("_");
    const vendorNameHint = vendorDescParts.length > 1 ? vendorDescParts[1] : fullDesc;
    const vendorNameHintFull = fullDesc;

    let vendorDoc = await Vendor.findOne({
      org: req.user.org,
      "members._id": String(req.user._id),
    });

    if (!vendorDoc && (vendorNameHint || vendorNameHintFull)) {
      vendorDoc = await Vendor.findOne({
        org: req.user.org,
        $or: [
          { name: vendorNameHint },
          { name: vendorNameHintFull },
          { name: vendorNameHint?.toUpperCase() },
          { name: vendorNameHintFull?.toUpperCase() },
        ],
      });
    }

    if (!vendorDoc) {
      //daftar kan vendor baru
      vendorDoc = await Vendor.create({
        name: vendorNameHint,
        org: req.user.org,
        members: [
          {
            _id: String(req.user._id),
            username: req.user.username,
            email: req.user.email,
            org: String(req.user.org),
            description: req.user.description,
          },
        ],
      });
    }
    const userId = req.user._id;

    //cek apakah ada yang belum selesai
    const flowInstance = await FlowInstance.find({
      requestedBy: userId,
      org: req.user.org,
      isRequestFinished: false,
    });
    if (flowInstance.length > 0) {
      return res.status(400).json({
        message:
          "tidak bisa memulai baru, masih ada yang belum selesai pergi ke HOME",
      });
    }

    // Generate global index
    const globalIndex = await generateGlobalIndex(req, "globalIndex");

    const customerDB = await Customer.findById(customer);

    let coordsClockInFormated = {};
    if (!Array.isArray(coordsClockIn)) {
      return res.status(400).json({
        message: "format Koordinat clock in salah",
      });
    } else {
      coordsClockInFormated = {
        type: "Point",
        coordinates: [coordsClockIn[1], coordsClockIn[0]], // Frontend: [lat, lng] -> GeoJSON: [lng, lat]
      };
    }

    // Validasi koordinat yang valid untuk MongoDB
    if (
      typeof coordsClockInFormated.coordinates[0] === "number" &&
      typeof coordsClockInFormated.coordinates[1] === "number" &&
      coordsClockInFormated.coordinates[0] >= -180 &&
      coordsClockInFormated.coordinates[0] <= 180 &&
      coordsClockInFormated.coordinates[1] >= -90 &&
      coordsClockInFormated.coordinates[1] <= 90
    ) {
      // Format GeoJSON sudah benar, langsung gunakan
      if (
        customerDB.location.coordinates[0] !==
          coordsClockInFormated.coordinates[0] ||
        customerDB.location.coordinates[1] !==
          coordsClockInFormated.coordinates[1]
      ) {
        customerDB.location = coordsClockInFormated;
        await customerDB.save();
      }
    } else {
      console.error("Invalid coordinates:", coordsClockInFormated.coordinates);
      return res.status(400).json({
        message: "Koordinat tidak valid",
      });
    }

    //cek note
    if (!isInside && !noteClockIn) {
      return res.status(400).json({
        message: "Anda berada di luar radius. Harap tambahkan catatan",
      });
    }

    const isVendorInclude = await FlowAndPoint.findOne({
      _id: flowTemplateId,
      org: req.user.org,
      allowedVendorToRequest: { $in: [vendorDoc?._id] },
    }).lean();

    const isUserPrivateInclude = await FlowAndPoint.findOne({
      _id: flowTemplateId,
      org: req.user.org,
      "allowedSpecificUserToRequest._id": userId,
    });

    if (!template) {
      return res.status(400).json({ message: "Flow template tidak ditemukan" });
    }

    //validasi apakah si user boleh untuk buat request
    if (template.isAllowanceModeRequest) {
      if (template.mode === "private") {
        if (!isUserPrivateInclude) {
          return res.status(400).json({
            message:
              "Flow template ini private dan anda tidak memiliki autorisasi untuk melakukan request ini",
          });
        }
      }
      if (template.mode == "vendor") {
        if (!isVendorInclude) {
          return res.status(400).json({
            message: "vendor anda tidak terdaftar untuk melakukan request ini",
          });
        }
      }
    }

    // Buat flow instance untuk absensi
    const absensiInstance = new FlowInstance({
      instanceTitle: `${customerDB.Name} visit`,
      flowTemplate: flowTemplateId,
      requestedBy: req.user,
      requestData: {}, // Kosong karena ini hanya untuk absensi
      currentStatusIndex: 0,
      //absensi start --
      customer: customer,
      coordsClockIn: coordsClockInFormated,
      timeClockIn: timeClockIn,
      faceClockIn: faceClockIn,
      noteClockIn: noteClockIn,
      isRequestFinished: false,
      statusClockIn: isInside ? "in-range" : "out-of-range",
      org: req.user.org,
      globalIndex: globalIndex,
      vendor: vendorDoc?._id,
      statuses: [], // Kosong karena ini hanya untuk absensi
    });

    await absensiInstance.save();

    return res.json({
      success: true,
      message: "Absensi berhasil disimpan.",
      data: {
        instanceId: absensiInstance._id,
        globalIndex: globalIndex,
      },
    });
  } catch (error) {
    console.error("Error creating absensi:", error);
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat menyimpan absensi.",
      error: error.message,
    });
  }
});

router.get("/my-stats", async (req, res) => {
  try {
    const username = req.user.username;

    // Parameter tanggal - buat lebih longgar atau optional
    const { startDate, endDate } = req.query;

    let start, end;

    start = new Date(startDate);
    end = new Date(endDate);

    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);

    // Ambil vendor dari username
    const usernameParts = username ? username.split(".") : [];
    const vendor = usernameParts.length > 1 ? usernameParts[1] : "";

    //stats kunjunga
    const userStats = await FlowInstance.aggregate([
      {
        $match: {
          "requestedBy.username": username,
          createdAt: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: "$requestedBy.username",
          totalAktivitas: { $sum: 1 },
          lastActivity: { $max: "$createdAt" },
          completed: {
            $sum: {
              $cond: [{ $eq: ["$overallStatus", "completed"] }, 1, 0],
            },
          },
          inprogress: {
            $sum: {
              $cond: [
                {
                  $in: [
                    { $toLower: "$overallStatus" },
                    ["in-progress", "inprogress", "in progress", "pending"],
                  ],
                },
                1,
                0,
              ],
            },
          },
          rejected: {
            $sum: {
              $cond: [{ $eq: ["$overallStatus", "rejected"] }, 1, 0],
            },
          },
          draft: {
            $sum: {
              $cond: [{ $eq: ["$overallStatus", "draft"] }, 1, 0],
            },
          },
        },
      },
    ]);

    //stats so
    const userStatsSO = await salesOrderService.myStatsSo(
      startDate,
      endDate,
      req.user,
    );

    // 1. Ambil data mentah (dengan proteksi jika data kosong)
    const statsFlow = userStats[0] || {
      totalAktivitas: 0,
      completed: 0,
      inprogress: 0,
      rejected: 0,
      draft: 0,
      lastActivity: null,
    };

    const statsSO = userStatsSO?.data || {
      "Total Aktivitas": 0,
      completed: 0,
      pending: 0,
      canceled: 0,
      "Jam Aktifitas Terakhir": null,
    };

    // 2. Cari yang Teranyar (Last Activity)
    const dateFlow = statsFlow.lastActivity
      ? new Date(statsFlow.lastActivity)
      : new Date(0);
    const dateSO = statsSO["Jam Aktifitas Terakhir"]
      ? new Date(statsSO["Jam Aktifitas Terakhir"])
      : new Date(0);

    // Bandingkan mana yang lebih baru
    const latestDate = dateFlow > dateSO ? dateFlow : dateSO;
    // Jika keduanya kosong, gunakan waktu sekarang
    const finalDate = latestDate.getTime() === 0 ? new Date() : latestDate;

    // 3. Format Tanggal & Jam untuk Output
    const tanggalAktifitasTerakhir = finalDate.toISOString().split("T")[0];
    const jamAktifitasTerakhir = finalDate
      .toLocaleString("id-ID", {
        timeZone: "Asia/Jakarta",
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
      })
      .replace(":", ".");

    // 4. Susun Hasil Akhir (Variabel Banyak/Terpisah)
    const result = {
      name: username,
      vendor: vendor,

      // Data yang digabung
      totalAktifitas:
        statsFlow.totalAktivitas + statsSO["Total Aktivitas"] || 0,
      tanggalAktifitasTerakhir,
      jamAktifitasTerakhir,

      // Data Flow (Tetap banyak/terpisah)
      flow_completed: statsFlow.completed || 0,
      flow_inprogress: statsFlow.inprogress || 0,
      flow_rejected: statsFlow.rejected || 0,
      flow_draft: statsFlow.draft || 0,

      // Data Sales Order (Tetap banyak/terpisah)
      so_completed: statsSO.completed || 0,
      so_pending: statsSO.pending || 0,
      so_canceled: statsSO.canceled || 0,
    };

    return res.json(result);
  } catch (error) {
    console.error("Error in my-stats:", error);
    return res.status(500).json({
      message: error?.message || "Internal Server Error",
      error: error.toString(),
    });
  }
});

//utils
export function indonesianTime(timeUTC) {
  return timeUTC?.toLocaleString("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export default router;
