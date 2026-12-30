
const db = require("../config/db");

// ================= HELPER: CREATE AND SEND NOTIFICATION =================

const sendTaskNotification = (req, recipientId, message, callback) => {
    db.query(
        `INSERT INTO notifications (user_id, message)
         VALUES (?, ?)`,
        [recipientId, message],
        (err, result) => {
            if (err) {
                console.error("Task Notification Error:", err);
                return callback(err);
            }

            const notification = {
                id: result.insertId,
                user_id: Number(recipientId),
                message,
                is_read: 0,
                created_at: new Date()
            };

            const io = req.app.get("io");

            if (io) {
                io.to(`user_${recipientId}`).emit(
                    "newNotification",
                    notification
                );

                console.log(
                    `Task notification sent to user_${recipientId}`
                );
            }

            callback(null);
        }
    );
};

// ================= CREATE TASK =================

exports.createTask = (req, res) => {
    const {
        project_id,
        title,
        description,
        assigned_to,
        priority,
        due_date
    } = req.body;

    const userId = req.user.id;

    if (
        !project_id ||
        typeof title !== "string" ||
        !title.trim()
    ) {
        return res.status(400).json({
            message: "Project ID and task title are required"
        });
    }

    // Check project membership
    db.query(
        "SELECT id FROM project_members WHERE project_id = ? AND user_id = ?",
        [project_id, userId],
        (memberErr, members) => {
            if (memberErr) {
                return res.status(500).json({
                    message: "Database error"
                });
            }

            if (members.length === 0) {
                return res.status(403).json({
                    message: "You are not a member of this project"
                });
            }

            // Insert task
            const insertTask = () => {
                const sql = `
                    INSERT INTO tasks
                    (project_id, assigned_to, title, description, priority, due_date)
                    VALUES (?, ?, ?, ?, ?, ?)
                `;

                db.query(
                    sql,
                    [
                        project_id,
                        assigned_to || null,
                        title.trim(),
                        description || "",
                        priority || "medium",
                        due_date || null
                    ],
                    (err, result) => {
                        if (err) {
                            console.error("Create Task Error:", err);

                            return res.status(500).json({
                                message: "Failed to create task"
                            });
                        }

                        const taskId = result.insertId;

                        // Notify assigned user if it is another user
                        if (
                            assigned_to &&
                            Number(assigned_to) !== Number(userId)
                        ) {
                            const message =
                                `You have been assigned a new task: ${title.trim()}`;

                            return sendTaskNotification(
                                req,
                                assigned_to,
                                message,
                                (notificationErr) => {
                                    res.status(201).json({
                                        message: "Task created successfully!",
                                        taskId,
                                        notificationSent: !notificationErr
                                    });
                                }
                            );
                        }

                        res.status(201).json({
                            message: "Task created successfully!",
                            taskId
                        });
                    }
                );
            };

            // No assignee selected
            if (!assigned_to) {
                return insertTask();
            }

            // Check whether assigned user belongs to project
            db.query(
                `SELECT id
                 FROM project_members
                 WHERE project_id = ? AND user_id = ?`,
                [project_id, assigned_to],
                (assignErr, assignedMembers) => {
                    if (assignErr) {
                        return res.status(500).json({
                            message: "Database error"
                        });
                    }

                    if (assignedMembers.length === 0) {
                        return res.status(400).json({
                            message: "Assigned user is not a project member"
                        });
                    }

                    insertTask();
                }
            );
        }
    );
};

// ================= GET TASKS FOR A PROJECT =================

exports.getTasks = (req, res) => {
    const projectId = req.params.projectId;
    const userId = req.user.id;

    db.query(
        "SELECT id FROM project_members WHERE project_id = ? AND user_id = ?",
        [projectId, userId],
        (err, members) => {
            if (err) {
                return res.status(500).json({
                    message: "Database error"
                });
            }

            if (members.length === 0) {
                return res.status(403).json({
                    message: "You are not a member of this project"
                });
            }

            const sql = `
                SELECT t.*, u.name AS assigned_user_name
                FROM tasks t
                LEFT JOIN users u ON t.assigned_to = u.id
                WHERE t.project_id = ?
                ORDER BY t.created_at DESC
            `;

            db.query(sql, [projectId], (taskErr, tasks) => {
                if (taskErr) {
                    return res.status(500).json({
                        message: "Failed to fetch tasks"
                    });
                }

                res.json(tasks);
            });
        }
    );
};

// ================= UPDATE TASK =================

exports.updateTask = (req, res) => {
    const taskId = req.params.id;
    const userId = req.user.id;

    const {
        title,
        description,
        assigned_to,
        status,
        priority,
        due_date
    } = req.body;

    // Get existing task and previous assignee
    db.query(
        `SELECT t.project_id, t.assigned_to, t.title
         FROM tasks t
         INNER JOIN project_members pm
            ON t.project_id = pm.project_id
         WHERE t.id = ? AND pm.user_id = ?`,
        [taskId, userId],
        (err, tasks) => {
            if (err) {
                return res.status(500).json({
                    message: "Database error"
                });
            }

            if (tasks.length === 0) {
                return res.status(404).json({
                    message: "Task not found or access denied"
                });
            }

            const projectId = tasks[0].project_id;
            const previousAssignee = tasks[0].assigned_to;
            const taskTitle = title || tasks[0].title;

            // Update task
            const update = () => {
                const sql = `
                    UPDATE tasks
                    SET title = ?, description = ?, assigned_to = ?,
                        status = ?, priority = ?, due_date = ?
                    WHERE id = ?
                `;

                db.query(
                    sql,
                    [
                        title,
                        description || "",
                        assigned_to || null,
                        status,
                        priority,
                        due_date || null,
                        taskId
                    ],
                    (updateErr) => {
                        if (updateErr) {
                            return res.status(500).json({
                                message: "Failed to update task"
                            });
                        }

                        // Notify only when assigned to a different user
                        const isNewAssignment =
                            assigned_to &&
                            Number(assigned_to) !== Number(userId) &&
                            Number(assigned_to) !== Number(previousAssignee);

                        if (isNewAssignment) {
                            const message =
                                `A task has been assigned to you: ${taskTitle}`;

                            return sendTaskNotification(
                                req,
                                assigned_to,
                                message,
                                (notificationErr) => {
                                    res.json({
                                        message: "Task updated successfully!",
                                        notificationSent: !notificationErr
                                    });
                                }
                            );
                        }

                        res.json({
                            message: "Task updated successfully!"
                        });
                    }
                );
            };

            // No assignee selected
            if (!assigned_to) {
                return update();
            }

            // Validate new assignee's project membership
            db.query(
                `SELECT id
                 FROM project_members
                 WHERE project_id = ? AND user_id = ?`,
                [projectId, assigned_to],
                (memberErr, members) => {
                    if (memberErr) {
                        return res.status(500).json({
                            message: "Database error"
                        });
                    }

                    if (members.length === 0) {
                        return res.status(400).json({
                            message: "Assigned user is not a project member"
                        });
                    }

                    update();
                }
            );
        }
    );
};

// ================= DELETE TASK =================

exports.deleteTask = (req, res) => {
    const taskId = req.params.id;
    const userId = req.user.id;

    const sql = `
        DELETE t FROM tasks t
        INNER JOIN project_members pm ON t.project_id = pm.project_id
        WHERE t.id = ? AND pm.user_id = ?
    `;

    db.query(sql, [taskId, userId], (err, result) => {
        if (err) {
            return res.status(500).json({
                message: "Failed to delete task"
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Task not found or access denied"
            });
        }

        res.json({
            message: "Task deleted successfully!"
        });
    });
};
