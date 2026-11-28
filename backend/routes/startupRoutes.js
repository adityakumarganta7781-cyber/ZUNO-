
const express = require("express");
const protect = require("../middleware/auth");

const {
  getStartups,
  createStartup,
  getMyStartups,
  updateStartup,
  deleteStartup
} = require("../controllers/startupController");

const router = express.Router();

router.get("/", getStartups);
router.get("/mine", protect, getMyStartups);
router.post("/", protect, createStartup);
router.put("/:id", protect, updateStartup);
router.delete("/:id", protect, deleteStartup);

module.exports = router;
