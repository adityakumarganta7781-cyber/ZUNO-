
const { prisma } = require("../config/prisma");
const crypto = require("crypto");

const isValidId = (id) =>
  typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);

const projectInclude = {
  owner: {
    select: {
      id: true,
      name: true,
      profileImage: true,
      university: true
    }
  },
  teamMembers: {
    include: {
      user: {
        select: {
          id: true,
          name: true,
          profileImage: true
        }
      }
    }
  },
  likes: true
};

const formatProject = (project) => ({
  ...project,
  teamMembers: project.teamMembers?.map(member => member.user) || [],
  likes: project.likes?.map(like => like.userId) || []
});

const getProjects = async (req, res) => {
  try {
    const {
      search,
      category,
      domain,
      status,
      difficulty,
      page = 1,
      limit = 12
    } = req.query;

    const currentPage = Math.max(1, Number(page) || 1);
    const pageLimit = Math.min(50, Math.max(1, Number(limit) || 12));

    const where = {
      isPublished: true
    };

    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { category: { contains: search, mode: "insensitive" } },
        { domain: { contains: search, mode: "insensitive" } }
      ];
    }

    if (category) {
      where.category = {
        contains: category,
        mode: "insensitive"
      };
    }

    if (domain) {
      where.domain = {
        contains: domain,
        mode: "insensitive"
      };
    }

    if (status) {
      where.status = status;
    }

    if (difficulty) {
      where.difficulty = difficulty;
    }

    const [projects, total] = await Promise.all([
      prisma.project.findMany({
        where,
        include: projectInclude,
        orderBy: {
          createdAt: "desc"
        },
        skip: (currentPage - 1) * pageLimit,
        take: pageLimit
      }),

      prisma.project.count({ where })
    ]);

    return res.status(200).json({
      success: true,
      projects: projects.map(formatProject),
      pagination: {
        total,
        page: currentPage,
        limit: pageLimit,
        totalPages: Math.ceil(total / pageLimit)
      }
    });
  } catch (error) {
    console.error("Get projects error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch projects"
    });
  }
};

const getProjectById = async (req, res) => {
  try {
    const { projectId } = req.params;

    if (!isValidId(projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID"
      });
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: projectInclude
    });

    if (!project || !project.isPublished) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    return res.status(200).json({
      success: true,
      project: formatProject(project)
    });
  } catch (error) {
    console.error("Get project error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch project"
    });
  }
};

const createProject = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      domain,
      technologies,
      skills,
      status,
      difficulty,
      teamSize,
      lookingForMembers,
      imageUrl,
      repositoryUrl,
      liveUrl
    } = req.body;

    if (
      typeof title !== "string" ||
      typeof description !== "string" ||
      typeof category !== "string" ||
      !title.trim() ||
      !description.trim() ||
      !category.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Title, description and category are required"
      });
    }

    const project = await prisma.project.create({
      data: {
        id: crypto.randomBytes(12).toString("hex"),
        title: title.trim(),
        description: description.trim(),
        category: category.trim(),
        domain: domain?.trim() || "",
        technologies: Array.isArray(technologies) ? technologies : [],
        skills: Array.isArray(skills) ? skills : [],
        status: status || "Planning",
        difficulty: difficulty || "Beginner",
        teamSize: Math.max(1, Number(teamSize) || 1),
        lookingForMembers: Boolean(lookingForMembers),
        imageUrl: imageUrl?.trim() || "",
        repositoryUrl: repositoryUrl?.trim() || "",
        liveUrl: liveUrl?.trim() || "",
        ownerId: req.user.id,
        teamMembers: {
          create: {
            id: crypto.randomBytes(12).toString("hex"),
            userId: req.user.id
          }
        }
      },
      include: projectInclude
    });

    return res.status(201).json({
      success: true,
      message: "Project created successfully",
      project: formatProject(project)
    });
  } catch (error) {
    console.error("Create project error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create project"
    });
  }
};

const updateProject = async (req, res) => {
  try {
    const { projectId } = req.params;

    if (!isValidId(projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID"
      });
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId }
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    if (
      project.ownerId !== req.user.id &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this project"
      });
    }

    const allowedFields = [
      "title",
      "description",
      "category",
      "domain",
      "technologies",
      "skills",
      "status",
      "difficulty",
      "teamSize",
      "lookingForMembers",
      "imageUrl",
      "repositoryUrl",
      "liveUrl",
      "isPublished"
    ];

    const updateData = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }

    if (updateData.title !== undefined) {
      if (
        typeof updateData.title !== "string" ||
        !updateData.title.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid project title"
        });
      }
      updateData.title = updateData.title.trim();
    }

    if (updateData.description !== undefined) {
      if (typeof updateData.description !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid project description"
        });
      }
      updateData.description = updateData.description.trim();
    }

    if (updateData.category !== undefined) {
      if (typeof updateData.category !== "string" || !updateData.category.trim()) {
        return res.status(400).json({
          success: false,
          message: "Invalid project category"
        });
      }
      updateData.category = updateData.category.trim();
    }

    if (
      updateData.technologies !== undefined &&
      (!Array.isArray(updateData.technologies) ||
        !updateData.technologies.every(item => typeof item === "string"))
    ) {
      return res.status(400).json({
        success: false,
        message: "Technologies must be an array of text values"
      });
    }

    if (
      updateData.skills !== undefined &&
      (!Array.isArray(updateData.skills) ||
        !updateData.skills.every(item => typeof item === "string"))
    ) {
      return res.status(400).json({
        success: false,
        message: "Skills must be an array of text values"
      });
    }

    if (updateData.teamSize !== undefined) {
      updateData.teamSize = Math.max(1, Number(updateData.teamSize) || 1);
    }

    if (updateData.domain !== undefined && typeof updateData.domain === "string") {
      updateData.domain = updateData.domain.trim();
    }

    for (const field of ["imageUrl", "repositoryUrl", "liveUrl"]) {
      if (updateData[field] !== undefined && typeof updateData[field] === "string") {
        updateData[field] = updateData[field].trim();
      }
    }

    const updatedProject = await prisma.project.update({
      where: { id: projectId },
      data: updateData,
      include: projectInclude
    });

    return res.status(200).json({
      success: true,
      message: "Project updated successfully",
      project: formatProject(updatedProject)
    });
  } catch (error) {
    console.error("Update project error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update project"
    });
  }
};

const deleteProject = async (req, res) => {
  try {
    const { projectId } = req.params;

    if (!isValidId(projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID"
      });
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId }
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    if (
      project.ownerId !== req.user.id &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this project"
      });
    }

    await prisma.project.delete({
      where: { id: projectId }
    });

    return res.status(200).json({
      success: true,
      message: "Project deleted successfully"
    });
  } catch (error) {
    console.error("Delete project error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete project"
    });
  }
};

const toggleLike = async (req, res) => {
  try {
    const { projectId } = req.params;

    if (!isValidId(projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID"
      });
    }

    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        isPublished: true
      }
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    const existingLike = await prisma.projectLike.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId: req.user.id
        }
      }
    });

    let liked;

    if (existingLike) {
      await prisma.projectLike.delete({
        where: {
          projectId_userId: {
            projectId,
            userId: req.user.id
          }
        }
      });

      liked = false;
    } else {
      await prisma.projectLike.create({
        data: {
          id: crypto.randomBytes(12).toString("hex"),
          projectId,
          userId: req.user.id
        }
      });

      liked = true;
    }

    const likesCount = await prisma.projectLike.count({
      where: { projectId }
    });

    return res.status(200).json({
      success: true,
      liked,
      likesCount
    });
  } catch (error) {
    console.error("Toggle project like error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update project like"
    });
  }
};

module.exports = {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  toggleLike
};
