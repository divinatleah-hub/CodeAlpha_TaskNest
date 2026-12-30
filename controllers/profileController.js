
const db = require("../config/db");

// GET PROFILE
exports.getProfile = async (req, res) => {
    try {
        const userId = req.user.id;

        const [users] = await db.promise().query(
            "SELECT id, name, email FROM users WHERE id = ?",
            [userId]
        );

        if (users.length === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json({
            message: "Profile fetched successfully",
            user: users[0]
        });

    } catch (error) {
        console.error("Get Profile Error:", error);

        res.status(500).json({
            message: "Failed to fetch profile"
        });
    }
};


// UPDATE PROFILE
exports.updateProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const { name, email } = req.body;

        if (!name || !email) {
            return res.status(400).json({
                message: "Name and email are required"
            });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim();

        if (!cleanName || !cleanEmail) {
            return res.status(400).json({
                message: "Name and email cannot be empty"
            });
        }

        // Check duplicate email
        const [existingUsers] = await db.promise().query(
            "SELECT id FROM users WHERE email = ? AND id != ?",
            [cleanEmail, userId]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                message: "Email already exists"
            });
        }

        const [result] = await db.promise().query(
            "UPDATE users SET name = ?, email = ? WHERE id = ?",
            [cleanName, cleanEmail, userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json({
            message: "Profile updated successfully",
            user: {
                id: userId,
                name: cleanName,
                email: cleanEmail
            }
        });

    } catch (error) {
        console.error("Update Profile Error:", error);

        res.status(500).json({
            message: "Failed to update profile"
        });
    }
};
