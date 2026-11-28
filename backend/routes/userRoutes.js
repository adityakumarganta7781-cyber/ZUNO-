const express = require("express");
const multer = require("multer");
const protect = require("../middleware/auth");

const {
  getProfile,
  updateProfile,
  uploadProfilePhoto
} = require("../controllers/userController");

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1
  },
  fileFilter: (req, file, callback) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      return callback(
        new Error("Only JPG, PNG and WEBP images are allowed")
      );
    }

    callback(null, true);
  }
});

router.get("/profile", protect, getProfile);

router.put("/profile", protect, updateProfile);

router.post(
  "/profile/photo",
  protect,
  upload.single("profileImage"),
  (error, req, res, next) => {
    if (error) {
      return res.status(400).json({
        success: false,
        message:
          error.code === "LIMIT_FILE_SIZE"
            ? "Image size must be 5 MB or less"
            : error.message || "Invalid image upload"
      });
    }

    next();
  },
  uploadProfilePhoto
);

module.exports = router;