import pkg from "whatsapp-web.js";
import qrcode from "qrcode-terminal";

const { Client, LocalAuth } = pkg;
let client = null; // Singleton instance of the WhatsApp client

/**
 * Initializes the WhatsApp client.
 * This will only be called once, and then reused.
 */
async function initializeClient() {
  if (client) return client; // Reuse the client if already initialized

  // Initialize the client
  client = new Client({
    authStrategy: new LocalAuth({
      dataPath: "backend/whatsappsession",
    }),
  });

  return new Promise((resolve, reject) => {
    // Generate and display the QR code
    client.on("qr", (qr) => {
      qrcode.generate(qr, { small: true });
    });

    // When the client is ready, resolve the promise
    client.on("ready", () => {
      console.log("WhatsApp Web is ready!");
      console.log("Session data managed automatically by LocalAuth.");
      resolve(client); // Resolve when the client is ready
    });

    // Handle any authentication failure
    client.on("auth_failure", () => {
      console.log("Failed to load session. Please scan the QR code again.");
      reject(new Error("Authentication failed"));
    });

    // Handle any errors
    client.on("error", (error) => {
      console.error("Error in client:", error);
      reject(error); // Reject if there's an error
    });

    client.on("disconnected", async () => {
      console.log("Client disconnected. Attempting to reconnect...");
      // Do not call initializeClient() recursively, as it can lead to issues.
      try {
        await client.initialize();
      } catch (error) {
        console.error("Failed to reconnect:", error);
      }
    });

    // Initialize the client
    client.initialize();
  });
}

async function sendWa(phoneNumber, message) {
  try {
    // Ensure client is initialized and ready
    const client = await initializeClient(); // Wait for client initialization

    const chatId = `${phoneNumber.replace(/\D/g, "")}@c.us`; // Remove non-numeric characters
    const chat = await client.getChatById(chatId);

    await chat.sendMessage(message);
    console.log("Message sent successfully!");
    return true; // Success
  } catch (error) {
    throw new Error(
      "WhatsApp message operation timed out. Please check WhatsApp connection."
    );
  }
}

async function changeInitilizeClient(io) {
  // Path to the session data
  const sessionDataPath = "backend/whatsappsession";

  // Delete the old session to ensure we start fresh (for testing session changes)
  if (fs.existsSync(sessionDataPath)) {
    fs.rmdirSync(sessionDataPath, { recursive: true });
    console.log("Old session data cleared.");
  }

  // Initialize the client with the new session
  const client = new Client({
    authStrategy: new LocalAuth({
      dataPath: sessionDataPath,
    }),
  });

  return new Promise((resolve, reject) => {
    // Generate and display the QR code
    client.on("qr", (qr) => {
      // Generate the QR code as a data URL
      qrcode.toDataURL(qr, (err, url) => {
        if (err) {
          console.error("QR Code generation error:", err);
          reject(err);
        } else {
          // Send the QR code URL to the frontend (assuming you're using socket.io)
          io.emit("qr", url);
        }
      });
    });

    // When the client is ready, resolve the promise
    client.on("ready", () => {
      console.log("WhatsApp Web is ready!");
      console.log("Session data managed automatically by LocalAuth.");
      resolve(client); // Resolve when the client is ready
    });

    // Handle any authentication failure
    client.on("auth_failure", () => {
      console.log("Failed to load session. Please scan the QR code again.");
      reject(new Error("Authentication failed"));
    });

    // Handle any errors
    client.on("error", (error) => {
      console.error("Error in client:", error);
      reject(error); // Reject if there's an error
    });

    // Handle disconnection and attempt to reconnect
    client.on("disconnected", async () => {
      console.log("Client disconnected. Attempting to reconnect...");
      try {
        await client.initialize();
      } catch (error) {
        console.error("Failed to reconnect:", error);
      }
    });

    // Initialize the client
    client.initialize();
  });
}

// Example to send OTP to a specific phone number
// sendWa("+6283854026650", `ini testing ${new Date().toLocaleTimeString()}`);

export { sendWa, initializeClient };
