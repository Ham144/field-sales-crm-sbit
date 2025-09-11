import { Router } from "express";
import generateTokenJWT from "../utils/generateTokenJWT.js";
import UserRefrensi from "../models/User.model.js";
import bcrypt from "bcryptjs";
import LdapClient from "ldapjs-client";
import authenticate from "../middlewares/authenticate.js";
import Org from "../models/Organization.model.js";
import authorize from "../middlewares/authorize.js";
import axios from "axios";
import Department from "../models/Department.model.js";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import sendWa from "../utils/whatsappUtil.js";

const router = Router();

// Middleware untuk menangani async routes dan error
// Ini akan menangkap Promise rejection dan meneruskannya ke middleware error Express berikutnya
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next); // Meneruskan error ke next()
};

// register ldap depracated ✅
// router.post(
//   "/multi-tenant/register",
//   asyncHandler(async (req, res) => {
//     const { username, password, email, newOrg, selectedOrg } = req.body;

//     try {
//       if (!username || !password) {
//         return res.status(400).json({
//           success: false,
//           message: "Username dan password diperlukan.",
//         });
//       }

//       let client;
//       let ldapHost, ldapPort;
//       let organizationId;
//       let role = process.env.DEFAULT_ROLE; // default role

//       // ───── JOIN EXISTING ORG ─────
//       if (selectedOrg?._id) {
//         const OrgDB = await Org.findById(selectedOrg);
//         if (!OrgDB) {
//           return res.status(400).json({
//             success: false,
//             message: "Organisasi yang dipilih tidak ditemukan.",
//           });
//         }

//         ldapHost = OrgDB.AD_HOST;
//         ldapPort = OrgDB.AD_PORT;
//         organizationId = OrgDB._id;

//         client = new LdapClient({
//           url: `ldap://${ldapHost}:${ldapPort}`,
//         });
//       }

//       // ───── CREATE NEW ORG ─────
//       else if (newOrg) {
//         const { AD_HOST, AD_PORT, organizationName } = newOrg;

//         if (!AD_HOST || !AD_PORT || !organizationName) {
//           return res.status(400).json({
//             success: false,
//             message: "Field konfigurasi organisasi tidak lengkap.",
//           });
//         }

//         ldapHost = AD_HOST;
//         ldapPort = AD_PORT;

//         client = new LdapClient({
//           url: `ldap://${ldapHost}:${ldapPort}`,
//         });

//         // tes koneksi LDAP
//         try {
//           await client.bind(username, password);
//         } catch (error) {
//           return res.status(403).json({
//             success: false,
//             message: "Gagal login ke LDAP, periksa koneksi dan kredensial.",
//           });
//         }

//         // buat org baru
//         const existingOrg = await Org.findOne({
//           organizationName,
//         });
//         if (existingOrg) {
//           return res.status(400).json({
//             success: false,
//             message: "Organisasi dengan nama ini sudah ada.",
//           });
//         }
//         const org = await Org.create({
//           organizationName,
//           AD_HOST,
//           AD_PORT,
//           owners: [], // ditambahkan nanti setelah user dibuat
//           members: [],
//         });

//         organizationId = org._id;
//         role = "owner";
//       }

//       // ───── HANDLE ERROR: TIDAK PILIH APA-APA ─────
//       else {
//         return res.status(400).json({
//           success: false,
//           message: "Anda harus memilih atau membuat organisasi.",
//         });
//       }

//       // ───── VALIDASI USER KE LDAP ─────
//       try {
//         const userLDAP = await client.bind(username, password);

//         if (!userLDAP || userLDAP.success === false) {
//           return res.status(403).json({
//             message: "User tidak ditemukan di LDAP.",
//           });
//         }
//       } catch (error) {
//         console.log(error);
//         return res.status(403).json({
//           message: "Gagal login ke LDAP.",
//         });
//       }
//       // ───── SIMPAN DI DATABASE ─────
//       let userDB = await UserRefrensi.findOne({
//         username,
//         org: organizationId,
//       });

//       if (!email) {
//         return res
//           .status(400)
//           .json({ message: "Gagal, email diperlukan untuk notifikasi" });
//       }
//       if (userDB) {
//         return res
//           .status(400)
//           .json({ message: "Anda sudah terdaftar, coba login saja" });
//       } else {
//         userDB = await UserRefrensi.create({
//           username,
//           email,
//           org: organizationId,
//           role,
//         });

//         // Tambahkan ke org.members dan org.owners jika owner
//         await Org.findByIdAndUpdate(organizationId, {
//           $addToSet: {
//             members: userDB._id,
//             ...(role === "owner" ? { owners: userDB._id } : {}),
//           },
//         });
//       }

//       // ───── BUAT TOKEN LOGIN ─────
//       const payload = {
//         _id: userDB._id,
//         username: userDB.username,
//         org: userDB.organizationId,
//         role: userDB.role,
//       };

//       const token = await generateTokenJWT(payload);

//       res.cookie("token", token, {
//         httpOnly: true,
//         secure: process.env.NODE_ENV === "production",
//         sameSite: "Lax",
//         maxAge: 7 * 24 * 60 * 60 * 1000,
//       });

//       return res.json({
//         success: true,
//         message:
//           userDB.status === "pending"
//             ? "Pendaftaran berhasil, menunggu persetujuan organisasi."
//             : "Login berhasil. Selamat datang!",
//         data: {
//           username: userDB.username,
//           role: userDB.role,
//           organizationId: userDB._id,
//         },
//       });
//     } catch (error) {
//       if (error.code === "11000") {
//         return res.status(400).json({
//           message: "Terdapat duplikat",
//         });
//       }
//       return res.status(500).json({
//         success: false,
//         message: error.message,
//       });
//     }
//   })
// );

//login LDAP ✅
router.post(
  "/login/ldap",
  asyncHandler(async (req, res) => {
    const {
      username: usernameRaw,
      password,
      selectedOrg,
      captchaToken,
    } = req.body;
    if (!usernameRaw || !password || !selectedOrg) {
      return res.status(400).json({
        success: false,
        message: "perlu melengkapi semua credentials",
      });
    }

    const username = usernameRaw.toLowerCase();

    if (process.env.NODE_ENV == "production") {
      try {
        const result = await axios.post(
          "https://challenges.cloudflare.com/turnstile/v0/siteverify",
          new URLSearchParams({
            secret: process.env.TURNSTILE_SECRET_KEY,
            response: captchaToken,
            remoteip: req.ip,
          }),
          {
            headers: {
              "Content-Type": "application/x-www-form-urlencoded",
            },
          }
        );

        if (!result.data.success) {
          return res
            .status(403)
            .json({ success: false, message: "Verifikasi CAPTCHA gagal." });
        }
        console.log("berhasil verifikasi turnstile");
      } catch (error) {
        console.error("Turnstile error:", error.message);
        return res
          .status(500)
          .json({ success: false, message: "Gagal memverifikasi CAPTCHA." });
      }
    }

    if (username == "SUPERTENANT") {
      return res.status(400).json({
        success: false,
        message: "tidak boleh nama demikian karena termasuk role spesial",
      });
    }

    const OrgDB = await Org.findById(selectedOrg);
    if (!OrgDB) {
      return res.status(400).json({
        success: false,
        message: "Organisasi yang dipilih tidak ditemukan.",
      });
    }
    if (OrgDB?.isDisabled) {
      return res.status(400).json({
        message:
          "anda tidak bisa login, Organization terkait saat ini dibekukan",
      });
    }

    //LDAP/ AD
    const client = new LdapClient({
      url: `ldap://${OrgDB.AD_HOST}:${OrgDB.AD_PORT}`,
    });

    const bindDn = `${OrgDB.AD_DOMAIN}\\${username}`;
    // const baseDN = "dc=catur,dc=co,dc=id";
    const baseDN = OrgDB.AD_BASE_DN;

    try {
      let userLDAP;
      try {
        // Langkah 1: Bind dulu
        await client.bind(bindDn, password);

        // Langkah 2: Search
        const result = await client.search(baseDN, {
          scope: "sub",
          filter: `(sAMAccountName=${username})`, // ganti dengan user yang kamu tahu
          attributes: [
            "physicalDeliveryOfficeName",
            "displayName",
            "mail",
            "telephoneNumber",
          ],
        });
        userLDAP = result[0];
      } catch (error) {
        return res.status(400).json({
          message:
            "Gagal menghubungkan kredensial user ke LDAP, mungkin kesalahan pemmilihan organisasi atau username:password.",
          error,
        });
      }

      //cari apakah user dan departement demikian sudah ada
      let userDB = await UserRefrensi.findOne({
        username,
        org: {
          $in: [selectedOrg],
        },
        authMethod: "ldap",
      });
      let departementDB = await Department.findOne({
        org: selectedOrg,
        name: userLDAP["physicalDeliveryOfficeName"],
      });

      const isFirstMember = OrgDB?.owners?.length < 2;

      if (!userDB) {
        userDB = new UserRefrensi({
          username,
          org: [selectedOrg],
          role: isFirstMember ? "owner" : "member",
          authMethod: "ldap",
          displayName: userLDAP["displayName"],
          email: userLDAP["mail"],
        });
        await userDB.save();
        const updateData = {
          $addToSet: {
            members: userDB._id,
          },
        };

        if (isFirstMember) {
          updateData.$addToSet.owners = userDB._id;
        }

        await Org.findByIdAndUpdate(selectedOrg, updateData);
      }
      if (!departementDB) {
        departementDB = new Department({
          name: userLDAP["physicalDeliveryOfficeName"],
          org: selectedOrg,
          members: [userDB._id],
        });
      }

      //jika user ada cek apakah email dan physicalDeliveryOfficeName diubah di AD maka update
      if (userDB.email !== userLDAP["mail"]) {
        await UserRefrensi.findOneAndUpdate(
          { username },
          { $set: { email: userLDAP["mail"] } }
        );
      }
      if (userDB.displayName !== userLDAP["displayName"]) {
        await UserRefrensi.findOneAndUpdate(
          { username },
          { $set: { displayName: userLDAP["displayName"] } }
        );
      }

      //cek apakah departement dari ldap cocok dengan departemnt si user
      const myPreviousDepartment = await Department.findOne({
        org: OrgDB._id,
        members: { $in: [userDB._id] },
      });
      if (
        myPreviousDepartment &&
        myPreviousDepartment.name !== departementDB.name
      ) {
        const toDeleteMemberIdx = myPreviousDepartment.members.findIndex(
          (dep) => String(dep) === String(userDB._id)
        );

        if (toDeleteMemberIdx !== -1) {
          myPreviousDepartment.members.splice(toDeleteMemberIdx, 1);
        }
      } else {
        //jika departement sebelumnya ga ada tapi departement yang dimaksud sudah terdaftar maka add
        if (!myPreviousDepartment && departementDB) {
          const duplicateId = departementDB.members.some(
            (f) => f._id === userDB._id
          );
          if (!duplicateId) {
            departementDB.members.push(userDB._id);
          }
        }
      }

      const payload = {
        _id: userDB._id,
        username: username,
        org: OrgDB._id,
        role: userDB.role,
        department: departementDB?._id,
        description: userDB.description,
      };

      const token = await generateTokenJWT(payload);

      res.cookie("token", token, {
        httpOnly: true, // ✅ Aman
        secure: false, // ✅ karena http
        sameSite: "Lax", // ✅ Untuk same-site
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      await userDB.save();
      await departementDB.save();

      return res.json({
        success: true,
        message: "Selamat datang kembali.",
        data: payload,
        token: token, // ✅ Kirim token juga di response untuk localStorage fallback
      });
    } catch (error) {
      console.log(error);
      if (error.code === 11000) {
        return res.status(400).json({
          success: false,
          message: "User dengan phone tersebut sudah ada.",
        });
      }
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  })
);

// login app ✅
router.post(
  "/login/app",
  asyncHandler(async (req, res) => {
    const { username, password, selectedOrg, captchaToken } = req.body;

    if (!username || !selectedOrg) {
      return res.status(400).json({
        success: false,
        message: "Masukkan username atau phone terkait akun anda",
      });
    }

    if (!password || !selectedOrg) {
      return res.status(400).json({
        success: false,
        message:
          "Perlu melengkapi semua credentials termasuk password dan organization",
      });
    }

    if (process.env.NODE_ENV == "production") {
      try {
        const result = await axios.post(
          "https://challenges.cloudflare.com/turnstile/v0/siteverify",
          new URLSearchParams({
            secret: process.env.TURNSTILE_SECRET_KEY,
            response: captchaToken,
          }),
          {
            headers: {
              "Content-Type": "application/x-www-form-urlencoded",
            },
          }
        );

        if (!result.data.success) {
          return res
            .status(403)
            .json({ success: false, message: "Verifikasi CAPTCHA gagal." });
        }
      } catch (error) {
        console.error("Turnstile error:", error.message);
        return res
          .status(500)
          .json({ success: false, message: "Gagal memverifikasi CAPTCHA." });
      }
    }

    const OrgDB = await Org.findById(selectedOrg);
    if (!OrgDB) {
      return res.status(400).json({
        success: false,
        message: "Organisasi yang dipilih tidak ditemukan.",
      });
    }

    if (OrgDB?.isDisabled) {
      return res.status(400).json({
        message:
          "anda tidak bisa login, Organization terkait saat ini dibekukan",
      });
    }

    // Ambil user dengan password (jangan .select dulu!)

    let userDB;
    if (username == "SUPERTENANT") {
      userDB = await UserRefrensi.findOne({
        $or: [{ username }, { phone: username }],
      });
    } else {
      userDB = await UserRefrensi.findOne({
        $or: [{ username }, { phone: username }],
        org: selectedOrg._id,
      });
    }

    if (!userDB) {
      return res.status(400).json({
        success: false,
        message:
          "Anda tidak ditemukan di organisasi ini. Mohon register dulu dan pilih organisasi anda.",
      });
    }

    const isPasswordMatch = await bcrypt.compare(password, userDB.password);
    if (!isPasswordMatch) {
      return res.status(400).json({
        success: false,
        message: "Password salah.",
      });
    }

    if (username == "SUPERTENANT" && OrgDB._id != selectedOrg) {
      await UserRefrensi.findOneAndUpdate(
        { username },
        { $set: { org: OrgDB._id } }
      );
      console.log("org terhubung ke supertenant telah berganti");
    }

    //buat otp dan hashed, buat otpExpired
    const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpired = new Date(Date.now() + 120000).toISOString(); // 2 menit

    if (!userDB?.phone) {
      return res.status(400).json({
        message: "No. Phone diperlukan untuk menerima OTP",
      });
    }

    //kirim ke email yg raw
    const isSuccess = await sendWa({
      phone: userDB.phone,
      message: `ada permintaan login di aplikasi SNB anda.\n\nOTP anda adalah:\n\`\`\`${generatedOtp}\`\`\`\n\nOTP berlaku 2 menit`,
    });

    if (!isSuccess) {
      return res.status(400).json({
        errors: "Session Pengirim OTP tidak terkonfigurasi baik",
      });
    } else {
      userDB.otp = generatedOtp;
      userDB.otpExpired = otpExpired;
      await userDB.save();
    }

    return res.json({
      success: true,
      message: "Perlu verifikasi otp, buka aplikasi Whatsapp anda.",
      data: {
        selectedOrg: selectedOrg._id,
      },
    });
  })
);

router.post("/verify/whatsapp", async (req, res) => {
  const { otp, selectedOrg } = req.body;
  const userDB = await UserRefrensi.findOne({ otp });

  if (!userDB) {
    return res.status(400).json({
      success: false,
      message: "OTP salah.",
    });
  }

  try {
    //compare juga waktu nya
    if (Date.now() > userDB.otpExpired) {
      return res
        .status(401)
        .json({ success: false, errors: "Otp Telah Kadaluwarsa" });
    }

    const OrgDB = await Org.findById(selectedOrg);

    const payload = {
      _id: userDB._id,
      username: userDB.username,
      org: OrgDB._id,
      role: userDB.role,
      description: userDB.description,
    };

    const token = await generateTokenJWT(payload);

    res.cookie("token", token, {
      httpOnly: true, // ✅ Aman
      secure: false, // ✅ karena http
      sameSite: "Lax", // ✅ Untuk same-site
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    userDB.otp = "";
    userDB.otpTried = 0; //reset lagi jika berhasil masuk
    await userDB.save();

    return res.json({
      success: true,
      message: "Selamat datang kembali.",
      data: payload,
      token: token, // ✅ Kirim token juga di response untuk localStorage fallback
    });
  } catch (error) {
    console.log(error.message);
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.post("/resendOtpWhatsapp", async (req, res) => {
  const { otp, selectedOrg } = req.body;

  if (!otp || !selectedOrg) {
    return res.status(400).json({
      message: "OTP dan organization diperlukan",
    });
  }
  try {
    const userDB = await UserRefrensi.findOne({ otp });

    if (!userDB) {
      return res.status(404).json({
        message: "OTP Salah",
      });
    }
    //cek trial mask 5 kali
    if (userDB.otpTried + 1 > 4) {
      return res.status(400).json({
        message:
          "Anda telah mencoba terlalu banyak, Kami memutuskan bahwa ini bukan akun anda",
      });
    }

    const isSuccess = await sendWa({
      phone: userDB.phone,
      message:
        `ada permintaan login di aplikasi SNB anda.\n\nOTP anda adalah:\n\`\`\`${otp}\`\`\`\n\nOTP berlaku 2 menit` +
        `tersisa ${userDB.otpTried + 1}/5 percobaan`,
    });
    if (!isSuccess) {
      return res.status(400).json({
        message: "Session Pengirim OTP tidak terkonfigurasi baik",
      });
    } else {
      return res.status(200).message({
        message:
          "Berhasil mengirim kembali OTP, harap buka WA dan input disini",
      });
    }
  } catch (error) {
    console.log(error.message);
    return res.status(500).json({
      message: error.message,
    });
  }
});

//update user ✅
router.put(
  "/updateUser",
  authenticate,
  asyncHandler(async (req, res) => {
    const { _id, role, password, email } = req.body;

    if (!_id || !role) {
      return res.status(400).json({
        success: false,
        message: "ID dan role diperlukan.",
      });
    }

    const user = await UserRefrensi.findOne({ _id, org: req.user.org });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User tidak ditemukan.",
      });
    }

    if (user.role == "supertenant") {
      return res.status(400).json({
        success: false,
        message: "User supertenant tidak boleh diedit seperti user lain.",
      });
    }

    const orgDB = await Org.findById(req.user.org);
    if (!orgDB) {
      return res.status(404).json({
        success: false,
        message: "Organisasi tidak ditemukan.",
      });
    }

    // Pastikan selalu ada di members[]
    if (!orgDB.members.includes(user._id)) {
      orgDB.members.push(user._id);
    }

    if (email) {
      const duplicateEmail = await UserRefrensi.findOne({
        $and: [
          {
            email,
            org: req.user.org,
          },
          {
            _id: {
              $ne: user._id,
            },
          },
        ],
      });
      if (duplicateEmail) {
        return res.status(400).json({
          message: "duplicate email dalam 1 organisasi, coba email lain",
        });
      }
      user.email = email;
    }

    // Update role dan update array
    if (role === "owner") {
      // Tambahkan ke owners jika belum ada
      if (!orgDB.owners.includes(user._id)) {
        orgDB.owners.push(user._id);
      }
    } else if (role === "member" || role === "viewer") {
      // Hapus dari owners jika ada
      orgDB.owners = orgDB.owners.filter(
        (ownerId) => ownerId.toString() !== user._id.toString()
      );
    }

    if (password && user.authMethod === "app") {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      user.password = hashedPassword;
    }
    user.role = role;

    await orgDB.save();
    await user.save();

    return res.json({
      success: true,
      message: "User berhasil diperbarui.",
    });
  })
);

//ini untuk memperbarui userInfo karena di authenticate payload cuma di decode
//get user info ✅
router.get(
  "/getUserInfo",
  authenticate,
  asyncHandler(async (req, res) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Akses tidak sah. Token tidak ditemukan atau tidak valid.",
      });
    }

    let userDB = await UserRefrensi.findOne({
      _id: req.user._id,
      org: req.user.org,
    })
      .select("-password -refreshToken")
      .lean();

    if (!userDB) {
      return res.status(404).json({
        success: false,
        message: "User tidak ditemukan.",
      });
    }

    userDB = {
      ...userDB,
    };

    return res.json({
      success: true,
      userInfo: userDB,
    });
  })
);

//get user info complete ✅
router.get(
  "/getUserInfoComplete",
  authenticate, // Asumsi middleware authorize akan mengisi req.userId
  asyncHandler(async (req, res) => {
    if (!req.userId) {
      // Sama seperti getUserInfo
      return res.status(401).json({
        success: false,
        message: "Akses tidak sah. Token tidak ditemukan atau tidak valid.",
      });
    }
    const userDB = await UserRefrensi.findOne({
      _id: req.userId,
      org: req.user.org,
    }).select("-password -refreshToken");
    if (!userDB) {
      return res.status(404).json({
        success: false,
        message: "User tidak ditemukan.",
      });
    }
    return res.json({
      success: true,
      message: "Informasi user lengkap berhasil diambil.",
      data: userDB,
    });
  })
);

router.get(
  "/getAllAccount",
  authenticate,
  asyncHandler(async (req, res) => {
    console.log(req.user.org);
    const userDBs = await UserRefrensi.find({
      org: req.user.org,
    }).select("-password");

    return res.json({
      success: true,
      message: "Semua akun berhasil diambil.",
      data: userDBs,
    });
  })
);

//ini untuk membuat user yang tidak terikat dengan LDAP
router.post("/createAppUser", authenticate, async (req, res) => {
  const { username, email, password, role, department, phone } = req.body;

  // Validasi input awal
  if (!username || !email || !password) {
    return res.status(400).json({
      success: false,
      message: "Username, email, dan password harus diisi.",
    });
  }

  try {
    // Cek duplikasi username di organisasi yang sama
    const usernameExists = await UserRefrensi.findOne({
      username,
      org: req.user.org,
    });
    if (usernameExists) {
      return res.status(400).json({
        success: false,
        message: "Username sudah digunakan.",
      });
    }

    // Cek duplikasi email di organisasi yang sama
    const emailExists = await UserRefrensi.findOne({
      email,
      org: req.user.org,
    });
    if (emailExists) {
      return res.status(400).json({
        success: false,
        message: "Email sudah digunakan.",
      });
    }

    const departmentExist = await Department.findOne({
      _id: department,
      org: req.user.org,
    });

    if (!departmentExist) {
      return res.status(400).json({
        success: false,
        message: "Department tidak ditemukan, pilih lain.",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    let phoneFormated;
    if (phone?.trim() != "") {
      if (phone.startsWith("+62") || phone.startsWith("62")) {
        if (phone.startsWith("+")) {
          phoneFormated = phone.slice(1);
        } else {
          phoneFormated = phone;
        }
      } else if (phone.startsWith("0")) {
        phoneFormated = `62${phone.slice(1)}`;
      }
    } else {
      return res.status(400).json({
        message: "Phone field diperlukan untuk mengirim login",
      });
    }

    // Buat user baru
    await UserRefrensi.create({
      username,
      email: email,
      password: hashedPassword,
      role: role || "member",
      authMethod: "app",
      org: req.user.org,
      department,
      phone: phoneFormated,
    });

    return res.status(201).json({
      success: true,
      message: "User berhasil dibuat.",
    });
  } catch (error) {
    console.error("❌ Create App User Error:", error);
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server.",
    });
  }
});

//take over old user dengan menggantinya dengan data dari newuser dan mengahapus new user
router.put("/takeOverUser", authenticate, authorize, async (req, res) => {
  const { oldUser, newUser } = req.body; // oldUser dan newUser seharusnya adalah _id string

  if (oldUser == newUser) {
    return res.status(400).json({
      message: "User target dan user takeover tidak boleh sama.",
    });
  }

  try {
    // 1. Validasi Input
    if (!oldUser || !newUser) {
      return res.status(400).json({
        message: "Bad Request: 'oldUser' dan 'newUser' ID harus disediakan.",
      });
    }

    // 2. Temukan Dokumen User
    // Pastikan _id adalah ObjectId yang valid, jika tidak, findOne akan gagal atau mengembalikan null
    const [newUserDoc, oldUserDoc] = await Promise.all([
      UserRefrensi.findOne({ _id: newUser, org: req.user.org }),
      UserRefrensi.findOne({ _id: oldUser, org: req.user.org }),
    ]);

    if (!newUserDoc || !oldUserDoc) {
      return res.status(404).json({
        message: "User baru atau user lama tidak ditemukan di database.",
      });
    }

    // Hindari menyalin _id atau __v, dan pastikan field yang disalin adalah yang benar-benar diinginkan
    // Gunakan set() untuk mengupdate field secara selektif
    oldUserDoc.username = newUserDoc?.username;
    oldUserDoc.email = newUserDoc?.email;
    oldUserDoc.password = newUserDoc?.password; // Hati-hati dengan ini, pastikan Anda menyalin hash password, bukan plain text
    oldUserDoc.role = newUserDoc?.role;
    oldUserDoc.authMethod = newUserDoc?.authMethod;

    // Opsional: Reset status user lama menjadi aktif kembali
    oldUserDoc.isActive = true; // Atau set status ke 'active'
    oldUserDoc.resignedAt = null; // Jika ada field ini, reset juga

    // Anda mungkin juga ingin menyalin field lain seperti:
    // oldUserDoc.ldapUsername = newUserDoc.ldapUsername;
    // oldUserDoc.profilePicture = newUserDoc.profilePicture;
    // ...dll.

    // 5. Simpan Perubahan ke User Lama
    await oldUserDoc.save();

    // 6. Hapus User Baru
    await UserRefrensi.deleteOne({
      // Gunakan deleteOne, bukan findOneAndDelete jika Anda sudah punya _id
      _id: newUserDoc._id, // Gunakan _id dari dokumen yang sudah ditemukan
      org: req.user.org,
    });

    // 7. Berikan Respon Sukses
    return res.status(200).json({
      message: `Berhasil take over user. Akun ${oldUserDoc.username} (sebelumnya ${newUserDoc.username}) kini telah diwarisi.`,
    });
  } catch (error) {
    console.error("Error during user takeover:", error); // Gunakan console.error untuk log error
    // Tangani error Mongoose spesifik, misalnya CastError untuk _id yang tidak valid
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Bad Request: Format ID user tidak valid.",
      });
    }
    return res.status(500).json({
      message: "Terjadi kesalahan internal server saat mengambil alih user.",
      error: error.message, // Sertakan pesan error untuk debugging di lingkungan dev
    });
  }
});

router.post("/switchOrg", authenticate, async (req, res) => {
  const { targetOrg } = req.body;

  if (!targetOrg) {
    return res.status(400).json({
      success: false,
      message: "Organisasi tujuan tidak ada.",
    });
  }

  if (targetOrg == req.user.org) {
    return res.status(400).json({
      success: false,
      message: "Organisasi tujuan sama dengan organisasi saat ini.",
    });
  }

  const oldPayload = req.user;

  const existingUserOtherOrg = await UserRefrensi.findOne({
    username: oldPayload.username,
    org: targetOrg,
  }).select("-password");

  if (!existingUserOtherOrg) {
    return res.status(400).json({
      success: false,
      message:
        "Tampaknya anda tidak ada di organisasi tujuan, coba login ulang.",
    });
  }

  const OrgDB = await Org.findById(targetOrg);

  const departementDB = await Department.findOne({
    org: targetOrg,
    members: { $in: [existingUserOtherOrg._id] },
  });

  const payload = {
    _id: existingUserOtherOrg._id,
    username: existingUserOtherOrg.username,
    org: OrgDB._id,
    role: existingUserOtherOrg.role,
    department: departementDB?._id,
    description: existingUserOtherOrg?.description,
  };

  const token = await generateTokenJWT(payload);

  res.clearCookie("token", {
    httpOnly: true,
    secure: false,
    sameSite: "Lax",
  });

  res.cookie("token", token, {
    httpOnly: true,
    secure: false,
    sameSite: "Lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return res.json({
    success: true,
    body: oldPayload,
    message: "Berhasil switch organisasi",
  });
});

router.delete("/deleteAppUser/:id", authenticate, async (req, res) => {
  const id = req?.params?.id;

  if (!id) {
    return res.status(400).json({
      success: false,
      message: "Id is required",
    });
  }

  try {
    await UserRefrensi.findOneAndDelete({ _id: id, org: req.user.org });

    return res.json({
      message: "User berhasil dihapus.",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Something went wrong",
    });
  }
});
router.put("/resetPassword", authenticate, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;

    //validasi awal user apakah old password benar
    const userDB = await UserRefrensi.findOne({
      _id: req.user._id,
      org: req.user.org,
    })
      .select("password")
      .lean();

    const isPasswordValid = await bcrypt.compare(oldPassword, userDB.password);
    if (!isPasswordValid) {
      return res.status(400).json({ message: "Password lama salah." });
    }

    // Validasi
    if (!newPassword) {
      return res.status(400).json({ message: "Password baru diperlukan." });
    }

    const hasUpperCase = /[A-Z]/.test(newPassword);
    const hasNumber = /\d/.test(newPassword);
    const isLongEnough = newPassword.length >= 6;

    if (!isLongEnough) {
      return res
        .status(400)
        .json({ message: "Password harus lebih dari 6 karakter." });
    }
    if (!hasUpperCase) {
      return res
        .status(400)
        .json({ message: "Password harus memiliki huruf besar." });
    }
    if (!hasNumber) {
      return res
        .status(400)
        .json({ message: "Password harus memiliki angka." });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password berdasarkan ID user dari token
    const userId = req.user._id;
    await UserRefrensi.findByIdAndUpdate(userId, { password: hashedPassword });

    res.json({ message: "Password berhasil direset." });
  } catch (error) {
    console.error("Gagal reset password:", error);
    res.status(500).json({ error: "Terjadi kesalahan server." });
  }
});

// web
router.delete(
  "/logout",
  asyncHandler(async (req, res) => {
    res.clearCookie("token", {
      httpOnly: true,
      secure: false,
      sameSite: "Lax",
    }); // Pastikan opsi cookie sama saat menghapus
    return res.json({
      success: true,
      message: "Berhasil logout.",
    });
  })
);

export default router;
