
const express = require("express");
const protect = require("../middleware/auth");

const {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  toggleLike
} = require("../controllers/ProjectController");

const router = express.Router();

router.get("/", getProjects);

router.use(protect);

router.post("/", createProject);
router.get("/:projectId", getProjectById);
router.put("/:projectId", updateProject);
router.delete("/:projectId", deleteProject);
router.post("/:projectId/like", toggleLike);

module.exports = router;
