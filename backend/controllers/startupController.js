
const crypto = require("crypto");
const { prisma } = require("../config/prisma");

const isValidId = (id) =>
  typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);

const startupInclude = {
  founder: {
    select: {
      name: true,
      username: true
    }
  }
};

const formatStartup = (startup) => ({
  ...startup,
  founder:
    startup.founder?.name ||
    startup.founder?.username ||
    "ZUNO Member"
});

const getStartups = async (req, res) => {
  try {
    const startups = await prisma.startup.findMany({
      include: startupInclude,
      orderBy: {
        createdAt: "desc"
      }
    });

    return res.status(200).json({
      success: true,
      startups: startups.map(formatStartup)
    });
  } catch (error) {
    console.error("Get startups error:", error);

    return res.status(500).json({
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

    const startup = await prisma.startup.create({
      data: {
        id: crypto.randomBytes(12).toString("hex"),
        name: name.trim(),
        tagline: tagline.trim(),
        description: description.trim(),
        industry,
        stage,
        university: university || "",
        website: website || "",
        founderId: req.user.id
      },
      include: startupInclude
    });

    return res.status(201).json({
      success: true,
      message: "Startup published successfully",
      startup: formatStartup(startup)
    });
  } catch (error) {
    console.error("Create startup error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create startup"
    });
  }
};

const getMyStartups = async (req, res) => {
  try {
    const startups = await prisma.startup.findMany({
      where: {
        founderId: req.user.id
      },
      include: startupInclude,
      orderBy: {
        createdAt: "desc"
      }
    });

    return res.status(200).json({
      success: true,
      startups: startups.map(formatStartup)
    });
  } catch (error) {
    console.error("Get my startups error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch your startups"
    });
  }
};

const updateStartup = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid startup ID"
      });
    }

    const existingStartup = await prisma.startup.findFirst({
      where: {
        id,
        founderId: req.user.id
      }
    });

    if (!existingStartup) {
      return res.status(404).json({
        success: false,
        message: "Startup not found or you are not authorized to update it"
      });
    }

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

    if (updates.name !== undefined) {
      if (typeof updates.name !== "string" || !updates.name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Startup name is required"
        });
      }
      updates.name = updates.name.trim();
    }

    if (updates.tagline !== undefined) {
      updates.tagline = updates.tagline.trim();
    }

    if (updates.description !== undefined) {
      if (
        typeof updates.description !== "string" ||
        updates.description.trim().length < 20
      ) {
        return res.status(400).json({
          success: false,
          message: "Description must contain at least 20 characters"
        });
      }
      updates.description = updates.description.trim();
    }

    const startup = await prisma.startup.update({
      where: {
        id
      },
      data: updates,
      include: startupInclude
    });

    return res.status(200).json({
      success: true,
      message: "Startup updated successfully",
      startup: formatStartup(startup)
    });
  } catch (error) {
    console.error("Update startup error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update startup"
    });
  }
};

const deleteStartup = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid startup ID"
      });
    }

    const startup = await prisma.startup.findFirst({
      where: {
        id,
        founderId: req.user.id
      }
    });

    if (!startup) {
      return res.status(404).json({
        success: false,
        message: "Startup not found or you are not authorized to delete it"
      });
    }

    await prisma.startup.delete({
      where: {
        id
      }
    });

    return res.status(200).json({
      success: true,
      message: "Startup deleted successfully"
    });
  } catch (error) {
    console.error("Delete startup error:", error);

    return res.status(500).json({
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
