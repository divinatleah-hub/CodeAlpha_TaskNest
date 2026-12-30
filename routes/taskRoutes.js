
const express = require("express");
const router = express.Router();

const {
    createTask,
    getTasks,
    updateTask,
    deleteTask
} = require("../controllers/taskController");

const verifyToken = require("../middleware/authMiddleware");

// All task routes require login
router.post("/", verifyToken, createTask);
router.get("/project/:projectId", verifyToken, getTasks);
router.put("/:id", verifyToken, updateTask);
router.delete("/:id", verifyToken, deleteTask);

module.exports = router;
