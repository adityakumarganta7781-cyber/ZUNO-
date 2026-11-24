
const mongoose = require("mongoose");
const Project = require("../models/Project");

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

    const filter = {
      isPublished: true
    };

    if (search) {
      filter.$text = { $search: search };
    }

    if (category) {
      filter.category = new RegExp(category, "i");
    }

    if (domain) {
      filter.domain = new RegExp(domain, "i");
    }

    if (status) {
      filter.status = status;
    }

    if (difficulty) {
      filter.difficulty = difficulty;
    }

    const currentPage = Math.max(1, Number(page) || 1);
    const pageLimit = Math.min(50, Math.max(1, Number(limit) || 12));

    const [projects, total] = await Promise.all([
      Project.find(filter)
        .populate("owner", "name profileImage university")
        .populate("teamMembers", "name profileImage")
        .sort({ createdAt: -1 })
        .skip((currentPage - 1) * pageLimit)
        .limit(pageLimit),
      Project.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      projects,
      pagination: {
        total,
        page: currentPage,
        limit: pageLimit,
        totalPages: Math.ceil(total / pageLimit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch projects"
    });
  }
};

const getProjectById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID"
      });
    }

    const project = await Project.findById(req.params.projectId)
      .populate("owner", "name profileImage university")
      .populate("teamMembers", "name profileImage");

    if (!project || !project.isPublished) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    res.status(200).json({
      success: true,
      project
    });
  } catch (error) {
    res.status(500).json({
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

    if (!title?.trim() || !description?.trim() || !category?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Title, description and category are required"
      });
    }

    const project = await Project.create({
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
      owner: req.user._id,
      teamMembers: [req.user._id]
    });

    await project.populate("owner", "name profileImage university");

    res.status(201).json({
      success: true,
      message: "Project created successfully",
      project
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to create project"
    });
  }
};

const updateProject = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID"
      });
    }

    const project = await Project.findById(req.params.projectId);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    if (
      project.owner.toString() !== req.user._id.toString() &&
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

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        project[field] = req.body[field];
      }
    });

    await project.save();
    await project.populate("owner", "name profileImage university");

    res.status(200).json({
      success: true,
      message: "Project updated successfully",
      project
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to update project"
    });
  }
};

const deleteProject = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID"
      });
    }

    const project = await Project.findById(req.params.projectId);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    if (
      project.owner.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this project"
      });
    }

    await project.deleteOne();

    res.status(200).json({
      success: true,
      message: "Project deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to delete project"
    });
  }
};

const toggleLike = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID"
      });
    }

    const project = await Project.findById(req.params.projectId);

    if (!project || !project.isPublished) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    const userId = req.user._id;
    const alreadyLiked = project.likes.some(
      id => id.toString() === userId.toString()
    );

    if (alreadyLiked) {
      project.likes.pull(userId);
    } else {
      project.likes.addToSet(userId);
    }

    await project.save();

    res.status(200).json({
      success: true,
      liked: !alreadyLiked,
      likesCount: project.likes.length
    });
  } catch (error) {
    res.status(500).json({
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
