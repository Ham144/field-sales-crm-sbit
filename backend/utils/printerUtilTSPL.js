import net from "net";

function printQRTOTSPL({ printerIp, data, port }) {
  return new Promise((resolve, reject) => {
    const client = new net.Socket();
    console.log(client);
    client.connect(port, printerIp, () => {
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

// printQRTOTSPL({
//   printerIp: "192.168.21.160",
//   port: 9100,
//   data: generateTSPLCommands({
//     qrData: "https://example.com/qr",
//     customerName: "Ham",
//     customerNo: "104280",
//   }),
// });

export { printQRTOTSPL, generateTSPLCommands };
export default printQRTOTSPL;
