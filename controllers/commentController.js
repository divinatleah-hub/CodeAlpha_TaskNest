
const db = require("../config/db");

// ADD COMMENT
exports.addComment = async (req, res) => {
    try {
        const { task_id, comment } = req.body;
        const user_id = req.user.id;

        if (!task_id || !comment || !comment.trim()) {
            return res.status(400).json({
                message: "Task ID and comment are required"
            });
        }

        // Check task access and get task details
        const [tasks] = await db.promise().query(
            `SELECT t.id, t.title, t.project_id, u.name AS commenter_name
             FROM tasks t
             JOIN users u ON u.id = ?
             JOIN project_members pm ON t.project_id = pm.project_id
             WHERE t.id = ? AND pm.user_id = ?`,
            [user_id, task_id, user_id]
        );

        if (tasks.length === 0) {
            return res.status(403).json({
                message: "You are not allowed to comment on this task"
            });
        }

        const task = tasks[0];

        // Save comment
        const [result] = await db.promise().query(
            `INSERT INTO comments (task_id, user_id, comment)
             VALUES (?, ?, ?)`,
            [task_id, user_id, comment.trim()]
        );

        // Get other project members
        const [members] = await db.promise().query(
            `SELECT user_id
             FROM project_members
             WHERE project_id = ? AND user_id != ?`,
            [task.project_id, user_id]
        );

        // Send notification to other members
        for (const member of members) {
            try {
                const message =
                    `${task.commenter_name} added a comment on your task: ${task.title}`;

                const [notificationResult] = await db.promise().query(
                    `INSERT INTO notifications (user_id, message)
                     VALUES (?, ?)`,
                    [member.user_id, message]
                );

                // Real-time notification using Socket.IO
                const io = req.app.get("io");

                if (io) {
                    io.to(`user_${member.user_id}`).emit(
                        "newNotification",
                        {
                            id: notificationResult.insertId,
                            user_id: Number(member.user_id),
                            message: message,
                            is_read: 0,
                            created_at: new Date()
                        }
                    );
                }

            } catch (notificationError) {
                console.error(
                    "Comment Notification Error:",
                    notificationError
                );
            }
        }

        return res.status(201).json({
            message: "Comment added successfully",
            commentId: result.insertId
        });

    } catch (error) {
        console.error("Add Comment Error:", error);

        return res.status(500).json({
            message: "Server error while adding comment"
        });
    }
};


// GET COMMENTS
exports.getComments = async (req, res) => {
    try {
        const { taskId } = req.params;
        const user_id = req.user.id;

        // Check task access
        const [tasks] = await db.promise().query(
            `SELECT t.id
             FROM tasks t
             JOIN project_members pm ON t.project_id = pm.project_id
             WHERE t.id = ? AND pm.user_id = ?`,
            [taskId, user_id]
        );

        if (tasks.length === 0) {
            return res.status(403).json({
                message: "You are not allowed to view these comments"
            });
        }

        // Fetch comments
        const [comments] = await db.promise().query(
            `SELECT c.id, c.task_id, c.user_id, c.comment,
                    c.created_at, u.name AS user_name
             FROM comments c
             JOIN users u ON c.user_id = u.id
             WHERE c.task_id = ?
             ORDER BY c.created_at ASC`,
            [taskId]
        );

        return res.status(200).json({
            comments
        });

    } catch (error) {
        console.error("Get Comments Error:", error);

        return res.status(500).json({
            message: "Server error while fetching comments"
        });
    }
};
