
const crypto = require("crypto");
const { prisma } = require("../config/prisma");

const validCategories = ["digital", "services", "design", "books", "physical"];
const validCurrencies = ["INR", "USD", "EUR", "GBP"];

const isValidId = (id) =>
  typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);

const listingInclude = {
  owner: {
    select: {
      id: true,
      name: true,
      university: true,
      profileImage: true
    }
  }
};

const formatListing = (listing, userId) => {
  const owner = listing.owner || {};
  const savedBy = listing.savedBy || [];

  return {
    id: listing.id,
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
    saved: savedBy.some(item => item.userId === userId),
    mine: owner.id === userId,
    createdAt: listing.createdAt
  };
};

const getListings = async (req, res) => {
  try {
    const {
      search = "",
      category = "",
      mine = "false",
      saved = "false"
    } = req.query;

    const where = {
      isActive: true
    };

    if (category && validCategories.includes(category)) {
      where.category = category;
    }

    if (mine === "true") {
      where.ownerId = req.user.id;
    }

    if (saved === "true") {
      where.savedBy = {
        some: {
          userId: req.user.id
        }
      };
    }

    if (search.trim()) {
      where.OR = [
        {
          title: {
            contains: search.trim(),
            mode: "insensitive"
          }
        },
        {
          description: {
            contains: search.trim(),
            mode: "insensitive"
          }
        }
      ];
    }

    const listings = await prisma.marketplace.findMany({
      where,
      include: {
        ...listingInclude,
        savedBy: {
          where: {
            userId: req.user.id
          },
          select: {
            userId: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    return res.status(200).json({
      success: true,
      count: listings.length,
      listings: listings.map(item => formatListing(item, req.user.id))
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

    if (
      !title?.trim() ||
      !description?.trim() ||
      !category ||
      price === undefined ||
      price === ""
    ) {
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

    const listing = await prisma.marketplace.create({
      data: {
        id: crypto.randomBytes(12).toString("hex"),
        title: title.trim(),
        description: description.trim(),
        category,
        type,
        unit,
        price: numericPrice,
        currency,
        contact: contact.trim(),
        ownerId: req.user.id
      },
      include: {
        ...listingInclude,
        savedBy: {
          where: {
            userId: req.user.id
          },
          select: {
            userId: true
          }
        }
      }
    });

    return res.status(201).json({
      success: true,
      message: "Listing created successfully",
      listing: formatListing(listing, req.user.id)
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
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid listing ID"
      });
    }

    const listing = await prisma.marketplace.findFirst({
      where: {
        id,
        isActive: true
      }
    });

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: "Listing not found"
      });
    }

    if (listing.ownerId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You can only edit your own listings"
      });
    }

    const {
      title,
      description,
      category,
      type,
      unit,
      price,
      currency,
      contact
    } = req.body;

    const updates = {};

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: "Title is required"
        });
      }
      updates.title = title.trim();
    }

    if (description !== undefined) {
      updates.description = description.trim();
    }

    if (category !== undefined) {
      if (!validCategories.includes(category)) {
        return res.status(400).json({
          success: false,
          message: "Invalid category"
        });
      }
      updates.category = category;
    }

    if (type !== undefined) {
      if (!["sell", "rent"].includes(type)) {
        return res.status(400).json({
          success: false,
          message: "Invalid listing type"
        });
      }
      updates.type = type;
    }

    if (unit !== undefined) {
      if (!["day", "week", "month"].includes(unit)) {
        return res.status(400).json({
          success: false,
          message: "Invalid rental unit"
        });
      }
      updates.unit = unit;
    }

    if (price !== undefined) {
      const numericPrice = Number(price);

      if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid price"
        });
      }

      updates.price = numericPrice;
    }

    if (currency !== undefined) {
      if (!validCurrencies.includes(currency)) {
        return res.status(400).json({
          success: false,
          message: "Invalid currency"
        });
      }
      updates.currency = currency;
    }

    if (contact !== undefined) {
      updates.contact = contact.trim();
    }

    const updatedListing = await prisma.marketplace.update({
      where: { id },
      data: updates,
      include: {
        ...listingInclude,
        savedBy: {
          where: {
            userId: req.user.id
          },
          select: {
            userId: true
          }
        }
      }
    });

    return res.status(200).json({
      success: true,
      message: "Listing updated successfully",
      listing: formatListing(updatedListing, req.user.id)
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
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid listing ID"
      });
    }

    const listing = await prisma.marketplace.findFirst({
      where: {
        id,
        isActive: true
      }
    });

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: "Listing not found"
      });
    }

    const existingSave = await prisma.marketplaceSavedItem.findUnique({
      where: {
        marketplaceId_userId: {
          marketplaceId: id,
          userId: req.user.id
        }
      }
    });

    if (existingSave) {
      await prisma.marketplaceSavedItem.delete({
        where: {
          id: existingSave.id
        }
      });
    } else {
      await prisma.marketplaceSavedItem.create({
        data: {
          id: crypto.randomBytes(12).toString("hex"),
          marketplaceId: id,
          userId: req.user.id
        }
      });
    }

    return res.status(200).json({
      success: true,
      saved: !existingSave,
      message: existingSave
        ? "Listing removed from saved items"
        : "Listing saved"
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
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid listing ID"
      });
    }

    const listing = await prisma.marketplace.findFirst({
      where: {
        id,
        isActive: true
      }
    });

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: "Listing not found"
      });
    }

    if (listing.ownerId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own listings"
      });
    }

    await prisma.marketplace.update({
      where: { id },
      data: { isActive: false }
    });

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
