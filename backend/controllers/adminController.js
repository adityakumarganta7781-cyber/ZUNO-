
const { prisma } = require("../config/prisma");

exports.getDashboardStats = async (req, res) => {
  try {
    const [
      totalStudents,
      totalAdmins,
      totalUniversities,
      activeStudents,
      inactiveStudents,
      recentUsers
    ] = await Promise.all([
      prisma.user.count({
        where: { role: "student" }
      }),

      prisma.user.count({
        where: { role: "admin" }
      }),

      prisma.university.count({
        where: { isActive: true }
      }),

      prisma.user.count({
        where: {
          role: "student",
          isActive: true
        }
      }),

      prisma.user.count({
        where: {
          role: "student",
          isActive: false
        }
      }),

      prisma.user.findMany({
        where: { role: "student" },
        select: {
          id: true,
          name: true,
          email: true,
          university: true,
          course: true,
          createdAt: true,
          isActive: true
        },
        orderBy: {
          createdAt: "desc"
        },
        take: 5
      })
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalStudents,
        totalAdmins,
        totalUniversities,
        activeStudents,
        inactiveStudents
      },
      recentUsers
    });
  } catch (error) {
    console.error("Admin dashboard statistics error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load dashboard statistics"
    });
  }
};

exports.getAllStudents = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 10, 1),
      100
    );

    const search = String(req.query.search || "").trim();
    const status = req.query.status;

    const filters = [
      { role: "student" }
    ];

    if (search) {
      filters.push({
        OR: [
          {
            name: {
              contains: search,
              mode: "insensitive"
            }
          },
          {
            email: {
              contains: search,
              mode: "insensitive"
            }
          },
          {
            university: {
              contains: search,
              mode: "insensitive"
            }
          },
          {
            course: {
              contains: search,
              mode: "insensitive"
            }
          }
        ]
      });
    }

    if (status === "active") {
      filters.push({ isActive: true });
    } else if (status === "inactive") {
      filters.push({ isActive: false });
    }

    const where = {
      AND: filters
    };

    const [students, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          username: true,
          email: true,
          phone: true,
          university: true,
          universityId: true,
          course: true,
          year: true,
          bio: true,
          skills: true,
          interests: true,
          profileImage: true,
          role: true,
          isActive: true,
          createdAt: true,
          universityRecord: {
            select: {
              id: true,
              name: true,
              code: true
            }
          }
        },
        orderBy: {
          createdAt: "desc"
        },
        skip: (page - 1) * limit,
        take: limit
      }),

      prisma.user.count({ where })
    ]);

    return res.status(200).json({
      success: true,
      total,
      page,
      pages: Math.ceil(total / limit),
      students
    });
  } catch (error) {
    console.error("Get all students error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve students"
    });
  }
};

exports.updateStudentStatus = async (req, res) => {
  try {
    const { isActive } = req.body;
    const studentId = req.params.id;

    if (!/^[a-fA-F0-9]{24}$/.test(studentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID"
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false"
      });
    }

    const existingStudent = await prisma.user.findFirst({
      where: {
        id: studentId,
        role: "student"
      },
      select: {
        id: true
      }
    });

    if (!existingStudent) {
      return res.status(404).json({
        success: false,
        message: "Student not found"
      });
    }

    const student = await prisma.user.update({
      where: {
        id: studentId
      },
      data: {
        isActive
      },
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        phone: true,
        university: true,
        universityId: true,
        course: true,
        year: true,
        bio: true,
        skills: true,
        interests: true,
        profileImage: true,
        role: true,
        isActive: true,
        createdAt: true,
        universityRecord: {
          select: {
            id: true,
            name: true,
            code: true
          }
        }
      }
    });

    return res.status(200).json({
      success: true,
      message: `Student account ${isActive ? "activated" : "deactivated"} successfully`,
      student
    });
  } catch (error) {
    console.error("Update student status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update student status"
    });
  }
};
