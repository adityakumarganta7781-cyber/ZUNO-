
const Marketplace = require("../models/Marketplace");

const validCategories = ["digital", "services", "design", "books", "physical"];
const validCurrencies = ["INR", "USD", "EUR", "GBP"];

const formatListing = (listing, userId) => {
  const owner = listing.owner || {};
  const savedBy = listing.savedBy || [];

  return {
    id: listing._id.toString(),
    title: listing.title,
    description: listing.description,
    category: listing.category,
    type: listing.type,
    unit: listing.unit,
    price: listing.price,
    currency: listing.currency || "INR",
    contact: listing.contact || "",
    seller: owner.name || "Student",
    university: owner.university || "University not specified",
    profileImage: owner.profileImage || "",
    days: Math.max(
      0,
      Math.floor((Date.now() - new Date(listing.createdAt).getTime()) / 86400000)
    ),
    saved: savedBy.some(id => id.toString() === userId.toString()),
    mine: owner._id?.toString() === userId.toString(),
    createdAt: listing.createdAt
  };
};

const getListings = async (req, res) => {
  try {
    const { search = "", category = "", mine = "false", saved = "false" } = req.query;

    const filter = { isActive: true };

    if (category && validCategories.includes(category)) {
      filter.category = category;
    }

    if (mine === "true") {
      filter.owner = req.user._id;
    }

    if (saved === "true") {
      filter.savedBy = req.user._id;
    }

    if (search.trim()) {
      filter.$text = { $search: search.trim() };
    }

    const listings = await Marketplace.find(filter)
      .populate("owner", "name university profileImage")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: listings.length,
      listings: listings.map(item => formatListing(item, req.user._id))
    });
  } catch (error) {
    console.error("Get marketplace listings error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch marketplace listings"
    });
  }
};

const createListing = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      type = "sell",
      unit = "day",
      price,
      currency = "INR",
      contact = ""
    } = req.body;

    if (!title?.trim() || !description?.trim() || !category || price === undefined || price === "") {
      return res.status(400).json({
        success: false,
        message: "Title, description, category and price are required"
      });
    }

    if (!validCategories.includes(category)) {
      return res.status(400).json({
        success: false,
        message: "Invalid marketplace category"
      });
    }

    if (!["sell", "rent"].includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid listing type"
      });
    }

    if (!["day", "week", "month"].includes(unit)) {
      return res.status(400).json({
        success: false,
        message: "Invalid rental unit"
      });
    }

    const numericPrice = Number(price);

    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid price"
      });
    }

    if (!validCurrencies.includes(currency)) {
      return res.status(400).json({
        success: false,
        message: "Invalid currency"
      });
    }

    const listing = await Marketplace.create({
      title: title.trim(),
      description: description.trim(),
      category,
      type,
      unit,
      price: numericPrice,
      currency,
      contact: contact.trim(),
      owner: req.user._id
    });

    const populated = await Marketplace.findById(listing._id)
      .populate("owner", "name university profileImage");

    return res.status(201).json({
      success: true,
      message: "Listing created successfully",
      listing: formatListing(populated, req.user._id)
    });
  } catch (error) {
    console.error("Create marketplace listing error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create marketplace listing"
    });
  }
};

const updateListing = async (req, res) => {
  try {
    const listing = await Marketplace.findOne({
      _id: req.params.id,
      isActive: true
    });

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: "Listing not found"
      });
    }

    if (listing.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only edit your own listings"
      });
    }

    const { title, description, category, type, unit, price, currency, contact } = req.body;

    if (title !== undefined) {
      if (!title.trim()) {
        return res.status(400).json({ success: false, message: "Title is required" });
      }
      listing.title = title.trim();
    }

    if (description !== undefined) listing.description = description.trim();

    if (category !== undefined) {
      if (!validCategories.includes(category)) {
        return res.status(400).json({ success: false, message: "Invalid category" });
      }
      listing.category = category;
    }

    if (type !== undefined) {
      if (!["sell", "rent"].includes(type)) {
        return res.status(400).json({ success: false, message: "Invalid listing type" });
      }
      listing.type = type;
    }

    if (unit !== undefined) {
      if (!["day", "week", "month"].includes(unit)) {
        return res.status(400).json({ success: false, message: "Invalid rental unit" });
      }
      listing.unit = unit;
    }

    if (price !== undefined) {
      const numericPrice = Number(price);
      if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        return res.status(400).json({ success: false, message: "Invalid price" });
      }
      listing.price = numericPrice;
    }

    if (currency !== undefined) {
      if (!validCurrencies.includes(currency)) {
        return res.status(400).json({ success: false, message: "Invalid currency" });
      }
      listing.currency = currency;
    }

    if (contact !== undefined) listing.contact = contact.trim();

    await listing.save();

    const populated = await Marketplace.findById(listing._id)
      .populate("owner", "name university profileImage");

    return res.status(200).json({
      success: true,
      message: "Listing updated successfully",
      listing: formatListing(populated, req.user._id)
    });
  } catch (error) {
    console.error("Update marketplace listing error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update listing"
    });
  }
};

const toggleSave = async (req, res) => {
  try {
    const listing = await Marketplace.findOne({
      _id: req.params.id,
      isActive: true
    });

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: "Listing not found"
      });
    }

    const alreadySaved = listing.savedBy.some(
      id => id.toString() === req.user._id.toString()
    );

    if (alreadySaved) {
      listing.savedBy.pull(req.user._id);
    } else {
      listing.savedBy.addToSet(req.user._id);
    }

    await listing.save();

    return res.status(200).json({
      success: true,
      saved: !alreadySaved,
      message: alreadySaved ? "Listing removed from saved items" : "Listing saved"
    });
  } catch (error) {
    console.error("Toggle marketplace save error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update saved listing"
    });
  }
};

const deleteListing = async (req, res) => {
  try {
    const listing = await Marketplace.findOne({
      _id: req.params.id,
      isActive: true
    });

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: "Listing not found"
      });
    }

    if (listing.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own listings"
      });
    }

    listing.isActive = false;
    await listing.save();

    return res.status(200).json({
      success: true,
      message: "Listing deleted successfully"
    });
  } catch (error) {
    console.error("Delete marketplace listing error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete listing"
    });
  }
};

module.exports = {
  getListings,
  createListing,
  updateListing,
  toggleSave,
  deleteListing
};
