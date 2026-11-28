
const Startup = require("../models/Startup");

const formatStartup = (startup) => {
  const item = startup.toObject ? startup.toObject() : startup;

  return {
    ...item,
    founder:
      item.founder && typeof item.founder === "object"
        ? item.founder.name || item.founder.username || "ZUNO Member"
        : item.founder || "ZUNO Member"
  };
};

const getStartups = async (req, res) => {
  try {
    const startups = await Startup.find()
      .populate("founder", "name username")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      startups: startups.map(formatStartup)
    });
  } catch (error) {
    console.error("Get startups error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to fetch startups"
    });
  }
};

const createStartup = async (req, res) => {
  try {
    const {
      name,
      tagline,
      description,
      industry,
      stage,
      university,
      website
    } = req.body;

    if (
      !name?.trim() ||
      !tagline?.trim() ||
      !description?.trim() ||
      !industry ||
      !stage
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required startup details"
      });
    }

    if (description.trim().length < 20) {
      return res.status(400).json({
        success: false,
        message: "Description must contain at least 20 characters"
      });
    }

    const startup = await Startup.create({
      name,
      tagline,
      description,
      industry,
      stage,
      university: university || "",
      website: website || "",
      founder: req.user._id
    });

    await startup.populate("founder", "name username");

    res.status(201).json({
      success: true,
      message: "Startup published successfully",
      startup: formatStartup(startup)
    });
  } catch (error) {
    console.error("Create startup error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to create startup"
    });
  }
};

const getMyStartups = async (req, res) => {
  try {
    const startups = await Startup.find({
      founder: req.user._id
    })
      .populate("founder", "name username")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      startups: startups.map(formatStartup)
    });
  } catch (error) {
    console.error("Get my startups error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to fetch your startups"
    });
  }
};

const updateStartup = async (req, res) => {
  try {
    const allowedFields = [
      "name",
      "tagline",
      "description",
      "industry",
      "stage",
      "university",
      "website"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const startup = await Startup.findOneAndUpdate(
      {
        _id: req.params.id,
        founder: req.user._id
      },
      updates,
      {
        new: true,
        runValidators: true
      }
    ).populate("founder", "name username");

    if (!startup) {
      return res.status(404).json({
        success: false,
        message: "Startup not found or you are not authorized to update it"
      });
    }

    res.status(200).json({
      success: true,
      message: "Startup updated successfully",
      startup: formatStartup(startup)
    });
  } catch (error) {
    console.error("Update startup error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to update startup"
    });
  }
};

const deleteStartup = async (req, res) => {
  try {
    const startup = await Startup.findOneAndDelete({
      _id: req.params.id,
      founder: req.user._id
    });

    if (!startup) {
      return res.status(404).json({
        success: false,
        message: "Startup not found or you are not authorized to delete it"
      });
    }

    res.status(200).json({
      success: true,
      message: "Startup deleted successfully"
    });
  } catch (error) {
    console.error("Delete startup error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to delete startup"
    });
  }
};

module.exports = {
  getStartups,
  createStartup,
  getMyStartups,
  updateStartup,
  deleteStartup
};
