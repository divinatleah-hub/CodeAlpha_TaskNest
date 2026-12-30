
const express = require("express");
const router = express.Router();

const {
    createProject,
    getProjects,
    getProjectMembers,
    updateProject,
    deleteProject
} = require("../controllers/projectController");

const verifyToken = require("../middleware/authMiddleware");

// All routes require login
router.post("/", verifyToken, createProject);
router.get("/", verifyToken, getProjects);

// Project members
router.get("/:id/members", verifyToken, getProjectMembers);

router.put("/:id", verifyToken, updateProject);
router.delete("/:id", verifyToken, deleteProject);

module.exports = router;
