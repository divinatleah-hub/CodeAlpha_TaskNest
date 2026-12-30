
const db = require("../config/db");

// CREATE PROJECT
exports.createProject = (req, res) => {
    const { name, description } = req.body;
    const ownerId = req.user.id;

    if (!name || !name.trim()) {
        return res.status(400).json({ message: "Project name is required" });
    }

    db.query(
        "INSERT INTO projects (name, description, owner_id) VALUES (?, ?, ?)",
        [name.trim(), description || "", ownerId],
        (err, result) => {
            if (err) {
                return res.status(500).json({ message: "Failed to create project" });
            }

            const projectId = result.insertId;

            db.query(
                "INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, 'owner')",
                [projectId, ownerId],
                memberErr => {
                    if (memberErr) {
                        return res.status(500).json({
                            message: "Project created, but owner membership failed"
                        });
                    }

                    res.status(201).json({
                        message: "Project created successfully!",
                        projectId
                    });
                }
            );
        }
    );
};

// GET ALL USER PROJECTS
exports.getProjects = (req, res) => {
    const userId = req.user.id;

    const sql = `
        SELECT p.*, pm.role
        FROM projects p
        INNER JOIN project_members pm ON p.id = pm.project_id
        WHERE pm.user_id = ?
        ORDER BY p.created_at DESC
    `;

    db.query(sql, [userId], (err, results) => {
        if (err) {
            return res.status(500).json({ message: "Failed to fetch projects" });
        }

        res.json(results);
    });
};

// GET PROJECT MEMBERS
exports.getProjectMembers = (req, res) => {
    const projectId = Number(req.params.id);
    const userId = req.user.id;

    const membershipSql = `
        SELECT id FROM project_members
        WHERE project_id = ? AND user_id = ?
    `;

    db.query(membershipSql, [projectId, userId], (err, membership) => {
        if (err) {
            return res.status(500).json({ message: "Failed to verify project membership" });
        }

        if (!membership.length) {
            return res.status(403).json({ message: "You are not a member of this project" });
        }

        const membersSql = `
            SELECT u.id, u.name, u.email, pm.role
            FROM project_members pm
            INNER JOIN users u ON pm.user_id = u.id
            WHERE pm.project_id = ?
            ORDER BY pm.role DESC, u.name ASC
        `;

        db.query(membersSql, [projectId], (memberErr, results) => {
            if (memberErr) {
                return res.status(500).json({ message: "Failed to fetch project members" });
            }

            res.json(results);
        });
    });
};

// UPDATE PROJECT
exports.updateProject = (req, res) => {
    const { name, description } = req.body;
    const projectId = req.params.id;
    const userId = req.user.id;

    if (!name || !name.trim()) {
        return res.status(400).json({ message: "Project name is required" });
    }

    const sql = `
        UPDATE projects
        SET name = ?, description = ?
        WHERE id = ? AND owner_id = ?
    `;

    db.query(sql, [name.trim(), description || "", projectId, userId], (err, result) => {
        if (err) {
            return res.status(500).json({ message: "Failed to update project" });
        }

        if (!result.affectedRows) {
            return res.status(404).json({ message: "Project not found or access denied" });
        }

        res.json({ message: "Project updated successfully!" });
    });
};

// DELETE PROJECT
exports.deleteProject = (req, res) => {
    const projectId = req.params.id;
    const userId = req.user.id;

    db.query(
        "DELETE FROM projects WHERE id = ? AND owner_id = ?",
        [projectId, userId],
        (err, result) => {
            if (err) {
                return res.status(500).json({ message: "Failed to delete project" });
            }

            if (!result.affectedRows) {
                return res.status(404).json({ message: "Project not found or access denied" });
            }

            res.json({ message: "Project deleted successfully!" });
        }
    );
};
