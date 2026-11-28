
const User = require("../models/User");
const Connection = require("../models/Connection");

const publicFields = [
  "name",
  "university",
  "course",
  "year",
  "skills",
  "interests",
  "profilePicture",
  "bio"
].join(" ");

const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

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

    const currentUserId = req.user?._id;

    if (!currentUserId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    const currentUserIdString = currentUserId.toString();

    const currentPage = Math.max(parseInt(page, 10) || 1, 1);
    const pageLimit = Math.min(
      Math.max(parseInt(limit, 10) || 12, 1),
      50
    );

    const filter = {
      _id: { $ne: currentUserId },
      role: "student",
      isActive: { $ne: false }
    };

    if (search.trim()) {
      const pattern = new RegExp(escapeRegex(search.trim()), "i");

      filter.$or = [
        { name: pattern },
        { university: pattern },
        { course: pattern },
        { skills: pattern },
        { interests: pattern }
      ];
    }

    if (university.trim()) {
      filter.university = new RegExp(
        escapeRegex(university.trim()),
        "i"
      );
    }

    if (course.trim()) {
      filter.course = new RegExp(
        escapeRegex(course.trim()),
        "i"
      );
    }

    if (skill.trim()) {
      filter.skills = new RegExp(
        escapeRegex(skill.trim()),
        "i"
      );
    }

    if (interest.trim()) {
      filter.interests = new RegExp(
        escapeRegex(interest.trim()),
        "i"
      );
    }

    const [students, total] = await Promise.all([
      User.find(filter)
        .select(publicFields)
        .sort({ createdAt: -1 })
        .skip((currentPage - 1) * pageLimit)
        .limit(pageLimit),

      User.countDocuments(filter)
    ]);

    const studentIds = students.map(student => student._id);

    const connections = await Connection.find({
      $or: [
        {
          requester: currentUserId,
          recipient: { $in: studentIds }
        },
        {
          recipient: currentUserId,
          requester: { $in: studentIds }
        }
      ]
    }).select("requester recipient status");

    const connectionMap = new Map();

    connections.forEach(connection => {
      const requesterId = connection.requester.toString();
      const recipientId = connection.recipient.toString();

      const otherId =
        requesterId === currentUserIdString
          ? recipientId
          : requesterId;

      connectionMap.set(otherId, {
        status: connection.status,
        direction:
          requesterId === currentUserIdString
            ? "sent"
            : "received"
      });
    });

    const results = students
      .filter(
        student =>
          student._id.toString() !== currentUserIdString
      )
      .map(student => ({
        ...student.toObject(),
        connection:
          connectionMap.get(student._id.toString()) || null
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
