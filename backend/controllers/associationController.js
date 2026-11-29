
const { prisma } = require("../config/prisma");

const isValidId = (id) =>
  typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);

const associateUniversity = async (req, res) => {
  try {
    const { universityId } = req.body;

    if (!isValidId(universityId)) {
      return res.status(400).json({
        success: false,
        message: "A valid university ID is required"
      });
    }

    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can associate with a university"
      });
    }

    const university = await prisma.university.findFirst({
      where: {
        id: universityId,
        isActive: true
      }
    });

    if (!university) {
      return res.status(404).json({
        success: false,
        message: "Active university not found"
      });
    }

    const user = await prisma.user.update({
      where: {
        id: req.user.id
      },
      data: {
        universityId: university.id,
        university: university.name
      },
      select: {
        id: true,
        name: true,
        email: true,
        university: true,
        universityId: true
      }
    });

    return res.status(200).json({
      success: true,
      message: "University associated successfully",
      user
    });
  } catch (error) {
    console.error("Associate university error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to associate university",
      error: error.message
    });
  }
};

const getAssociatedUniversity = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: {
        id: req.user.id
      },
      select: {
        universityRecord: {
          select: {
            id: true,
            name: true,
            code: true,
            country: true,
            state: true,
            city: true,
            website: true,
            logo: true
          }
        }
      }
    });

    if (!user || !user.universityRecord) {
      return res.status(404).json({
        success: false,
        message: "No university associated with this student"
      });
    }

    return res.status(200).json({
      success: true,
      university: user.universityRecord
    });
  } catch (error) {
    console.error("Get associated university error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve associated university",
      error: error.message
    });
  }
};

module.exports = {
  associateUniversity,
  getAssociatedUniversity
};
