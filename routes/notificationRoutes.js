
const express = require("express");
const router = express.Router();

const {
    createNotification,
    getNotifications,
    markAsRead,
    deleteNotification
} = require("../controllers/notificationController");

const verifyToken = require("../middleware/authMiddleware");

// Create notification
router.post("/", verifyToken, createNotification);

// Get all notifications
router.get("/", verifyToken, getNotifications);

// Mark notification as read
router.put("/:id/read", verifyToken, markAsRead);

// Delete notification
router.delete("/:id", verifyToken, deleteNotification);

module.exports = router;
