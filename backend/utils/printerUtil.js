import {
  ThermalPrinter,
  PrinterTypes,
  CharacterSet,
  BreakLine,
} from "node-thermal-printer";

export const testPrintToThermalPrinter = async ({ ip, port, printerModel }) => {
  // Initialize the printer
  let printerModelInstance;
  const printerModelUpperCase = printerModel?.toUpperCase() || "";
  switch (printerModelUpperCase) {
    case "DARUMA":
      printerModelInstance = PrinterTypes.DARUMA;
      break;
    case "EPSON":
      printerModelInstance = PrinterTypes.EPSON;
      break;
    case "STAR":
      printerModelInstance = PrinterTypes.STAR;
      break;
    case "TANCA":
      printerModelInstance = PrinterTypes.TANCA;
      break;
    default:
      printerModelInstance = PrinterTypes.EPSON;
      break;
  }

  let printer = new ThermalPrinter({
    type: printerModelInstance,
    interface: `tcp://${ip}:${port}`, // Connect to your printer's IP and port
    characterSet: CharacterSet.PC852_LATIN2, // You can change character sets if needed
    breakLine: BreakLine.WORD, // Break line after words
    options: {
      timeout: 8000, // Connection timeout for network printers
    },
  });

  // Format the items into a string
  let textToPrint = "Test Berhasil";
  let isConnected = await printer.isPrinterConnected();
  if (isConnected) {
    printer.alignCenter();
    printer.setTextSize(1, 1);
    printer.println(textToPrint);
    printer.cut(); // Cut the paper after printing
    await printer.execute(); // Execute all commands to the printer
    console.log("Print completed!");
    return true;
  } else {
    console.error("printer tidak terhubung.");
    return false;
  }
};

export const printImage = async ({ ip, port, printerModel, img }) => {
  // Initialize the printer
  let printerModelInstance;
  const printerModelUpperCase = printerModel?.toUpperCase() || "";
  switch (printerModelUpperCase) {
    case "DARUMA":
      printerModelInstance = PrinterTypes.DARUMA;
      break;
    case "EPSON":
      printerModelInstance = PrinterTypes.EPSON;
      break;
    case "STAR":
      printerModelInstance = PrinterTypes.STAR;
      break;
    case "TANCA":
      printerModelInstance = PrinterTypes.TANCA;
      break;
    default:
      printerModelInstance = PrinterTypes.EPSON;
      break;
  }

  let printer = new ThermalPrinter({
    type: printerModelInstance,
    interface: `tcp://${ip}:${port}`, // Connect to your printer's IP and port
    characterSet: CharacterSet.PC852_LATIN2, // You can change character sets if needed
    breakLine: BreakLine.WORD, // Break line after words
    options: {
      timeout: 8000, // Connection timeout for network printers
    },
  });

  // Format the items into a string
  let isConnected = await printer.isPrinterConnected();
  if (isConnected) {
    printer.alignCenter();
    printer.setTextSize(1, 1);
    printer.printImageBuffer(img);
    printer.cut(); // Cut the paper after printing
    await printer.execute(); // Execute all commands to the printer
    console.log("Print completed!");
    return true;
  } else {
    console.error("printer tidak terhubung.");
    return false;
  }
};
