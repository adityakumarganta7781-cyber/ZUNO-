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

const User = require("../models/User");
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
  sameSite: isProduction ? "none" :"lax",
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

const generateToken = (userId, sessionId, purpose) =>
  jwt.sign(
    { userId, sessionId, ...(purpose ? { purpose } : {}) },
    process.env.JWT_SECRET,
    { expiresIn: purpose ? "5m" : "7d" }
  );

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  university: user.university,
  course: user.course,
  year: user.year,
  bio: user.bio,
  skills: user.skills,
  interests: user.interests,
  profileImage: user.profileImage,
  role: user.role,
  twoFactorEnabled: user.twoFactorEnabled
});

const createSession = (req) => ({
  sessionId: crypto.randomUUID(),
  device: String(req.headers["user-agent"] || "Unknown device").slice(0, 200),
  ipAddress: String(req.ip || "").slice(0, 100),
  createdAt: new Date(),
  lastActiveAt: new Date()
});

const setSessionCookie = (res, user, session) => {
  const token = generateToken(
    user._id.toString(),
    session.sessionId
  );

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

const generateEmailOtp = () => crypto.randomInt(100000, 1000000).toString();

const hashEmailOtp = (email, otp) =>
  crypto
    .createHmac("sha256", process.env.OTP_SECRET)
    .update(`${email}:${otp}`)
    .digest("hex");

const compareEmailOtp = (email, otp, storedHash) => {
  if (!storedHash || !process.env.OTP_SECRET) return false;
  const suppliedHash = Buffer.from(hashEmailOtp(email, otp), "hex");
  const savedHash = Buffer.from(storedHash, "hex");
  return suppliedHash.length === savedHash.length && crypto.timingSafeEqual(suppliedHash, savedHash);
};

const createOtpRecord = (email, otp) => ({
  hash: hashEmailOtp(email, otp),
  expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  attempts: 0,
  lastSentAt: new Date()
});

const clearOtpRecord = () => ({
  hash: "",
  expiresAt: null,
  attempts: 0,
  lastSentAt: null
});

const sendOtpEmail = async (email, otp, purpose) => {
  if (
    !process.env.BREVO_API_KEY ||
    !process.env.BREVO_SENDER_EMAIL ||
    !process.env.BREVO_SENDER_NAME
  ) {
    throw new Error("Brevo email service is not configured");
  }

  const subject = purpose === "verification" ? "Verify your ZUNO email" : "Reset your ZUNO password";
  const heading = purpose === "verification" ? "Verify your email address" : "Password reset request";
  const description = purpose === "verification"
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
    throw new Error(result.message || result.code || "Unable to send email through Brevo");
  }

  return result;
};

const otpIsExpiredOrBlocked = (record) =>
  !record ||
  !record.hash ||
  !record.expiresAt ||
  record.expiresAt.getTime() <= Date.now() ||
  record.attempts >= 5;

const otpCanBeResent = (record) =>
  !record?.lastSentAt || Date.now() - record.lastSentAt.getTime() >= 60 * 1000;

const requireSession = (req, res, next) => {
  if (!req.sessionId) {
    return res.status(401).json({
      success: false,
      message: "Valid session required"
    });
  }

  next();
};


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

    if (
      !name ||
      !email ||
      !password ||
      !phone ||
      !role
    ) {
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
        message: "Enter valid registration details. Password must contain at least 8 characters."
      });
    }

    const normalizedPhone = phone.trim();

    if (!/^\+[1-9]\d{7,14}$/.test(normalizedPhone)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid phone number with country code, for example +919876543210"
      });
    }

    if (!process.env.OTP_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Email verification is not configured"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existing = await User.findOne({
      $or: [
        { email: normalizedEmail },
        { phone: normalizedPhone }
      ]
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: existing.email === normalizedEmail
          ? "Email already registered"
          : "Phone number already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const otp = generateEmailOtp();

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: normalizedPhone,
      university: university || "",
      course: course || "",
      year: normalizedRole === "student" ? (year || "") : "",
      role: normalizedRole,
      emailVerified: false,
      emailVerificationOtp: createOtpRecord(normalizedEmail, otp)
    });

    try {
      await sendOtpEmail(normalizedEmail, otp, "verification");
    } catch (emailError) {
      await User.deleteOne({ _id: user._id });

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

    return res.status(500).json({
      success: false,
      message: "Registration failed"
    });
  }
});


router.post("/verify-email", sensitiveLimiter, async (req, res) => {
  try {
    const { email, otp, code } = req.body;
    const suppliedOtp = String(otp || code || "").trim();

    if (!email || !/^\d{6}$/.test(suppliedOtp)) {
      return res.status(400).json({ success: false, message: "A valid email and 6-digit verification code are required" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select("+emailVerificationOtp.hash");

    if (!user) {
      return res.status(404).json({ success: false, message: "Account not found" });
    }

    if (user.emailVerified) {
      return res.status(200).json({ success: true, message: "Email is already verified" });
    }

    const record = user.emailVerificationOtp;

    if (otpIsExpiredOrBlocked(record)) {
      return res.status(400).json({ success: false, message: "Verification code has expired or the attempt limit was reached. Request a new code." });
    }

    if (!compareEmailOtp(normalizedEmail, suppliedOtp, record.hash)) {
      record.attempts += 1;
      await user.save();
      return res.status(400).json({ success: false, message: "Invalid verification code" });
    }

    user.emailVerified = true;
    user.emailVerificationOtp = clearOtpRecord();
    await user.save();

    return res.status(200).json({ success: true, message: "Email verified successfully. You can now log in." });
  } catch (error) {
    console.error("Email verification error:", error.message);
    return res.status(500).json({ success: false, message: "Email verification failed" });
  }
});

router.post("/resend-verification", sensitiveLimiter, async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || typeof email !== "string") {
      return res.status(400).json({ success: false, message: "Email is required" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select("+emailVerificationOtp.hash");

    if (!user) {
      return res.status(200).json({ success: true, message: "If the account exists, a verification code will be sent." });
    }

    if (user.emailVerified) {
      return res.status(400).json({ success: false, message: "Email is already verified" });
    }

    if (!otpCanBeResent(user.emailVerificationOtp)) {
      return res.status(429).json({ success: false, message: "Please wait 60 seconds before requesting another code" });
    }

    const otp = generateEmailOtp();
    user.emailVerificationOtp = createOtpRecord(normalizedEmail, otp);
    await user.save();
    await sendOtpEmail(normalizedEmail, otp, "verification");

    return res.status(200).json({ success: true, message: "A new verification code has been sent" });
  } catch (error) {
    console.error("Resend verification error:", error.message);
    return res.status(502).json({ success: false, message: "Could not send verification email" });
  }
});

router.post("/forgot-password", sensitiveLimiter, async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || typeof email !== "string") {
      return res.status(400).json({ success: false, message: "Email is required" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select("+passwordResetOtp.hash");

    if (!user || user.emailVerified === false) {
      return res.status(200).json({ success: true, message: "If a verified account exists, a password reset code will be sent." });
    }

    if (!otpCanBeResent(user.passwordResetOtp)) {
      return res.status(429).json({ success: false, message: "Please wait 60 seconds before requesting another code" });
    }

    const otp = generateEmailOtp();
    user.passwordResetOtp = createOtpRecord(normalizedEmail, otp);
    await user.save();
    await sendOtpEmail(normalizedEmail, otp, "password-reset");

    return res.status(200).json({ success: true, message: "If a verified account exists, a password reset code will be sent." });
  } catch (error) {
    console.error("Forgot password error:", error.message);
    return res.status(502).json({ success: false, message: "Could not send password reset email" });
  }
});

router.post("/reset-password", sensitiveLimiter, async (req, res) => {
  try {
    const { email, otp, code, newPassword, confirmPassword } = req.body;
    const suppliedOtp = String(otp || code || "").trim();

    if (!email || !/^\d{6}$/.test(suppliedOtp) || !newPassword || !confirmPassword) {
      return res.status(400).json({ success: false, message: "Email, 6-digit code and both password fields are required" });
    }

    if (typeof newPassword !== "string" || newPassword.length < 12) {
      return res.status(400).json({ success: false, message: "New password must contain at least 12 characters" });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, message: "New passwords do not match" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select("+password +passwordResetOtp.hash");

    if (!user || user.emailVerified === false) {
      return res.status(400).json({ success: false, message: "Invalid or expired password reset code" });
    }

    const record = user.passwordResetOtp;

    if (otpIsExpiredOrBlocked(record)) {
      return res.status(400).json({ success: false, message: "Password reset code has expired or the attempt limit was reached. Request a new code." });
    }

    if (!compareEmailOtp(normalizedEmail, suppliedOtp, record.hash)) {
      record.attempts += 1;
      await user.save();
      return res.status(400).json({ success: false, message: "Invalid password reset code" });
    }

    if (await bcrypt.compare(newPassword, user.password)) {
      return res.status(400).json({ success: false, message: "New password must be different from the current password" });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    user.passwordChangedAt = new Date();
    user.passwordResetOtp = clearOtpRecord();
    user.sessions = [];
    await user.save();

    return res.status(200).json({ success: true, message: "Password reset successfully. Please log in with your new password." });
  } catch (error) {
    console.error("Reset password error:", error.message);
    return res.status(500).json({ success: false, message: "Password reset failed" });
  }
});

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

    if (
      requestedRole &&
      !["student", "faculty"].includes(requestedRole)
    ) {
      return res.status(400).json({
        success: false,
        message: "Role must be Student or Faculty"
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    }).select("+password +twoFactorSecret +recoveryCodes");

    if (
      !user ||
      !(await bcrypt.compare(password, user.password))
    ) {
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

    if (user.emailVerified === false) {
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

      if (/^\d{6}$/.test(String(twoFactorCode))) {
        const secret = decryptSecret(user.twoFactorSecret);
        verified = await verifyTotp(secret, twoFactorCode);
      }

      if (!verified) {
        const recoveryHash = hashRecoveryCode(
          String(twoFactorCode).trim().toUpperCase()
        );

        const recoveryIndex = user.recoveryCodes.indexOf(recoveryHash);

        if (recoveryIndex !== -1) {
          user.recoveryCodes.splice(recoveryIndex, 1);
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
    user.sessions.push(session);
    await user.save();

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

router.get("/me", protect, (req, res) => {
  return res.status(200).json({
    success: true,
    user: formatUser(req.user)
  });
});

router.post("/logout", protect, requireSession, async (req, res) => {
  try {
    req.user.sessions = req.user.sessions.filter(
      (session) => session.sessionId !== req.sessionId
    );

    await req.user.save();
    res.clearCookie("zuno_token", clearCookieOptions);

    return res.status(200).json({
      success: true,
      message: "Logged out from this device"
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Logout failed"
    });
  }
});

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

      const user = await User.findById(req.user._id).select("+password");

      if (!(await verifyPassword(user, currentPassword))) {
        return res.status(400).json({
          success: false,
          message: "Current password is incorrect"
        });
      }

      if (
        typeof newPassword !== "string" ||
        newPassword.length < 12
      ) {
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

      user.password = await bcrypt.hash(newPassword, 12);
      user.passwordChangedAt = new Date();

      if (revokeOtherSessions === true) {
        user.sessions = user.sessions.filter(
          (session) => session.sessionId === req.sessionId
        );
      }

      await user.save();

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

router.get("/sessions", protect, requireSession, async (req, res) => {
  return res.status(200).json({
    success: true,
    sessions: req.user.sessions.map((session) => ({
      sessionId: session.sessionId,
      device: session.device,
      ipAddress: session.ipAddress,
      createdAt: session.createdAt,
      lastActiveAt: session.lastActiveAt,
      current: session.sessionId === req.sessionId
    }))
  });
});

router.delete(
  "/sessions/:sessionId",
  protect,
  requireSession,
  async (req, res) => {
    try {
      const sessionExists = req.user.sessions.some(
        (session) => session.sessionId === req.params.sessionId
      );

      if (!sessionExists) {
        return res.status(404).json({
          success: false,
          message: "Session not found"
        });
      }

      req.user.sessions = req.user.sessions.filter(
        (session) => session.sessionId !== req.params.sessionId
      );

      await req.user.save();

      if (req.params.sessionId === req.sessionId) {
        res.clearCookie("zuno_token", clearCookieOptions);
      }

      return res.status(200).json({
        success: true,
        message: "Session revoked successfully"
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Session revocation failed"
      });
    }
  }
);

router.post(
  "/logout-all",
  protect,
  requireSession,
  async (req, res) => {
    try {
      req.user.sessions = [];
      await req.user.save();

      res.clearCookie("zuno_token", clearCookieOptions);

      return res.status(200).json({
        success: true,
        message: "Logged out from all devices"
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Logout from all devices failed"
      });
    }
  }
);

router.post(
  "/2fa/setup",
  protect,
  requireSession,
  sensitiveLimiter,
  async (req, res) => {
    try {
      const user = await User.findById(req.user._id);

      if (user.twoFactorEnabled) {
        return res.status(400).json({
          success: false,
          message: "Two-factor authentication is already enabled"
        });
      }

      const secret = generateSecret();

      user.twoFactorPendingSecret = encryptSecret(secret);
      await user.save();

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

router.post(
  "/2fa/verify-setup",
  protect,
  requireSession,
  sensitiveLimiter,
  async (req, res) => {
    try {
      const { code } = req.body;

      const user = await User.findById(req.user._id)
        .select("+twoFactorPendingSecret +recoveryCodes");

      if (!user.twoFactorPendingSecret) {
        return res.status(400).json({
          success: false,
          message: "Start two-factor setup first"
        });
      }

      const secret = decryptSecret(user.twoFactorPendingSecret);
      const valid = await verifyTotp(secret, code);

      if (!valid) {
        return res.status(400).json({
          success: false,
          message: "Invalid authenticator code"
        });
      }

      const recoveryCodes = generateRecoveryCodes();

      user.twoFactorSecret = user.twoFactorPendingSecret;
      user.twoFactorPendingSecret = "";
      user.twoFactorEnabled = true;
      user.recoveryCodes = recoveryCodes.map(hashRecoveryCode);

      await user.save();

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

router.post(
  "/2fa/disable",
  protect,
  requireSession,
  sensitiveLimiter,
  async (req, res) => {
    try {
      const { currentPassword, code } = req.body;

      const user = await User.findById(req.user._id)
        .select("+password +twoFactorSecret +recoveryCodes");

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
        valid = await verifyTotp(
          decryptSecret(user.twoFactorSecret),
          code
        );
      }

      if (!valid) {
        const recoveryHash = hashRecoveryCode(
          String(code || "").trim().toUpperCase()
        );

        const index = user.recoveryCodes.indexOf(recoveryHash);

        if (index !== -1) {
          user.recoveryCodes.splice(index, 1);
          valid = true;
        }
      }

      if (!valid) {
        return res.status(400).json({
          success: false,
          message: "Invalid authenticator or recovery code"
        });
      }

      user.twoFactorEnabled = false;
      user.twoFactorSecret = "";
      user.twoFactorPendingSecret = "";
      user.recoveryCodes = [];

      await user.save();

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

router.get("/security-status", protect, (req, res) => {
  return res.status(200).json({
    success: true,
    security: {
      twoFactorEnabled: req.user.twoFactorEnabled,
      activeSessions: req.user.sessions.length,
      passwordChangedAt: req.user.passwordChangedAt
    }
  });
});

module.exports = router;