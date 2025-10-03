import net from "net";

function printQRTOTSPL({ printerIp, data }) {
  return new Promise((resolve, reject) => {
    const client = new net.Socket();
    client.connect(9100, printerIp, () => {
      client.write(data);
      client.end();
    });
    client.on("close", resolve);
    client.on("error", reject);
  });
}

// Generate TSPL commands for QR code printing
function generateTSPLCommands({ qrData, customerName, customerNo }) {
  const tsplCommands = `
SIZE 60 mm,40 mm
GAP 2 mm,0
DENSITY 8
SPEED 4
DIRECTION 1
CLS
QRCODE 100,100,L,5,A,0,"${qrData}"
TEXT 100,300,"3",0,1,1,"${customerName || "Customer"}"
TEXT 100,350,"2",0,1,1,"No: ${customerNo}"
PRINT 1
`;
  return tsplCommands;
}

export { printQRTOTSPL, generateTSPLCommands };
export default printQRTOTSPL;
