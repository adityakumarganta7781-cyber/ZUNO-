
const { prisma } = require("../config/prisma");

exports.discoverStudents = async (req, res) => {
  try {
    const {
      search = "",
      university = "",
      course = "",
      skill = "",
      interest = "",
      page = 1,
      limit = 12
    } = req.query;

    const currentUserId = req.user?.id;

    if (!currentUserId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    const currentPage = Math.max(parseInt(page, 10) || 1, 1);
    const pageLimit = Math.min(
      Math.max(parseInt(limit, 10) || 12, 1),
      50
    );

    const filters = [
      { id: { not: currentUserId } },
      { role: "student" },
      { isActive: true }
    ];

    if (search.trim()) {
      const term = search.trim();

      filters.push({
        OR: [
          { name: { contains: term, mode: "insensitive" } },
          { university: { contains: term, mode: "insensitive" } },
          { course: { contains: term, mode: "insensitive" } },
          { skills: { has: term } },
          { interests: { has: term } }
        ]
      });
    }

    if (university.trim()) {
      filters.push({
        university: {
          contains: university.trim(),
          mode: "insensitive"
        }
      });
    }

    if (course.trim()) {
      filters.push({
        course: {
          contains: course.trim(),
          mode: "insensitive"
        }
      });
    }

    if (skill.trim()) {
      filters.push({
        skills: {
          has: skill.trim()
        }
      });
    }

    if (interest.trim()) {
      filters.push({
        interests: {
          has: interest.trim()
        }
      });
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
          university: true,
          course: true,
          year: true,
          skills: true,
          interests: true,
          profileImage: true,
          bio: true
        },
        orderBy: {
          createdAt: "desc"
        },
        skip: (currentPage - 1) * pageLimit,
        take: pageLimit
      }),

      prisma.user.count({ where })
    ]);

    const studentIds = students.map(student => student.id);

    const connections = studentIds.length
      ? await prisma.connection.findMany({
          where: {
            OR: [
              {
                requesterId: currentUserId,
                recipientId: { in: studentIds }
              },
              {
                recipientId: currentUserId,
                requesterId: { in: studentIds }
              }
            ]
          },
          select: {
            requesterId: true,
            recipientId: true,
            status: true
          }
        })
      : [];

    const connectionMap = new Map();

    connections.forEach(connection => {
      const otherId =
        connection.requesterId === currentUserId
          ? connection.recipientId
          : connection.requesterId;

      connectionMap.set(otherId, {
        status: connection.status,
        direction:
          connection.requesterId === currentUserId
            ? "sent"
            : "received"
      });
    });

    const results = students.map(student => ({
      ...student,
      connection: connectionMap.get(student.id) || null
    }));

    return res.status(200).json({
      success: true,
      students: results,
      pagination: {
        total,
        page: currentPage,
        limit: pageLimit,
        totalPages: Math.ceil(total / pageLimit)
      }
    });
  } catch (error) {
    console.error("Discover students error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to discover students"
    });
  }
};
