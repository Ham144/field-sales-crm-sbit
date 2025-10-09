import ExcelJS from "exceljs";
import FlowInstance from "../models/FlowInstance.model.js";
import Customer from "../models/Customer.model.js";
import Agenda from "../models/Agenda.model.js";
import IndividuTarget from "../models/IndividuTarget.model.js";
import { userService } from "../utils/userServices.js";

const makeCsvSummary = async () => {
  try {
    console.log("🚀 Starting CSV Summary generation...");

    // Set tanggal hari ini
    const today = new Date();
    const startOfDay = new Date(today.setHours(0, 0, 0, 0));
    const endOfDay = new Date(today.setHours(23, 59, 59, 999));

    console.log("📅 Date range:", { startOfDay, endOfDay });

    // ========================================
    // OVERVIEW SECTION
    // ========================================
    console.log("📊 Generating overview data...");

    // 1. Jumlah kunjungan hari ini
    const totalVisitsToday = await FlowInstance.countDocuments({
      createdAt: {
        $gte: startOfDay,
        $lt: endOfDay,
      },
    });

    // 2. Total waktu kunjungan (duration)
    const flowInstancesForDuration = await FlowInstance.find({
      createdAt: {
        $gte: startOfDay,
        $lt: endOfDay,
      },
      timeClockIn: { $exists: true },
      timeClockOut: { $exists: true },
    })
      .select("timeClockIn timeClockOut")
      .lean();

    let totalDurationMs = 0;
    flowInstancesForDuration.forEach((instance) => {
      if (instance.timeClockIn && instance.timeClockOut) {
        const duration =
          new Date(instance.timeClockOut) - new Date(instance.timeClockIn);
        totalDurationMs += duration;
      }
    });

    const totalDurationHours =
      Math.round((totalDurationMs / (1000 * 60 * 60)) * 100) / 100;

    // 3. Progress target individu
    const activeTargets = await IndividuTarget.find({
      expiredAt: { $gte: new Date() },
    }).lean();

    let totalProgress = 0;
    let targetCount = 0;

    for (const target of activeTargets) {
      // Hitung progress berdasarkan mode
      if (target.mode === "byVisitQuantity") {
        const visitCount = await FlowInstance.countDocuments({
          "requestedBy._id": target.userId,
          overallStatus: "completed",
          createdAt: {
            $gte: startOfDay,
            $lt: endOfDay,
          },
        });
        const progress = (visitCount / target.targetNumber) * 100;
        totalProgress += Math.min(progress, 100);
        targetCount++;
      } else if (target.mode === "byProductQuantity") {
        // Hitung total qty produk untuk user ini hari ini
        const flowInstances = await FlowInstance.find({
          "requestedBy._id": target.userId,
          overallStatus: "completed",
          createdAt: {
            $gte: startOfDay,
            $lt: endOfDay,
          },
        })
          .select("requestData")
          .lean();

        let totalQty = 0;
        for (const inst of flowInstances) {
          const rd = inst?.requestData;
          if (!rd || typeof rd !== "object") continue;

          for (const inputId of Object.keys(rd)) {
            const raw = rd[inputId];
            if (!raw) continue;

            let rows = [];
            if (Array.isArray(raw)) {
              rows = raw.filter((r) => r && Array.isArray(r.values));
            } else if (raw && typeof raw === "object") {
              if (Array.isArray(raw.tableData)) {
                rows = raw.tableData.filter(
                  (r) => r && Array.isArray(r.values)
                );
              } else {
                rows = Object.values(raw).filter(
                  (r) => r && Array.isArray(r.values)
                );
              }
            }

            for (const row of rows) {
              const values = row.values || [];
              const qtyNum = Number(values[3]) || 0;
              totalQty += qtyNum;
            }
          }
        }

        const progress = (totalQty / target.targetNumber) * 100;
        totalProgress += Math.min(progress, 100);
        targetCount++;
      }
    }

    const averageProgress =
      targetCount > 0
        ? Math.round((totalProgress / targetCount) * 100) / 100
        : 0;

    console.log("✅ Overview data generated:", {
      totalVisitsToday,
      totalDurationHours,
      averageProgress,
      activeTargets: activeTargets.length,
    });

    // ========================================
    // COLLECT ACTIVE ACCOUNTS
    // ========================================
    console.log("👥 Collecting active accounts...");

    const collectActiveAccountToday = await FlowInstance.find({
      createdAt: {
        $gte: startOfDay,
        $lt: endOfDay,
      },
    })
      .select("requestedBy")
      .lean();

    // Get unique accounts
    const uniqueAccounts = [];
    const accountIds = new Set();

    collectActiveAccountToday.forEach((instance) => {
      if (
        instance.requestedBy &&
        instance.requestedBy._id &&
        !accountIds.has(instance.requestedBy._id)
      ) {
        accountIds.add(instance.requestedBy._id);
        uniqueAccounts.push(instance.requestedBy);
      }
    });

    console.log(`✅ Found ${uniqueAccounts.length} active accounts`);

    // ========================================
    // CREATE EXCEL WORKBOOK
    // ========================================
    console.log("📊 Creating Excel workbook...");

    const workbook = new ExcelJS.Workbook();

    // Add overview sheet
    const overviewSheet = workbook.addWorksheet("Overview");

    // Overview data
    overviewSheet.columns = [
      { header: "Metric", key: "metric", width: 30 },
      { header: "Value", key: "value", width: 20 },
      { header: "Description", key: "description", width: 50 },
    ];

    overviewSheet.addRows([
      {
        metric: "Total Kunjungan Hari Ini",
        value: totalVisitsToday,
        description: "Jumlah flow instance yang dibuat hari ini",
      },
      {
        metric: "Total Durasi Kunjungan (Jam)",
        value: totalDurationHours,
        description: "Total waktu clock-in sampai clock-out hari ini",
      },
      {
        metric: "Rata-rata Progress Target (%)",
        value: `${averageProgress}%`,
        description: "Rata-rata pencapaian target individu hari ini",
      },
      {
        metric: "Jumlah Target Aktif",
        value: activeTargets.length,
        description: "Target individu yang masih aktif",
      },
      {
        metric: "Jumlah Account Aktif",
        value: uniqueAccounts.length,
        description: "Account yang melakukan kunjungan hari ini",
      },
    ]);

    // Style overview sheet
    overviewSheet.getRow(1).font = { bold: true };
    overviewSheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFE6F3FF" },
    };

    // ========================================
    // PROCESS EACH ACCOUNT
    // ========================================
    console.log("🔄 Processing each account...");

    for (const account of uniqueAccounts) {
      console.log(`Processing account: ${account.username || account._id}`);

      // Create sheet for this account
      const accountSheet = workbook.addWorksheet(
        `${account.username || "Account"}_${account._id.slice(-4)}`
      );

      // Set up columns
      accountSheet.columns = [
        { header: "Account Name", key: "accountName", width: 20 },
        { header: "Customer Name", key: "customerName", width: 25 },
        { header: "Instance Title", key: "instanceTitle", width: 30 },
        { header: "Flow Template", key: "flowTemplate", width: 20 },
        { header: "Clock In Time", key: "clockInTime", width: 20 },
        { header: "Clock Out Time", key: "clockOutTime", width: 20 },
        { header: "Duration (Hours)", key: "duration", width: 15 },
        { header: "Photo Clock In", key: "photoClockIn", width: 30 },
        { header: "Photo Clock Out", key: "photoClockOut", width: 30 },
        { header: "Todo Completed", key: "todoCompleted", width: 40 },
        { header: "Products & Qty", key: "productsQty", width: 50 },
        { header: "Note Clock In", key: "noteClockIn", width: 30 },
        { header: "Note Clock Out", key: "noteClockOut", width: 30 },
        { header: "Status", key: "status", width: 15 },
      ];

      // Style header
      accountSheet.getRow(1).font = { bold: true };
      accountSheet.getRow(1).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFE6F3FF" },
      };

      // Get flow instances for this account today
      const accountFlowInstances = await FlowInstance.find({
        "requestedBy._id": account._id,
        createdAt: {
          $gte: startOfDay,
          $lt: endOfDay,
        },
      })
        .populate("customer", "Name No")
        .lean();

      console.log(`  Found ${accountFlowInstances.length} flow instances`);

      // Process each flow instance
      for (const flowInstance of accountFlowInstances) {
        // Get customer name
        const customerName = flowInstance.customer
          ? `${flowInstance.customer.Name} (${flowInstance.customer.No})`
          : "No Customer";

        // Calculate duration
        let duration = 0;
        if (flowInstance.timeClockIn && flowInstance.timeClockOut) {
          const durationMs =
            new Date(flowInstance.timeClockOut) -
            new Date(flowInstance.timeClockIn);
          duration = Math.round((durationMs / (1000 * 60 * 60)) * 100) / 100;
        }

        // Get todo completed for this flow instance
        let todoCompleted = [];
        if (flowInstance.customer) {
          const agenda = await Agenda.findOne({
            assignedFor: { $elemMatch: { _id: account._id } },
            tanggal: {
              $gte: startOfDay,
              $lt: endOfDay,
            },
          }).lean();

          if (agenda && agenda.todo) {
            const completedTodos = agenda.todo
              .filter(
                (todo) =>
                  todo.done && todo.doneBy && todo.doneBy._id === account._id
              )
              .map((todo) => todo.task);
            todoCompleted = completedTodos;
          }
        }

        // Get products and quantities (complex part)
        let productsQty = [];
        const rd = flowInstance?.requestData;
        if (rd && typeof rd === "object") {
          for (const inputId of Object.keys(rd)) {
            const raw = rd[inputId];
            if (!raw) continue;

            let rows = [];
            if (Array.isArray(raw)) {
              rows = raw.filter((r) => r && Array.isArray(r.values));
            } else if (raw && typeof raw === "object") {
              if (Array.isArray(raw.tableData)) {
                rows = raw.tableData.filter(
                  (r) => r && Array.isArray(r.values)
                );
              } else {
                rows = Object.values(raw).filter(
                  (r) => r && Array.isArray(r.values)
                );
              }
            }

            for (const row of rows) {
              const values = row.values || [];
              const itemNo = values[0];
              const brand = values[1];
              const description = values[2];
              const qtyNum = Number(values[3]) || 0;

              if (itemNo && qtyNum > 0) {
                productsQty.push(
                  `${itemNo} (${brand}) - ${description}: ${qtyNum}`
                );
              }
            }
          }
        }

        // Add row to sheet
        accountSheet.addRow({
          accountName: account.username || account._id,
          customerName,
          instanceTitle: flowInstance.instanceTitle,
          flowTemplate: flowInstance.flowTemplate,
          clockInTime: flowInstance.timeClockIn
            ? new Date(flowInstance.timeClockIn).toLocaleString("id-ID")
            : "N/A",
          clockOutTime: flowInstance.timeClockOut
            ? new Date(flowInstance.timeClockOut).toLocaleString("id-ID")
            : "N/A",
          duration: duration > 0 ? `${duration}h` : "N/A",
          photoClockIn: flowInstance.faceClockIn || "N/A",
          photoClockOut: flowInstance.faceClockOut || "N/A",
          todoCompleted: todoCompleted.join("; ") || "N/A",
          productsQty: productsQty.join("; ") || "N/A",
          noteClockIn: flowInstance.noteClockIn || "N/A",
          noteClockOut: flowInstance.noteClockOut || "N/A",
          status: flowInstance.overallStatus || "N/A",
        });
      }

      // Auto-fit columns
      accountSheet.columns.forEach((column) => {
        if (column.width) {
          column.width = Math.min(column.width, 50); // Max width 50
        }
      });
    }

    // ========================================
    // SAVE WORKBOOK
    // ========================================
    console.log("💾 Saving workbook...");

    const fileName = `summary_${new Date()
      .toISOString()
      .slice(0, 10)}_${Date.now()}.xlsx`;
    const filePath = `./exports/${fileName}`;

    // Ensure exports directory exists
    const exportsDir = path.dirname(filePath);
    if (!fs.existsSync(exportsDir)) {
      fs.mkdirSync(exportsDir, { recursive: true });
    }

    await workbook.xlsx.writeFile(filePath);

    console.log(`✅ Excel file saved: ${filePath}`);

    return {
      success: true,
      filePath,
      fileName,
      overview: {
        totalVisitsToday,
        totalDurationHours,
        averageProgress,
        activeTargets: activeTargets.length,
        activeAccounts: uniqueAccounts.length,
      },
    };
  } catch (error) {
    console.error("❌ Error in makeCsvSummary:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};

export default makeCsvSummary;
