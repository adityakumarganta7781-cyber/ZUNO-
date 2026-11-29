const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const rateLimit = require("express-rate-limit");
const QRCode = require("qrcode");
const {
  generateSecret,
  generateURI,
  verify
} = require("otplib");

const { prisma } = require("../config/prisma");
const protect = require("../middleware/auth");

const {
  encryptSecret,
  decryptSecret,
  hashRecoveryCode,
  generateRecoveryCodes
} = require("../utils/securityUtils");

const router = express.Router();

const isProduction = process.env.NODE_ENV === "production";

const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? "none" : "lax",
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000
};

const clearCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? "none" : "lax",
  path: "/"
};

const sensitiveLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts. Please try again later."
  }
});

const createId = () => crypto.randomBytes(12).toString("hex");

const generateToken = (userId, sessionId, purpose) =>
  jwt.sign(
    { userId, sessionId, ...(purpose ? { purpose } : {}) },
    process.env.JWT_SECRET,
    { expiresIn: purpose ? "5m" : "7d" }
  );

const formatUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  university: user.university,
  course: user.course,
  year: user.year,
  bio: user.bio,
  skills: user.skills || [],
  interests: user.interests || [],
  profileImage: user.profileImage,
  role: user.role,
  twoFactorEnabled: user.twoFactorEnabled
});

const createSession = (req) => ({
  id: createId(),
  sessionId: crypto.randomUUID(),
  device: String(req.headers["user-agent"] || "Unknown device").slice(0, 200),
  ipAddress: String(req.ip || "").slice(0, 100),
  createdAt: new Date(),
  lastActiveAt: new Date()
});

const setSessionCookie = (res, user, session) => {
  const token = generateToken(user.id, session.sessionId);
  res.cookie("zuno_token", token, cookieOptions);
};

const verifyTotp = async (secret, token) => {
  if (!/^\d{6}$/.test(String(token || ""))) {
    return false;
  }

  const result = await verify({
    secret,
    token: String(token),
    epochTolerance: 30
  });

  return result.valid === true;
};

const verifyPassword = async (user, password) => {
  if (!user || !password || typeof password !== "string") {
    return false;
  }

  return bcrypt.compare(password, user.password);
};

const generateEmailOtp = () =>
  crypto.randomInt(100000, 1000000).toString();

const hashEmailOtp = (email, otp) =>
  crypto
    .createHmac("sha256", process.env.OTP_SECRET)
    .update(`${email}:${otp}`)
    .digest("hex");

const compareEmailOtp = (email, otp, storedHash) => {
  if (!storedHash || !process.env.OTP_SECRET) return false;

  const suppliedHash = Buffer.from(hashEmailOtp(email, otp), "hex");
  const savedHash = Buffer.from(storedHash, "hex");

  return (
    suppliedHash.length === savedHash.length &&
    crypto.timingSafeEqual(suppliedHash, savedHash)
  );
};

const otpFields = {
  verification: {
    hash: "emailVerificationHash",
    expires: "emailVerificationExpires",
    attempts: "emailVerificationAttempts",
    sentAt: "emailVerificationSentAt"
  },
  reset: {
    hash: "passwordResetHash",
    expires: "passwordResetExpires",
    attempts: "passwordResetAttempts",
    sentAt: "passwordResetSentAt"
  },
  change: {
    hash: "passwordChangeHash",
    expires: "passwordChangeExpires",
    attempts: "passwordChangeAttempts",
    sentAt: "passwordChangeSentAt"
  }
};

const createOtpRecord = (email, otp) => ({
  hash: hashEmailOtp(email, otp),
  expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  attempts: 0,
  lastSentAt: new Date()
});

const getOtpRecord = (record, purpose) => {
  if (!record) return null;

  const fields = otpFields[purpose];

  return {
    hash: record[fields.hash],
    expiresAt: record[fields.expires],
    attempts: record[fields.attempts],
    lastSentAt: record[fields.sentAt]
  };
};

const saveOtpRecord = async (userId, purpose, otpRecord) => {
  const fields = otpFields[purpose];

  const data = {
    [fields.hash]: otpRecord.hash,
    [fields.expires]: otpRecord.expiresAt,
    [fields.attempts]: otpRecord.attempts,
    [fields.sentAt]: otpRecord.lastSentAt
  };

  await prisma.userOtp.upsert({
    where: { userId },
    create: {
      id: createId(),
      userId,
      ...data
    },
    update: data
  });
};

const clearOtpRecord = async (userId, purpose) => {
  const fields = otpFields[purpose];

  const data = {
    [fields.hash]: null,
    [fields.expires]: null,
    [fields.attempts]: 0,
    [fields.sentAt]: null
  };

  await prisma.userOtp.upsert({
    where: { userId },
    create: {
      id: createId(),
      userId,
      ...data
    },
    update: data
  });
};

const otpIsExpiredOrBlocked = (record) =>
  !record ||
  !record.hash ||
  !record.expiresAt ||
  record.expiresAt.getTime() <= Date.now() ||
  record.attempts >= 5;

const otpCanBeResent = (record) =>
  !record?.lastSentAt ||
  Date.now() - record.lastSentAt.getTime() >= 60 * 1000;

const sendOtpEmail = async (email, otp, purpose) => {
  if (
    !process.env.BREVO_API_KEY ||
    !process.env.BREVO_SENDER_EMAIL ||
    !process.env.BREVO_SENDER_NAME
  ) {
    throw new Error("Brevo email service is not configured");
  }

  const subject =
    purpose === "verification"
      ? "Verify your ZUNO email"
      : "Reset your ZUNO password";

  const heading =
    purpose === "verification"
      ? "Verify your email address"
      : "Password reset request";

  const description =
    purpose === "verification"
      ? "Use the verification code below to complete your ZUNO registration."
      : "Use the code below to reset your ZUNO password.";

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": process.env.BREVO_API_KEY,
      "Content-Type": "application/json",
      Accept: "application/json"
    },
    body: JSON.stringify({
      sender: {
        name: process.env.BREVO_SENDER_NAME,
        email: process.env.BREVO_SENDER_EMAIL
      },
      to: [{ email }],
      subject,
      htmlContent: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:32px;color:#172033"><h2>${heading}</h2><p>${description}</p><div style="font-size:32px;font-weight:700;letter-spacing:8px;padding:20px 0">${otp}</div><p>This code expires in 10 minutes. If you did not request this, you can ignore this email.</p><p>ZUNO</p></div>`
    })
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    console.error("Brevo API error:", result);
    throw new Error(
      result.message || result.code || "Unable to send email through Brevo"
    );
  }

  return result;
};

const requireSession = (req, res, next) => {
  if (!req.sessionId) {
    return res.status(401).json({
      success: false,
      message: "Valid session required"
    });
  }

  next();
};

/* REGISTER */

router.post("/register", sensitiveLimiter, async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      university,
      course,
      year,
      role
    } = req.body;

    if (!name || !email || !password || !phone || !role) {
      return res.status(400).json({
        success: false,
        message: "Name, email, password, phone number and role are required"
      });
    }

    const normalizedRole = String(role).trim().toLowerCase();

    if (!["student", "faculty"].includes(normalizedRole)) {
      return res.status(400).json({
        success: false,
        message: "Role must be Student or Faculty"
      });
    }

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      typeof phone !== "string" ||
      name.trim().length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      password.length < 8
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Enter valid registration details. Password must contain at least 8 characters."
      });
    }

    const normalizedPhone = phone.trim();

    if (!/^\+[1-9]\d{7,14}$/.test(normalizedPhone)) {
      return res.status(400).json({
        success: false,
        message:
          "Enter a valid phone number with country code, for example +919876543210"
      });
    }

    if (!process.env.OTP_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Email verification is not configured"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { email: normalizedEmail },
          { phone: normalizedPhone }
        ]
      }
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message:
          existing.email === normalizedEmail
            ? "Email already registered"
            : "Phone number already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const otp = generateEmailOtp();
    const userId = createId();

    const user = await prisma.user.create({
      data: {
        id: userId,
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        phone: normalizedPhone,
        university: university || null,
        course: course || null,
        year: normalizedRole === "student" ? year || null : null,
        role: normalizedRole,
        emailVerified: false,
        preferences: {
          create: {
            id: createId()
          }
        },
        otpRecords: {
          create: {
            id: createId(),
            emailVerificationHash: hashEmailOtp(normalizedEmail, otp),
            emailVerificationExpires: new Date(Date.now() + 10 * 60 * 1000),
            emailVerificationAttempts: 0,
            emailVerificationSentAt: new Date()
          }
        }
      }
    });

    try {
      await sendOtpEmail(normalizedEmail, otp, "verification");
    } catch (emailError) {
      await prisma.user.delete({
        where: { id: user.id }
      });

      console.error("Verification email error:", emailError.message);

      return res.status(502).json({
        success: false,
        message: "Could not send verification email. Please try again."
      });
    }

    return res.status(201).json({
      success: true,
      requiresEmailVerification: true,
      email: normalizedEmail,
      message: "A verification code has been sent to your email address"
    });
  } catch (error) {
    console.error("Registration error:", error.message);

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "Email, username or phone number is already registered"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Registration failed"
    });
  }
});

/* VERIFY EMAIL */

router.post("/verify-email", sensitiveLimiter, async (req, res) => {
  try {
    const { email, otp, code } = req.body;
    const suppliedOtp = String(otp || code || "").trim();

    if (!email || !/^\d{6}$/.test(suppliedOtp)) {
      return res.status(400).json({
        success: false,
        message: "A valid email and 6-digit verification code are required"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { otpRecords: true }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Account not found"
      });
    }

    if (user.emailVerified) {
      return res.status(200).json({
        success: true,
        message: "Email is already verified"
      });
    }

    const record = getOtpRecord(user.otpRecords, "verification");

    if (otpIsExpiredOrBlocked(record)) {
      return res.status(400).json({
        success: false,
        message:
          "Verification code has expired or the attempt limit was reached. Request a new code."
      });
    }

    if (!compareEmailOtp(normalizedEmail, suppliedOtp, record.hash)) {
      await prisma.userOtp.update({
        where: { userId: user.id },
        data: {
          emailVerificationAttempts: { increment: 1 }
        }
      });

      return res.status(400).json({
        success: false,
        message: "Invalid verification code"
      });
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { emailVerified: true }
      }),
      prisma.userOtp.update({
        where: { userId: user.id },
        data: {
          emailVerificationHash: null,
          emailVerificationExpires: null,
          emailVerificationAttempts: 0,
          emailVerificationSentAt: null
        }
      })
    ]);

    return res.status(200).json({
      success: true,
      message: "Email verified successfully. You can now log in."
    });
  } catch (error) {
    console.error("Email verification error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Email verification failed"
    });
  }
});

/* RESEND VERIFICATION */

router.post("/resend-verification", sensitiveLimiter, async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || typeof email !== "string") {
      return res.status(400).json({
        success: false,
        message: "Email is required"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { otpRecords: true }
    });

    if (!user) {
      return res.status(200).json({
        success: true,
        message:
          "If the account exists, a verification code will be sent."
      });
    }

    if (user.emailVerified) {
      return res.status(400).json({
        success: false,
        message: "Email is already verified"
      });
    }

    const previousRecord = getOtpRecord(user.otpRecords, "verification");

    if (!otpCanBeResent(previousRecord)) {
      return res.status(429).json({
        success: false,
        message: "Please wait 60 seconds before requesting another code"
      });
    }

    const otp = generateEmailOtp();

    await saveOtpRecord(
      user.id,
      "verification",
      createOtpRecord(normalizedEmail, otp)
    );

    await sendOtpEmail(normalizedEmail, otp, "verification");

    return res.status(200).json({
      success: true,
      message: "A new verification code has been sent"
    });
  } catch (error) {
    console.error("Resend verification error:", error.message);

    return res.status(502).json({
      success: false,
      message: "Could not send verification email"
    });
  }
});

/* FORGOT PASSWORD */

router.post("/forgot-password", sensitiveLimiter, async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || typeof email !== "string") {
      return res.status(400).json({
        success: false,
        message: "Email is required"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { otpRecords: true }
    });

    if (!user || !user.emailVerified) {
      return res.status(200).json({
        success: true,
        message:
          "If a verified account exists, a password reset code will be sent."
      });
    }

    const previousRecord = getOtpRecord(user.otpRecords, "reset");

    if (!otpCanBeResent(previousRecord)) {
      return res.status(429).json({
        success: false,
        message: "Please wait 60 seconds before requesting another code"
      });
    }

    const otp = generateEmailOtp();

    await saveOtpRecord(
      user.id,
      "reset",
      createOtpRecord(normalizedEmail, otp)
    );

    await sendOtpEmail(normalizedEmail, otp, "password-reset");

    return res.status(200).json({
      success: true,
      message:
        "If a verified account exists, a password reset code will be sent."
    });
  } catch (error) {
    console.error("Forgot password error:", error.message);

    return res.status(502).json({
      success: false,
      message: "Could not send password reset email"
    });
  }
});

/* RESET PASSWORD */

router.post("/reset-password", sensitiveLimiter, async (req, res) => {
  try {
    const { email, otp, code, newPassword, confirmPassword } = req.body;
    const suppliedOtp = String(otp || code || "").trim();

    if (!email || !/^\d{6}$/.test(suppliedOtp) || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message:
          "Email, 6-digit code and both password fields are required"
      });
    }

    if (typeof newPassword !== "string" || newPassword.length < 12) {
      return res.status(400).json({
        success: false,
        message: "New password must contain at least 12 characters"
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "New passwords do not match"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        otpRecords: true
      }
    });

    if (!user || !user.emailVerified) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired password reset code"
      });
    }

    const record = getOtpRecord(user.otpRecords, "reset");

    if (otpIsExpiredOrBlocked(record)) {
      return res.status(400).json({
        success: false,
        message:
          "Password reset code has expired or the attempt limit was reached. Request a new code."
      });
    }

    if (!compareEmailOtp(normalizedEmail, suppliedOtp, record.hash)) {
      await prisma.userOtp.update({
        where: { userId: user.id },
        data: {
          passwordResetAttempts: { increment: 1 }
        }
      });

      return res.status(400).json({
        success: false,
        message: "Invalid password reset code"
      });
    }

    if (await bcrypt.compare(newPassword, user.password)) {
      return res.status(400).json({
        success: false,
        message: "New password must be different from the current password"
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: {
          password: hashedPassword,
          passwordChangedAt: new Date()
        }
      }),
      prisma.userOtp.update({
        where: { userId: user.id },
        data: {
          passwordResetHash: null,
          passwordResetExpires: null,
          passwordResetAttempts: 0,
          passwordResetSentAt: null
        }
      }),
      prisma.userSession.deleteMany({
        where: { userId: user.id }
      })
    ]);

    return res.status(200).json({
      success: true,
      message:
        "Password reset successfully. Please log in with your new password."
    });
  } catch (error) {
    console.error("Reset password error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Password reset failed"
    });
  }
});

/* LOGIN */

router.post("/login", sensitiveLimiter, async (req, res) => {
  try {
    const { email, password, twoFactorCode, role } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required"
      });
    }

    const requestedRole = role
      ? String(role).trim().toLowerCase()
      : null;

    if (requestedRole && !["student", "faculty"].includes(requestedRole)) {
      return res.status(400).json({
        success: false,
        message: "Role must be Student or Faculty"
      });
    }

    const user = await prisma.user.findUnique({
      where: {
        email: email.trim().toLowerCase()
      },
      include: {
        twoFactor: true
      }
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    if (!["student", "faculty"].includes(user.role)) {
      return res.status(403).json({
        success: false,
        message: "This account does not have a valid role"
      });
    }

    if (requestedRole && user.role !== requestedRole) {
      return res.status(403).json({
        success: false,
        message: `This account is not registered as ${requestedRole}`
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive"
      });
    }

    if (!user.emailVerified) {
      return res.status(403).json({
        success: false,
        requiresEmailVerification: true,
        email: user.email,
        message: "Please verify your email address before logging in"
      });
    }

    if (user.twoFactorEnabled) {
      if (!twoFactorCode) {
        return res.status(200).json({
          success: true,
          requiresTwoFactor: true,
          message: "Enter your authenticator code"
        });
      }

      let verified = false;
      const twoFactor = user.twoFactor;

      if (/^\d{6}$/.test(String(twoFactorCode))) {
        if (twoFactor?.secret) {
          const secret = decryptSecret(twoFactor.secret);
          verified = await verifyTotp(secret, twoFactorCode);
        }
      }

      if (!verified && twoFactor?.recoveryCodes?.length) {
        const recoveryHash = hashRecoveryCode(
          String(twoFactorCode).trim().toUpperCase()
        );

        const recoveryIndex = twoFactor.recoveryCodes.indexOf(recoveryHash);

        if (recoveryIndex !== -1) {
          const updatedCodes = [...twoFactor.recoveryCodes];
          updatedCodes.splice(recoveryIndex, 1);

          await prisma.userTwoFactor.update({
            where: { userId: user.id },
            data: {
              recoveryCodes: updatedCodes
            }
          });

          verified = true;
        }
      }

      if (!verified) {
        return res.status(401).json({
          success: false,
          message: "Invalid authenticator or recovery code"
        });
      }
    }

    const session = createSession(req);

    await prisma.userSession.create({
      data: {
        ...session,
        userId: user.id
      }
    });

    setSessionCookie(res, user, session);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user: formatUser(user)
    });
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Login failed"
    });
  }
});

/* CURRENT USER */

router.get("/me", protect, (req, res) => {
  return res.status(200).json({
    success: true,
    user: formatUser(req.user)
  });
});

/* LOGOUT */

router.post("/logout", protect, requireSession, async (req, res) => {
  try {
    await prisma.userSession.deleteMany({
      where: {
        userId: req.user.id,
        sessionId: req.sessionId
      }
    });

    res.clearCookie("zuno_token", clearCookieOptions);

    return res.status(200).json({
      success: true,
      message: "Logged out from this device"
    });
  } catch (error) {
    console.error("Logout error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Logout failed"
    });
  }
});

/* CHANGE PASSWORD */

router.put(
  "/change-password",
  protect,
  requireSession,
  sensitiveLimiter,
  async (req, res) => {
    try {
      const {
        currentPassword,
        newPassword,
        confirmPassword,
        revokeOtherSessions = false
      } = req.body;

      const user = await prisma.user.findUnique({
        where: { id: req.user.id }
      });

      if (!(await verifyPassword(user, currentPassword))) {
        return res.status(400).json({
          success: false,
          message: "Current password is incorrect"
        });
      }

      if (typeof newPassword !== "string" || newPassword.length < 12) {
        return res.status(400).json({
          success: false,
          message: "New password must contain at least 12 characters"
        });
      }

      if (newPassword !== confirmPassword) {
        return res.status(400).json({
          success: false,
          message: "New passwords do not match"
        });
      }

      if (await bcrypt.compare(newPassword, user.password)) {
        return res.status(400).json({
          success: false,
          message: "New password must be different from the current password"
        });
      }

      const hashedPassword = await bcrypt.hash(newPassword, 12);

      await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: user.id },
          data: {
            password: hashedPassword,
            passwordChangedAt: new Date()
          }
        });

        if (revokeOtherSessions === true) {
          await tx.userSession.deleteMany({
            where: {
              userId: user.id,
              NOT: {
                sessionId: req.sessionId
              }
            }
          });
        }
      });

      return res.status(200).json({
        success: true,
        message: "Password changed successfully",
        otherSessionsRevoked: revokeOtherSessions === true
      });
    } catch (error) {
      console.error("Password change error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Password change failed"
      });
    }
  }
);

/* LIST SESSIONS */

router.get("/sessions", protect, requireSession, async (req, res) => {
  try {
    const sessions = await prisma.userSession.findMany({
      where: { userId: req.user.id },
      orderBy: { lastActiveAt: "desc" }
    });

    return res.status(200).json({
      success: true,
      sessions: sessions.map((session) => ({
        sessionId: session.sessionId,
        device: session.device,
        ipAddress: session.ipAddress,
        createdAt: session.createdAt,
        lastActiveAt: session.lastActiveAt,
        current: session.sessionId === req.sessionId
      }))
    });
  } catch (error) {
    console.error("Session listing error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve sessions"
    });
  }
});

/* REVOKE ONE SESSION */

router.delete(
  "/sessions/:sessionId",
  protect,
  requireSession,
  async (req, res) => {
    try {
      const session = await prisma.userSession.findUnique({
        where: {
          userId_sessionId: {
            userId: req.user.id,
            sessionId: req.params.sessionId
          }
        }
      });

      if (!session) {
        return res.status(404).json({
          success: false,
          message: "Session not found"
        });
      }

      await prisma.userSession.delete({
        where: {
          userId_sessionId: {
            userId: req.user.id,
            sessionId: req.params.sessionId
          }
        }
      });

      if (req.params.sessionId === req.sessionId) {
        res.clearCookie("zuno_token", clearCookieOptions);
      }

      return res.status(200).json({
        success: true,
        message: "Session revoked successfully"
      });
    } catch (error) {
      console.error("Session revocation error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Session revocation failed"
      });
    }
  }
);

/* LOGOUT ALL DEVICES */

router.post(
  "/logout-all",
  protect,
  requireSession,
  async (req, res) => {
    try {
      await prisma.userSession.deleteMany({
        where: { userId: req.user.id }
      });

      res.clearCookie("zuno_token", clearCookieOptions);

      return res.status(200).json({
        success: true,
        message: "Logged out from all devices"
      });
    } catch (error) {
      console.error("Logout all error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Logout from all devices failed"
      });
    }
  }
);

/* 2FA SETUP */

router.post(
  "/2fa/setup",
  protect,
  requireSession,
  sensitiveLimiter,
  async (req, res) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        include: { twoFactor: true }
      });

      if (user.twoFactorEnabled) {
        return res.status(400).json({
          success: false,
          message: "Two-factor authentication is already enabled"
        });
      }

      const secret = generateSecret();

      await prisma.userTwoFactor.upsert({
        where: { userId: user.id },
        create: {
          id: createId(),
          userId: user.id,
          pendingSecret: encryptSecret(secret),
          recoveryCodes: []
        },
        update: {
          pendingSecret: encryptSecret(secret)
        }
      });

      const uri = generateURI({
        issuer: "ZUNO",
        label: user.email,
        secret
      });

      const qrCode = await QRCode.toDataURL(uri);

      return res.status(200).json({
        success: true,
        message: "Scan this QR code with your authenticator app",
        qrCode,
        manualEntryKey: secret
      });
    } catch (error) {
      console.error("2FA setup error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Could not initialize two-factor authentication"
      });
    }
  }
);

/* VERIFY 2FA SETUP */

router.post(
  "/2fa/verify-setup",
  protect,
  requireSession,
  sensitiveLimiter,
  async (req, res) => {
    try {
      const { code } = req.body;

      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        include: { twoFactor: true }
      });

      if (!user.twoFactor?.pendingSecret) {
        return res.status(400).json({
          success: false,
          message: "Start two-factor setup first"
        });
      }

      const secret = decryptSecret(user.twoFactor.pendingSecret);
      const valid = await verifyTotp(secret, code);

      if (!valid) {
        return res.status(400).json({
          success: false,
          message: "Invalid authenticator code"
        });
      }

      const recoveryCodes = generateRecoveryCodes();

      await prisma.$transaction([
        prisma.user.update({
          where: { id: user.id },
          data: { twoFactorEnabled: true }
        }),
        prisma.userTwoFactor.update({
          where: { userId: user.id },
          data: {
            secret: user.twoFactor.pendingSecret,
            pendingSecret: null,
            recoveryCodes: recoveryCodes.map(hashRecoveryCode)
          }
        })
      ]);

      return res.status(200).json({
        success: true,
        message: "Two-factor authentication enabled",
        recoveryCodes
      });
    } catch (error) {
      console.error("2FA verification error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Could not verify authenticator code"
      });
    }
  }
);

/* DISABLE 2FA */

router.post(
  "/2fa/disable",
  protect,
  requireSession,
  sensitiveLimiter,
  async (req, res) => {
    try {
      const { currentPassword, code } = req.body;

      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        include: { twoFactor: true }
      });

      if (!(await verifyPassword(user, currentPassword))) {
        return res.status(400).json({
          success: false,
          message: "Current password is incorrect"
        });
      }

      if (!user.twoFactorEnabled) {
        return res.status(400).json({
          success: false,
          message: "Two-factor authentication is not enabled"
        });
      }

      let valid = false;

      if (/^\d{6}$/.test(String(code || ""))) {
        if (user.twoFactor?.secret) {
          valid = await verifyTotp(
            decryptSecret(user.twoFactor.secret),
            code
          );
        }
      }

      if (!valid && user.twoFactor?.recoveryCodes?.length) {
        const recoveryHash = hashRecoveryCode(
          String(code || "").trim().toUpperCase()
        );

        const index = user.twoFactor.recoveryCodes.indexOf(recoveryHash);

        if (index !== -1) {
          const updatedCodes = [...user.twoFactor.recoveryCodes];
          updatedCodes.splice(index, 1);

          await prisma.userTwoFactor.update({
            where: { userId: user.id },
            data: { recoveryCodes: updatedCodes }
          });

          valid = true;
        }
      }

      if (!valid) {
        return res.status(400).json({
          success: false,
          message: "Invalid authenticator or recovery code"
        });
      }

      await prisma.$transaction([
        prisma.user.update({
          where: { id: user.id },
          data: { twoFactorEnabled: false }
        }),
        prisma.userTwoFactor.update({
          where: { userId: user.id },
          data: {
            secret: null,
            pendingSecret: null,
            recoveryCodes: []
          }
        })
      ]);

      return res.status(200).json({
        success: true,
        message: "Two-factor authentication disabled"
      });
    } catch (error) {
      console.error("2FA disable error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Could not disable two-factor authentication"
      });
    }
  }
);

/* SECURITY STATUS */

router.get("/security-status", protect, async (req, res) => {
  try {
    const [user, activeSessions] = await Promise.all([
      prisma.user.findUnique({
        where: { id: req.user.id },
        select: {
          twoFactorEnabled: true,
          passwordChangedAt: true
        }
      }),
      prisma.userSession.count({
        where: { userId: req.user.id }
      })
    ]);

    return res.status(200).json({
      success: true,
      security: {
        twoFactorEnabled: user.twoFactorEnabled,
        activeSessions,
        passwordChangedAt: user.passwordChangedAt
      }
    });
  } catch (error) {
    console.error("Security status error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve security status"
    });
  }
});

module.exports = router;