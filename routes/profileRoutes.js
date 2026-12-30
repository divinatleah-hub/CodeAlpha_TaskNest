
const express = require("express");
const router = express.Router();

const {
    getProfile,
    updateProfile
} = require("../controllers/profileController");

const verifyToken = require("../middleware/authMiddleware");

// Get Profile
router.get("/", verifyToken, getProfile);

// Update Profile
router.put("/", verifyToken, updateProfile);

module.exports = router;
