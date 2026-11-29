
const { prisma } = require("../config/prisma");
const crypto = require("crypto");

const getUserId = (req) => req.user?.id;

const isAdmin = (req) => req.user?.role === "admin";

const isValidId = (id) =>
  typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);

const sendError = (res, status, message) => {
  return res.status(status).json({
    success: false,
    message
  });
};

const canManageEvent = (event, req) => {
  return isAdmin(req) || event.organizerId === getUserId(req);
};

const eventInclude = {
  organizer: {
    select: {
      id: true,
      name: true,
      username: true,
      profileImage: true,
      university: true
    }
  },
  universityRecord: {
    select: {
      id: true,
      name: true
    }
  },
  registrations: {
    include: {
      user: {
        select: {
          id: true,
          name: true,
          username: true,
          profileImage: true,
          email: true,
          university: true,
          course: true
        }
      }
    },
    orderBy: {
      registeredAt: "desc"
    }
  }
};

const formatEvent = (event) => {
  if (!event) return event;

  return {
    ...event,
    registrations: event.registrations?.map(registration => ({
      user: registration.user,
      registeredAt: registration.registeredAt
    })) || []
  };
};

exports.createEvent = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return sendError(res, 403, "Only administrators can create events.");
    }

    const {
      title,
      description,
      category,
      bannerImage,
      startDate,
      endDate,
      venue,
      mode,
      meetingLink,
      university,
      universityId,
      capacity,
      registrationDeadline,
      tags,
      status
    } = req.body;

    if (
      !title ||
      !description ||
      !category ||
      !startDate ||
      !endDate ||
      !venue
    ) {
      return sendError(
        res,
        400,
        "Please provide all required event details."
      );
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      end <= start
    ) {
      return sendError(res, 400, "Please provide valid event dates.");
    }

    if (
      registrationDeadline &&
      new Date(registrationDeadline) > start
    ) {
      return sendError(
        res,
        400,
        "Registration deadline cannot be after the event start date."
      );
    }

    if (registrationDeadline && Number.isNaN(new Date(registrationDeadline).getTime())) {
      return sendError(res, 400, "Invalid registration deadline.");
    }

    if (universityId && !isValidId(universityId)) {
      return sendError(res, 400, "Invalid university ID.");
    }

    if (
      capacity !== undefined &&
      (!Number.isInteger(Number(capacity)) || Number(capacity) < 1)
    ) {
      return sendError(
        res,
        400,
        "Capacity must be a positive whole number."
      );
    }

    if (universityId) {
      const universityExists = await prisma.university.findUnique({
        where: { id: universityId }
      });

      if (!universityExists) {
        return sendError(res, 400, "University not found.");
      }
    }

    const event = await prisma.event.create({
      data: {
        id: crypto.randomBytes(12).toString("hex"),
        title,
        description,
        category,
        bannerImage: bannerImage || null,
        startDate: start,
        endDate: end,
        venue,
        mode: mode || "Offline",
        meetingLink: meetingLink || null,
        university: university || null,
        universityId: universityId || null,
        organizerId: getUserId(req),
        organizerName: req.user.name,
        capacity: capacity === undefined ? 100 : Number(capacity),
        registrationDeadline: registrationDeadline
          ? new Date(registrationDeadline)
          : null,
        tags: Array.isArray(tags) ? tags : [],
        status: status === "Draft" ? "Draft" : "Published"
      },
      include: eventInclude
    });

    return res.status(201).json({
      success: true,
      message: "Event created successfully.",
      event: formatEvent(event)
    });
  } catch (error) {
    console.error("Create event error:", error);
    return sendError(res, 500, error.message);
  }
};

exports.getEvents = async (req, res) => {
  try {
    const {
      search,
      category,
      university,
      mode,
      status = "Published",
      page = 1,
      limit = 12,
      upcoming
    } = req.query;

    const pageNumber = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.min(
      50,
      Math.max(1, parseInt(limit, 10) || 12)
    );

    const where = {};

    if (status !== "all") {
      where.status = status;
    }

    if (!isAdmin(req)) {
      where.status = "Published";
    }

    if (category && category !== "all") {
      where.category = category;
    }

    if (mode && mode !== "all") {
      where.mode = mode;
    }

    if (university) {
      where.university = {
        contains: university,
        mode: "insensitive"
      };
    }

    if (search) {
      where.AND = [
        ...(where.AND || []),
        {
          OR: [
            { title: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } },
            { venue: { contains: search, mode: "insensitive" } },
            { university: { contains: search, mode: "insensitive" } },
            { tags: { has: search } }
          ]
        }
      ];
    }

    if (upcoming === "true") {
      where.startDate = {
        gte: new Date()
      };
    }

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        include: {
          organizer: {
            select: {
              id: true,
              name: true,
              username: true,
              profileImage: true,
              university: true
            }
          },
          universityRecord: {
            select: {
              id: true,
              name: true
            }
          },
          _count: {
            select: {
              registrations: true
            }
          }
        },
        orderBy: {
          startDate: "asc"
        },
        skip: (pageNumber - 1) * pageSize,
        take: pageSize
      }),

      prisma.event.count({ where })
    ]);

    return res.status(200).json({
      success: true,
      total,
      page: pageNumber,
      pages: Math.ceil(total / pageSize),
      events: events.map(event => ({
        ...event,
        registrationCount: event._count.registrations,
        _count: undefined
      }))
    });
  } catch (error) {
    console.error("Get events error:", error);
    return sendError(res, 500, error.message);
  }
};

exports.getEventById = async (req, res) => {
  try {
    const { eventId } = req.params;

    if (!isValidId(eventId)) {
      return sendError(res, 400, "Invalid event ID.");
    }

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: eventInclude
    });

    if (!event) {
      return sendError(res, 404, "Event not found.");
    }

    if (event.status !== "Published" && !canManageEvent(event, req)) {
      return sendError(res, 404, "Event not found.");
    }

    return res.status(200).json({
      success: true,
      event: formatEvent(event)
    });
  } catch (error) {
    console.error("Get event error:", error);
    return sendError(res, 500, error.message);
  }
};

exports.updateEvent = async (req, res) => {
  try {
    const { eventId } = req.params;

    if (!isValidId(eventId)) {
      return sendError(res, 400, "Invalid event ID.");
    }

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        _count: {
          select: {
            registrations: true
          }
        }
      }
    });

    if (!event) {
      return sendError(res, 404, "Event not found.");
    }

    if (!canManageEvent(event, req)) {
      return sendError(
        res,
        403,
        "You are not authorized to update this event."
      );
    }

    const allowedFields = [
      "title",
      "description",
      "category",
      "bannerImage",
      "startDate",
      "endDate",
      "venue",
      "mode",
      "meetingLink",
      "university",
      "universityId",
      "capacity",
      "registrationDeadline",
      "tags",
      "status"
    ];

    const updateData = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }

    if (updateData.universityId && !isValidId(updateData.universityId)) {
      return sendError(res, 400, "Invalid university ID.");
    }

    if (updateData.universityId) {
      const universityExists = await prisma.university.findUnique({
        where: { id: updateData.universityId }
      });

      if (!universityExists) {
        return sendError(res, 400, "University not found.");
      }
    }

    const capacity = updateData.capacity === undefined
      ? event.capacity
      : Number(updateData.capacity);

    if (!Number.isInteger(capacity) || capacity < 1) {
      return sendError(
        res,
        400,
        "Capacity must be a positive whole number."
      );
    }

    if (capacity < event._count.registrations) {
      return sendError(
        res,
        400,
        "Capacity cannot be less than the existing registration count."
      );
    }

    const start = updateData.startDate !== undefined
      ? new Date(updateData.startDate)
      : event.startDate;

    const end = updateData.endDate !== undefined
      ? new Date(updateData.endDate)
      : event.endDate;

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      end <= start
    ) {
      return sendError(res, 400, "Please provide valid event dates.");
    }

    const deadline = updateData.registrationDeadline !== undefined
      ? updateData.registrationDeadline
        ? new Date(updateData.registrationDeadline)
        : null
      : event.registrationDeadline;

    if (deadline && Number.isNaN(deadline.getTime())) {
      return sendError(res, 400, "Invalid registration deadline.");
    }

    if (deadline && deadline > start) {
      return sendError(
        res,
        400,
        "Registration deadline cannot be after the event start date."
      );
    }

    if (updateData.capacity !== undefined) {
      updateData.capacity = capacity;
    }

    if (updateData.startDate !== undefined) {
      updateData.startDate = start;
    }

    if (updateData.endDate !== undefined) {
      updateData.endDate = end;
    }

    if (updateData.registrationDeadline !== undefined) {
      updateData.registrationDeadline = deadline;
    }

    const updatedEvent = await prisma.event.update({
      where: { id: eventId },
      data: updateData,
      include: eventInclude
    });

    return res.status(200).json({
      success: true,
      message: "Event updated successfully.",
      event: formatEvent(updatedEvent)
    });
  } catch (error) {
    console.error("Update event error:", error);
    return sendError(res, 500, error.message);
  }
};

exports.deleteEvent = async (req, res) => {
  try {
    const { eventId } = req.params;

    if (!isValidId(eventId)) {
      return sendError(res, 400, "Invalid event ID.");
    }

    const event = await prisma.event.findUnique({
      where: { id: eventId }
    });

    if (!event) {
      return sendError(res, 404, "Event not found.");
    }

    if (!canManageEvent(event, req)) {
      return sendError(
        res,
        403,
        "You are not authorized to delete this event."
      );
    }

    await prisma.event.delete({
      where: { id: eventId }
    });

    return res.status(200).json({
      success: true,
      message: "Event deleted successfully."
    });
  } catch (error) {
    console.error("Delete event error:", error);
    return sendError(res, 500, error.message);
  }
};

exports.registerForEvent = async (req, res) => {
  try {
    const { eventId } = req.params;
    const userId = getUserId(req);

    if (!isValidId(eventId)) {
      return sendError(res, 400, "Invalid event ID.");
    }

    const now = new Date();

    try {
      const registration = await prisma.$transaction(
        async (tx) => {
          const event = await tx.event.findUnique({
            where: { id: eventId },
            include: {
              _count: {
                select: {
                  registrations: true
                }
              }
            }
          });

          if (!event) {
            return { error: "NOT_FOUND" };
          }

          if (event.status !== "Published") {
            return { error: "NOT_PUBLISHED" };
          }

          if (event.startDate <= now) {
            return { error: "STARTED" };
          }

          if (
            event.registrationDeadline &&
            event.registrationDeadline < now
          ) {
            return { error: "DEADLINE_PASSED" };
          }

          const existing = await tx.eventRegistration.findUnique({
            where: {
              eventId_userId: {
                eventId,
                userId
              }
            }
          });

          if (existing) {
            return { error: "ALREADY_REGISTERED" };
          }

          if (event._count.registrations >= event.capacity) {
            return { error: "FULL" };
          }

          await tx.eventRegistration.create({
            data: {
              id: crypto.randomBytes(12).toString("hex"),
              eventId,
              userId
            }
          });

          const registrationCount = await tx.eventRegistration.count({
            where: { eventId }
          });

          return { registrationCount };
        },
        {
          isolationLevel: "Serializable"
        }
      );

      if (registration.error) {
        const errors = {
          NOT_FOUND: [404, "Event not found."],
          NOT_PUBLISHED: [400, "This event is not open for registration."],
          STARTED: [400, "This event has already started."],
          DEADLINE_PASSED: [400, "The registration deadline has passed."],
          ALREADY_REGISTERED: [409, "You are already registered for this event."],
          FULL: [400, "This event has reached its registration capacity."]
        };

        const [status, message] = errors[registration.error];
        return sendError(res, status, message);
      }

      return res.status(200).json({
        success: true,
        message: "You have successfully registered for this event.",
        registrationCount: registration.registrationCount
      });
    } catch (transactionError) {
      if (transactionError.code === "P2002") {
        return sendError(
          res,
          409,
          "You are already registered for this event."
        );
      }

      if (transactionError.code === "P2034") {
        return sendError(
          res,
          409,
          "Registration could not be completed. Please try again."
        );
      }

      throw transactionError;
    }
  } catch (error) {
    console.error("Register for event error:", error);
    return sendError(res, 500, error.message);
  }
};

exports.cancelRegistration = async (req, res) => {
  try {
    const { eventId } = req.params;

    if (!isValidId(eventId)) {
      return sendError(res, 400, "Invalid event ID.");
    }

    const event = await prisma.event.findUnique({
      where: { id: eventId }
    });

    if (!event || event.startDate <= new Date()) {
      return sendError(
        res,
        404,
        "Event not found, registration not found, or cancellation is closed."
      );
    }

    const registration = await prisma.eventRegistration.findUnique({
      where: {
        eventId_userId: {
          eventId,
          userId: getUserId(req)
        }
      }
    });

    if (!registration) {
      return sendError(
        res,
        404,
        "Event not found, registration not found, or cancellation is closed."
      );
    }

    await prisma.eventRegistration.delete({
      where: {
        eventId_userId: {
          eventId,
          userId: getUserId(req)
        }
      }
    });

    const registrationCount = await prisma.eventRegistration.count({
      where: { eventId }
    });

    return res.status(200).json({
      success: true,
      message: "Your registration has been cancelled.",
      registrationCount
    });
  } catch (error) {
    console.error("Cancel registration error:", error);
    return sendError(res, 500, error.message);
  }
};

exports.getMyRegistrations = async (req, res) => {
  try {
    const registrations = await prisma.eventRegistration.findMany({
      where: {
        userId: getUserId(req)
      },
      include: {
        event: {
          include: {
            organizer: {
              select: {
                id: true,
                name: true,
                username: true,
                profileImage: true
              }
            },
            universityRecord: {
              select: {
                id: true,
                name: true
              }
            },
            registrations: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    username: true,
                    profileImage: true
                  }
                }
              }
            }
          }
        }
      },
      orderBy: {
        event: {
          startDate: "asc"
        }
      }
    });

    const events = registrations.map(registration =>
      formatEvent(registration.event)
    );

    return res.status(200).json({
      success: true,
      total: events.length,
      events
    });
  } catch (error) {
    console.error("Get my registrations error:", error);
    return sendError(res, 500, error.message);
  }
};

exports.getMyEvents = async (req, res) => {
  try {
    const events = await prisma.event.findMany({
      where: {
        organizerId: getUserId(req)
      },
      include: {
        organizer: {
          select: {
            id: true,
            name: true,
            username: true,
            profileImage: true
          }
        },
        universityRecord: {
          select: {
            id: true,
            name: true
          }
        },
        _count: {
          select: {
            registrations: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    return res.status(200).json({
      success: true,
      total: events.length,
      events: events.map(event => ({
        ...event,
        registrationCount: event._count.registrations,
        _count: undefined
      }))
    });
  } catch (error) {
    console.error("Get my events error:", error);
    return sendError(res, 500, error.message);
  }
};

exports.getEventAttendees = async (req, res) => {
  try {
    const { eventId } = req.params;

    if (!isValidId(eventId)) {
      return sendError(res, 400, "Invalid event ID.");
    }

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        registrations: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                username: true,
                email: true,
                profileImage: true,
                university: true,
                course: true
              }
            }
          },
          orderBy: {
            registeredAt: "desc"
          }
        }
      }
    });

    if (!event) {
      return sendError(res, 404, "Event not found.");
    }

    if (!canManageEvent(event, req)) {
      return sendError(
        res,
        403,
        "You are not authorized to view attendees."
      );
    }

    return res.status(200).json({
      success: true,
      total: event.registrations.length,
      attendees: event.registrations
    });
  } catch (error) {
    console.error("Get event attendees error:", error);
    return sendError(res, 500, error.message);
  }
};
