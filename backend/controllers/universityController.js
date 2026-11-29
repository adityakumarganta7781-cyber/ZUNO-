
const crypto = require("crypto");
const { prisma } = require("../config/prisma");

const isValidId = (id) =>
  typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);

exports.createUniversity = async (req, res) => {
  try {
    const { name, code, country } = req.body;

    if (!name || !code || !country) {
      return res.status(400).json({
        success: false,
        message: "Name, code and country are required"
      });
    }

    const normalizedCode = code.toUpperCase();

    const existing = await prisma.university.findUnique({
      where: { code: normalizedCode }
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "University code already exists"
      });
    }

    const university = await prisma.university.create({
      data: {
        id: crypto.randomBytes(12).toString("hex"),
        name,
        code: normalizedCode,
        country,
        state: req.body.state,
        city: req.body.city,
        district: req.body.district,
        category: req.body.category,
        institutionType: req.body.institutionType,
        ownership: req.body.ownership,
        courses: req.body.courses || [],
        admissionExams: req.body.admissionExams || [],
        accreditation: req.body.accreditation || [],
        website: req.body.website,
        logo: req.body.logo,
        description: req.body.description,
        establishedYear: req.body.establishedYear,
        isActive: req.body.isActive ?? true
      }
    });

    return res.status(201).json({
      success: true,
      message: "University created successfully",
      university
    });
  } catch (error) {
    console.error("Create university error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "University code already exists"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create university"
    });
  }
};

exports.getUniversities = async (req, res) => {
  try {
    const universities = await prisma.university.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" }
    });

    return res.status(200).json({
      success: true,
      count: universities.length,
      universities
    });
  } catch (error) {
    console.error("Get universities error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch universities"
    });
  }
};

exports.getUniversityById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid university ID"
      });
    }

    const university = await prisma.university.findFirst({
      where: {
        id,
        isActive: true
      }
    });

    if (!university) {
      return res.status(404).json({
        success: false,
        message: "University not found"
      });
    }

    return res.status(200).json({
      success: true,
      university
    });
  } catch (error) {
    console.error("Get university error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch university"
    });
  }
};

exports.updateUniversity = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid university ID"
      });
    }

    const allowedFields = [
      "name",
      "country",
      "state",
      "city",
      "website",
      "logo",
      "description",
      "establishedYear",
      "isActive"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const university = await prisma.university.update({
      where: { id },
      data: updates
    });

    return res.status(200).json({
      success: true,
      message: "University updated successfully",
      university
    });
  } catch (error) {
    console.error("Update university error:", error);

    if (error.code === "P2025") {
      return res.status(404).json({
        success: false,
        message: "University not found"
      });
    }

    return res.status(400).json({
      success: false,
      message: "University update failed"
    });
  }
};

exports.deleteUniversity = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid university ID"
      });
    }

    const university = await prisma.university.update({
      where: { id },
      data: { isActive: false }
    });

    return res.status(200).json({
      success: true,
      message: "University deactivated successfully"
    });
  } catch (error) {
    console.error("Delete university error:", error);

    if (error.code === "P2025") {
      return res.status(404).json({
        success: false,
        message: "University not found"
      });
    }

    return res.status(400).json({
      success: false,
      message: "University deletion failed"
    });
  }
};
