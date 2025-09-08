import jwt from "jsonwebtoken";

// export const noAuthOriginalUrl = [
//   "/",
//   "/api/auth/login",
//   "/api/auth/login/ldap",
//   "/api/auth/register",
//   "/api/ping",
// ];

const authenticate = (req, res, next) => {
  const token =
    req?.cookies?.token ||
    req.headers.authorization?.split(" ")[1] ||
    req.headers.Authorization?.split(" ")[1] ||
    null;

  // Hanya log untuk debugging jika diperlukan
  if (
    process.env.NODE_ENV === "development" &&
    req.originalUrl.includes("/getUserInfo")
  ) {
    console.log("🔍 Auth Debug:", {
      url: req.originalUrl,
      hasCookie: !!req?.cookies?.token,
      hasAuthHeader: !!req.headers.Authorization,
      tokenLength: token ? token.length : 0,
    });
  }

  if (!token) {
    console.log("authentication failed : ", req.originalUrl);
    return res.status(401).json({ message: "No Authentication" });
  }

  try {
    let decoded;
    // Verify web token
    decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    // Hanya log success untuk debugging
    if (process.env.NODE_ENV === "development") {
      console.log("authentication success : ", req.originalUrl);
    }
    next();
  } catch (error) {
    console.log("authentication failed : ", req.originalUrl);
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

export default authenticate;
