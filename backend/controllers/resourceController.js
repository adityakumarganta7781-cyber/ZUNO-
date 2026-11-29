
const crypto = require("crypto");
const { prisma } = require("../config/prisma");

const isValidId = (id) =>
  typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);

const allowedTypes = [
  "notes",
  "ebook",
  "video",
  "article",
  "presentation",
  "question-paper",
  "other"
];

const resourceInclude = {
  uploadedBy: {
    select: {
      id: true,
      name: true,
      profileImage: true,
      university: true
    }
  }
};

const getResources = async (req, res) => {
  try {
    const {
      search = "",
      category = "",
      subject = "",
      resourceType = "",
      page = 1,
      limit = 12
    } = req.query;

    const currentPage = Math.max(parseInt(page, 10) || 1, 1);
    const pageLimit = Math.min(
      Math.max(parseInt(limit, 10) || 12, 1),
      50
    );

    const where = {
      isPublished: true
    };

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
        },
        {
          category: {
            contains: search.trim(),
            mode: "insensitive"
          }
        }
      ];
    }

    if (category.trim()) {
      where.category = {
        contains: category.trim(),
        mode: "insensitive"
      };
    }

    if (subject.trim()) {
      where.subject = {
        contains: subject.trim(),
        mode: "insensitive"
      };
    }

    if (resourceType.trim()) {
      where.resourceType = resourceType;
    }

    const [resources, total] = await Promise.all([
      prisma.resource.findMany({
        where,
        include: resourceInclude,
        orderBy: {
          createdAt: "desc"
        },
        skip: (currentPage - 1) * pageLimit,
        take: pageLimit
      }),
      prisma.resource.count({ where })
    ]);

    return res.status(200).json({
      success: true,
      resources,
      pagination: {
        total,
        page: currentPage,
        limit: pageLimit,
        totalPages: Math.ceil(total / pageLimit)
      }
    });
  } catch (error) {
    console.error("Get resources error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch resources"
    });
  }
};

const getResourceById = async (req, res) => {
  try {
    const { resourceId } = req.params;

    if (!isValidId(resourceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid resource ID"
      });
    }

    const resource = await prisma.resource.findFirst({
      where: {
        id: resourceId,
        isPublished: true
      },
      include: resourceInclude
    });

    if (!resource) {
      return res.status(404).json({
        success: false,
        message: "Resource not found"
      });
    }

    return res.status(200).json({
      success: true,
      resource
    });
  } catch (error) {
    console.error("Get resource error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch resource details"
    });
  }
};

const createResource = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      subject,
      tags,
      resourceType,
      resourceUrl
    } = req.body;

    if (
      !title?.trim() ||
      !description?.trim() ||
      !category?.trim() ||
      !resourceUrl?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Title, description, category and resource URL are required"
      });
    }

    if (title.trim().length > 150 || description.trim().length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Title or description exceeds the allowed length"
      });
    }

    let parsedUrl;

    try {
      parsedUrl = new URL(resourceUrl.trim());
    } catch {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid resource URL"
      });
    }

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      return res.status(400).json({
        success: false,
        message: "Only HTTP and HTTPS resource URLs are allowed"
      });
    }

    const selectedType = resourceType || "other";

    if (!allowedTypes.includes(selectedType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid resource type"
      });
    }

    const resource = await prisma.resource.create({
      data: {
        id: crypto.randomBytes(12).toString("hex"),
        title: title.trim(),
        description: description.trim(),
        category: category.trim(),
        subject: subject?.trim() || "",
        tags: Array.isArray(tags)
          ? tags
              .filter(tag => typeof tag === "string")
              .map(tag => tag.trim())
              .filter(Boolean)
          : [],
        resourceType: selectedType,
        resourceUrl: parsedUrl.toString(),
        uploadedById: req.user.id
      },
      include: resourceInclude
    });

    return res.status(201).json({
      success: true,
      message: "Resource published successfully",
      resource
    });
  } catch (error) {
    console.error("Create resource error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to publish resource"
    });
  }
};

const updateResource = async (req, res) => {
  try {
    const { resourceId } = req.params;

    if (!isValidId(resourceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid resource ID"
      });
    }

    const resource = await prisma.resource.findUnique({
      where: {
        id: resourceId
      }
    });

    if (!resource) {
      return res.status(404).json({
        success: false,
        message: "Resource not found"
      });
    }

    if (
      resource.uploadedById !== req.user.id &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this resource"
      });
    }

    const allowedFields = [
      "title",
      "description",
      "category",
      "subject",
      "tags",
      "resourceType",
      "resourceUrl",
      "isPublished"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (updates.title !== undefined) {
      if (
        typeof updates.title !== "string" ||
        !updates.title.trim() ||
        updates.title.trim().length > 150
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid resource title"
        });
      }

      updates.title = updates.title.trim();
    }

    if (updates.description !== undefined) {
      if (
        typeof updates.description !== "string" ||
        updates.description.trim().length > 2000
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid resource description"
        });
      }

      updates.description = updates.description.trim();
    }

    if (updates.category !== undefined) {
      if (typeof updates.category !== "string" || !updates.category.trim()) {
        return res.status(400).json({
          success: false,
          message: "Invalid resource category"
        });
      }

      updates.category = updates.category.trim();
    }

    if (updates.subject !== undefined && updates.subject !== null) {
      updates.subject = updates.subject.trim();
    }

    if (updates.tags !== undefined) {
      if (!Array.isArray(updates.tags)) {
        return res.status(400).json({
          success: false,
          message: "Tags must be an array"
        });
      }

      updates.tags = updates.tags
        .filter(tag => typeof tag === "string")
        .map(tag => tag.trim())
        .filter(Boolean);
    }

    if (
      updates.resourceType !== undefined &&
      !allowedTypes.includes(updates.resourceType)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid resource type"
      });
    }

    if (updates.resourceUrl !== undefined) {
      let parsedUrl;

      try {
        parsedUrl = new URL(updates.resourceUrl);
      } catch {
        return res.status(400).json({
          success: false,
          message: "Invalid resource URL"
        });
      }

      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        return res.status(400).json({
          success: false,
          message: "Only HTTP and HTTPS URLs are allowed"
        });
      }

      updates.resourceUrl = parsedUrl.toString();
    }

    const updatedResource = await prisma.resource.update({
      where: {
        id: resourceId
      },
      data: updates,
      include: resourceInclude
    });

    return res.status(200).json({
      success: true,
      message: "Resource updated successfully",
      resource: updatedResource
    });
  } catch (error) {
    console.error("Update resource error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update resource"
    });
  }
};

const deleteResource = async (req, res) => {
  try {
    const { resourceId } = req.params;

    if (!isValidId(resourceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid resource ID"
      });
    }

    const resource = await prisma.resource.findUnique({
      where: {
        id: resourceId
      }
    });

    if (!resource) {
      return res.status(404).json({
        success: false,
        message: "Resource not found"
      });
    }

    if (
      resource.uploadedById !== req.user.id &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this resource"
      });
    }

    await prisma.resource.delete({
      where: {
        id: resourceId
      }
    });

    return res.status(200).json({
      success: true,
      message: "Resource deleted successfully"
    });
  } catch (error) {
    console.error("Delete resource error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete resource"
    });
  }
};

const toggleBookmark = async (req, res) => {
  try {
    const { resourceId } = req.params;

    if (!isValidId(resourceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid resource ID"
      });
    }

    const resource = await prisma.resource.findFirst({
      where: {
        id: resourceId,
        isPublished: true
      }
    });

    if (!resource) {
      return res.status(404).json({
        success: false,
        message: "Resource not found"
      });
    }

    const existingBookmark = await prisma.resourceBookmark.findUnique({
      where: {
        resourceId_userId: {
          resourceId,
          userId: req.user.id
        }
      }
    });

    if (existingBookmark) {
      await prisma.resourceBookmark.delete({
        where: {
          id: existingBookmark.id
        }
      });
    } else {
      await prisma.resourceBookmark.create({
        data: {
          id: crypto.randomBytes(12).toString("hex"),
          resourceId,
          userId: req.user.id
        }
      });
    }

    return res.status(200).json({
      success: true,
      bookmarked: !existingBookmark,
      message: existingBookmark
        ? "Bookmark removed"
        : "Resource bookmarked successfully"
    });
  } catch (error) {
    console.error("Toggle bookmark error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update bookmark"
    });
  }
};

const getBookmarkedResources = async (req, res) => {
  try {
    const resources = await prisma.resource.findMany({
      where: {
        isPublished: true,
        bookmarks: {
          some: {
            userId: req.user.id
          }
        }
      },
      include: resourceInclude,
      orderBy: {
        updatedAt: "desc"
      }
    });

    return res.status(200).json({
      success: true,
      resources
    });
  } catch (error) {
    console.error("Get bookmarked resources error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch bookmarked resources"
    });
  }
};

const trackDownload = async (req, res) => {
  try {
    const { resourceId } = req.params;

    if (!isValidId(resourceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid resource ID"
      });
    }

    const resource = await prisma.resource.updateMany({
      where: {
        id: resourceId,
        isPublished: true
      },
      data: {
        downloads: {
          increment: 1
        }
      }
    });

    if (resource.count === 0) {
      return res.status(404).json({
        success: false,
        message: "Resource not found"
      });
    }

    const updatedResource = await prisma.resource.findUnique({
      where: {
        id: resourceId
      },
      select: {
        resourceUrl: true,
        downloads: true
      }
    });

    return res.status(200).json({
      success: true,
      message: "Download tracked",
      resourceUrl: updatedResource.resourceUrl,
      downloads: updatedResource.downloads
    });
  } catch (error) {
    console.error("Track resource download error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to track download"
    });
  }
};

const getMyResources = async (req, res) => {
  try {
    const resources = await prisma.resource.findMany({
      where: {
        uploadedById: req.user.id
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    return res.status(200).json({
      success: true,
      resources
    });
  } catch (error) {
    console.error("Get my resources error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch your resources"
    });
  }
};

module.exports = {
  getResources,
  getResourceById,
  createResource,
  updateResource,
  deleteResource,
  toggleBookmark,
  getBookmarkedResources,
  trackDownload,
  getMyResources
};
