
const db = require("../config/db");

// ================= CREATE NOTIFICATION =================

exports.createNotification = async (req, res) => {
    try {
        // Get logged-in user's ID from verified token
        const user_id = req.user.id;
        const { message } = req.body;

        if (!message || typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                message: "Notification message is required"
            });
        }

        const [result] = await db.promise().query(
            `INSERT INTO notifications (user_id, message)
             VALUES (?, ?)`,
            [user_id, message.trim()]
        );

        const notification = {
            id: result.insertId,
            user_id: Number(user_id),
            message: message.trim(),
            is_read: 0,
            created_at: new Date()
        };

        // Send real-time notification
        const io = req.app.get("io");

        if (io) {
            io.to(`user_${user_id}`).emit(
                "newNotification",
                notification
            );

            console.log(
                `Real-time notification sent to user_${user_id}`
            );
        }

        res.status(201).json({
            message: "Notification created successfully",
            notification
        });

    } catch (error) {
        console.error("Create Notification Error:", error);

        res.status(500).json({
            message: "Server error while creating notification"
        });
    }
};

// ================= GET NOTIFICATIONS =================

exports.getNotifications = async (req, res) => {
    try {
        const user_id = req.user.id;

        const [notifications] = await db.promise().query(
            `SELECT id, user_id, message, is_read, created_at
             FROM notifications
             WHERE user_id = ?
             ORDER BY created_at DESC`,
            [user_id]
        );

        res.status(200).json({ notifications });

    } catch (error) {
        console.error("Get Notifications Error:", error);

        res.status(500).json({
            message: "Server error while fetching notifications"
        });
    }
};

// ================= MARK NOTIFICATION AS READ =================

exports.markAsRead = async (req, res) => {
    try {
        const notificationId = req.params.id;
        const user_id = req.user.id;

        const [result] = await db.promise().query(
            `UPDATE notifications
             SET is_read = 1
             WHERE id = ? AND user_id = ?`,
            [notificationId, user_id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Notification not found"
            });
        }

        res.status(200).json({
            message: "Notification marked as read"
        });

    } catch (error) {
        console.error("Mark Notification Error:", error);

        res.status(500).json({
            message: "Server error while updating notification"
        });
    }
};

// ================= DELETE NOTIFICATION =================

exports.deleteNotification = async (req, res) => {
    try {
        const notificationId = req.params.id;
        const user_id = req.user.id;

        const [result] = await db.promise().query(
            `DELETE FROM notifications
             WHERE id = ? AND user_id = ?`,
            [notificationId, user_id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Notification not found"
            });
        }

        res.status(200).json({
            message: "Notification deleted successfully"
        });

    } catch (error) {
        console.error("Delete Notification Error:", error);

        res.status(500).json({
            message: "Server error while deleting notification"
        });
    }
};
