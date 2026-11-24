
const express = require("express");
const protect = require("../middleware/auth");

const {
  getListings,
  createListing,
  updateListing,
  toggleSave,
  deleteListing
} = require("../controllers/MarketplaceController");

const router = express.Router();

router.use(protect);

router.get("/", getListings);
router.post("/", createListing);
router.patch("/:id", updateListing);
router.post("/:id/save", toggleSave);
router.delete("/:id", deleteListing);

module.exports = router;
