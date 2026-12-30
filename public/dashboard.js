
const API_URL = "/api/projects";
const TASK_API_URL = "/api/tasks";
const COMMENT_API_URL = "/api/comments";
const NOTIFICATION_API_URL = "/api/notifications";

let editingProjectId = null;
let editingTaskId = null;
let projectsData = [];
let projectMembersData = [];
let selectedProjectId = null;

const token = localStorage.getItem("tasknestToken");

if (!token) {
    window.location.href = "index.html";
}

// ================= SOCKET.IO CONNECTION =================

const socket = (typeof io !== "undefined" && token)
    ? io({
        auth: {
            token: token
        }
    })
    : null;

// ================= COMMON FUNCTIONS =================

// Escape HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// API headers
function getHeaders() {
    return {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
    };
}

// ================= PROJECT MANAGEMENT =================

async function loadProjects() {
    try {
        const response = await fetch(API_URL, {
            headers: getHeaders()
        });

        if (response.status === 401 || response.status === 403) {
            logout();
            return;
        }

        const projects = await response.json();

        if (!response.ok) {
            throw new Error(projects.message || "Failed to load projects");
        }

        projectsData = projects;
        displayProjects(projects);
        populateTaskProjects(projects);

    } catch (error) {
        console.error("Project loading error:", error);

        document.getElementById("project-list").innerHTML =
            "<p>Unable to load projects. Please try again.</p>";
    }
}

// Display projects
function displayProjects(projects) {
    const projectList = document.getElementById("project-list");

    document.getElementById("total-projects").textContent = projects.length;
    document.getElementById("active-projects").textContent = projects.length;

    if (!projects.length) {
        projectList.innerHTML = `
            <div class="empty-state">
                <h3>No projects yet!</h3>
                <p>Create your first project to get started.</p>
            </div>
        `;
        return;
    }

    projectList.innerHTML = projects.map(project => `
        <div class="project-card" data-id="${Number(project.id)}">
            <h3>${escapeHTML(project.name)}</h3>
            <p>${escapeHTML(project.description || "No description added.")}</p>
            <small>Role: ${escapeHTML(project.role)}</small>

            <div class="project-actions">
                <button class="edit-btn" type="button">Edit</button>
                <button class="delete-btn" type="button">Delete</button>
                <button class="view-tasks-btn" type="button">View Tasks</button>
            </div>
        </div>
    `).join("");

    projectList.querySelectorAll(".edit-btn").forEach(button => {
        button.addEventListener("click", () => {
            const id = Number(button.closest(".project-card").dataset.id);
            const project = projects.find(p => Number(p.id) === id);

            if (project) editProject(project);
        });
    });

    projectList.querySelectorAll(".delete-btn").forEach(button => {
        button.addEventListener("click", () => {
            const id = Number(button.closest(".project-card").dataset.id);
            deleteProject(id);
        });
    });

    projectList.querySelectorAll(".view-tasks-btn").forEach(button => {
        button.addEventListener("click", () => {
            const id = Number(button.closest(".project-card").dataset.id);

            selectedProjectId = id;
            document.getElementById("task-project").value = id;

            loadTasks(id);

            document.getElementById("tasks-section").scrollIntoView({
                behavior: "smooth"
            });
        });
    });
}

// Open project form
function openProjectForm() {
    editingProjectId = null;

    document.getElementById("project-form").reset();
    document.getElementById("form-title").textContent = "Create New Project";
    document.getElementById("project-submit-btn").textContent = "Create Project";
    document.getElementById("project-form-card").style.display = "block";
}

// Close project form
function closeProjectForm() {
    document.getElementById("project-form-card").style.display = "none";
    document.getElementById("project-form").reset();

    editingProjectId = null;
}

// Create or update project
document.getElementById("project-form").addEventListener("submit", async event => {
    event.preventDefault();

    const name = document.getElementById("project-name").value.trim();
    const description = document.getElementById("project-description").value.trim();

    if (!name) {
        return alert("Please enter a project name.");
    }

    const url = editingProjectId
        ? `${API_URL}/${editingProjectId}`
        : API_URL;

    try {
        const response = await fetch(url, {
            method: editingProjectId ? "PUT" : "POST",
            headers: getHeaders(),
            body: JSON.stringify({ name, description })
        });

        const result = await response.json();

        if (!response.ok) {
            return alert(result.message || "Something went wrong.");
        }

        alert(result.message);

        closeProjectForm();
        await loadProjects();

    } catch (error) {
        console.error(error);
        alert("Unable to connect to server.");
    }
});

// Edit project
function editProject(project) {
    editingProjectId = project.id;

    document.getElementById("project-name").value = project.name;
    document.getElementById("project-description").value =
        project.description || "";

    document.getElementById("form-title").textContent = "Edit Project";
    document.getElementById("project-submit-btn").textContent = "Update Project";
    document.getElementById("project-form-card").style.display = "block";

    document.getElementById("project-form-card").scrollIntoView({
        behavior: "smooth"
    });
}

// Delete project
async function deleteProject(projectId) {
    if (!confirm("Are you sure you want to delete this project?")) return;

    try {
        const response = await fetch(`${API_URL}/${projectId}`, {
            method: "DELETE",
            headers: getHeaders()
        });

        const result = await response.json();

        if (!response.ok) {
            return alert(result.message || "Failed to delete project.");
        }

        alert(result.message);

        if (Number(selectedProjectId) === Number(projectId)) {
            selectedProjectId = null;
            projectMembersData = [];

            document.getElementById("task-list").innerHTML =
                "<p>Select a project to view tasks.</p>";

            document.getElementById("task-assigned-to").innerHTML =
                '<option value="">Unassigned</option>';
        }

        await loadProjects();

    } catch (error) {
        console.error(error);
        alert("Unable to connect to server.");
    }
}

// ================= TASK MANAGEMENT =================

// Populate project dropdown
function populateTaskProjects(projects) {
    const select = document.getElementById("task-project");

    select.innerHTML = `
        <option value="">Select a project</option>
        ${projects.map(project => `
            <option value="${Number(project.id)}">
                ${escapeHTML(project.name)}
            </option>
        `).join("")}
    `;

    if (selectedProjectId) {
        select.value = selectedProjectId;
    }
}

// ================= PROJECT MEMBER MANAGEMENT =================

// Load members belonging to selected project
async function loadProjectMembers(projectId, selectedAssigneeId = null) {
    const select = document.getElementById("task-assigned-to");

    if (!select) {
        console.error("Assign To dropdown not found in dashboard.html");
        return;
    }

    select.innerHTML = '<option value="">Unassigned</option>';
    projectMembersData = [];

    if (!projectId) return;

    select.disabled = true;

    try {
        const response = await fetch(
            `${API_URL}/${projectId}/members`,
            {
                headers: getHeaders()
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to load project members.");
        }

        const members = Array.isArray(result)
            ? result
            : result.members || [];

        projectMembersData = members;

        if (!members.length) {
            select.innerHTML = '<option value="">No members available</option>';
            return;
        }

        select.innerHTML = `
            <option value="">Unassigned</option>
            ${members.map(member => `
                <option value="${Number(member.id)}">
                    ${escapeHTML(member.name)}
                    (${escapeHTML(member.role)})
                </option>
            `).join("")}
        `;

        if (selectedAssigneeId !== null && selectedAssigneeId !== undefined) {
            select.value = String(selectedAssigneeId);
        }

    } catch (error) {
        console.error("Project members loading error:", error);

        select.innerHTML =
            '<option value="">Unable to load members</option>';

        alert(error.message);

    } finally {
        select.disabled = false;
    }
}

// Open task form
async function openTaskForm() {
    if (!projectsData.length) {
        alert("Please create a project first.");
        return;
    }

    editingTaskId = null;

    document.getElementById("task-form").reset();

    document.getElementById("task-form-title").textContent = "Create New Task";
    document.getElementById("task-submit-btn").textContent = "Create Task";
    document.getElementById("task-status-group").style.display = "none";
    document.getElementById("task-status").value = "todo";

    const assignedSelect = document.getElementById("task-assigned-to");

    if (assignedSelect) {
        assignedSelect.innerHTML = '<option value="">Unassigned</option>';
    }

    if (selectedProjectId) {
        document.getElementById("task-project").value = selectedProjectId;

        await loadProjectMembers(selectedProjectId);
    }

    document.getElementById("task-form-card").style.display = "block";

    document.getElementById("task-form-card").scrollIntoView({
        behavior: "smooth"
    });
}

// Close task form
function closeTaskForm() {
    document.getElementById("task-form-card").style.display = "none";
    document.getElementById("task-form").reset();

    editingTaskId = null;

    document.getElementById("task-status-group").style.display = "none";
    document.getElementById("task-status").value = "todo";

    const assignedSelect = document.getElementById("task-assigned-to");

    if (assignedSelect) {
        assignedSelect.innerHTML = '<option value="">Unassigned</option>';
    }
}

// Project selection change
document.getElementById("task-project").addEventListener("change", async event => {
    const projectId = Number(event.target.value);

    selectedProjectId = projectId || null;

    if (projectId) {
        loadTasks(projectId);
        await loadProjectMembers(projectId);
    } else {
        projectMembersData = [];

        document.getElementById("task-list").innerHTML =
            "<p>Select a project to view tasks.</p>";

        document.getElementById("task-assigned-to").innerHTML =
            '<option value="">Unassigned</option>';
    }
});

// Create or update task
document.getElementById("task-form").addEventListener("submit", async event => {
    event.preventDefault();

    const project_id = Number(document.getElementById("task-project").value);
    const title = document.getElementById("task-title").value.trim();
    const description = document.getElementById("task-description").value.trim();
    const priority = document.getElementById("task-priority").value;
    const due_date = document.getElementById("task-due-date").value || null;

    const assignedValue =
        document.getElementById("task-assigned-to").value;

    const assigned_to = assignedValue
        ? Number(assignedValue)
        : null;

    if (!project_id || !title) {
        return alert("Please select a project and enter task title.");
    }

    const taskData = {
        project_id,
        title,
        description,
        priority,
        due_date,
        assigned_to
    };

    if (editingTaskId) {
        taskData.status = document.getElementById("task-status").value;
    }

    try {
        const url = editingTaskId
            ? `${TASK_API_URL}/${editingTaskId}`
            : TASK_API_URL;

        const response = await fetch(url, {
            method: editingTaskId ? "PUT" : "POST",
            headers: getHeaders(),
            body: JSON.stringify(taskData)
        });

        const result = await response.json();

        if (!response.ok) {
            return alert(result.message || "Unable to save task.");
        }

        alert(result.message);

        selectedProjectId = project_id;

        closeTaskForm();

        await loadTasks(project_id);

    } catch (error) {
        console.error(error);
        alert("Unable to connect to server.");
    }
});

// Load tasks
async function loadTasks(projectId) {
    const taskList = document.getElementById("task-list");

    taskList.innerHTML = "<p>Loading tasks...</p>";

    try {
        const response = await fetch(
            `${TASK_API_URL}/project/${projectId}`,
            {
                headers: getHeaders()
            }
        );

        const tasks = await response.json();

        if (!response.ok) {
            throw new Error(tasks.message || "Unable to load tasks.");
        }

        displayTasks(tasks);

    } catch (error) {
        console.error(error);

        taskList.innerHTML = `<p>${escapeHTML(error.message)}</p>`;
    }
}

// Status label
function getStatusLabel(status) {
    const labels = {
        todo: "To Do",
        in_progress: "In Progress",
        completed: "Completed"
    };

    return labels[status] || status;
}

// Display tasks
function displayTasks(tasks) {
    const taskList = document.getElementById("task-list");

    if (!tasks.length) {
        taskList.innerHTML = `
            <div class="empty-state">
                <h3>No tasks yet!</h3>
                <p>Create your first task for this project.</p>
            </div>
        `;
        return;
    }

    taskList.innerHTML = tasks.map(task => `
        <div class="project-card task-card" data-id="${Number(task.id)}">
            <h3>${escapeHTML(task.title)}</h3>
            <p>${escapeHTML(task.description || "No description added.")}</p>
            <p><strong>Priority:</strong> ${escapeHTML(task.priority)}</p>
            <p><strong>Status:</strong> ${escapeHTML(getStatusLabel(task.status))}</p>
            <p><strong>Assigned to:</strong> ${escapeHTML(task.assigned_user_name || "Unassigned")}</p>
            <p><strong>Due date:</strong> ${escapeHTML(task.due_date || "Not set")}</p>

            <div class="task-actions">
                <button class="edit-task-btn edit-btn" type="button">Edit</button>
                <button class="delete-task-btn delete-btn" type="button">Delete</button>
            </div>

            <div class="task-comments" data-task-id="${Number(task.id)}">
                <button class="toggle-comments-btn" type="button">
                    <span class="comment-icon">▤</span> View Comments
                </button>

                <div class="comments-panel" style="display: none;">
                    <div class="comments-list">
                        <p>Click View Comments to load comments.</p>
                    </div>

                    <form class="comment-form">
                        <textarea
                            class="comment-input"
                            rows="2"
                            placeholder="Write a comment..."
                            required
                        ></textarea>

                        <button type="submit" class="add-comment-btn">
                            Add Comment
                        </button>
                    </form>
                </div>
            </div>
        </div>
    `).join("");

    // Edit task
    taskList.querySelectorAll(".edit-task-btn").forEach(button => {
        button.addEventListener("click", () => {
            const id = Number(button.closest(".task-card").dataset.id);

            const task = tasks.find(item => Number(item.id) === id);

            if (task) editTask(task);
        });
    });

    // Delete task
    taskList.querySelectorAll(".delete-task-btn").forEach(button => {
        button.addEventListener("click", () => {
            const id = Number(button.closest(".task-card").dataset.id);

            deleteTask(id);
        });
    });

    // Toggle comments
    taskList.querySelectorAll(".toggle-comments-btn").forEach(button => {
        button.addEventListener("click", async () => {
            const container = button.closest(".task-comments");
            const panel = container.querySelector(".comments-panel");
            const taskId = Number(container.dataset.taskId);

            const isHidden = panel.style.display === "none";

            panel.style.display = isHidden ? "block" : "none";

            button.innerHTML = isHidden
                ? '<span class="comment-icon">▤</span> Hide Comments'
                : '<span class="comment-icon">▤</span> View Comments';

            button.classList.toggle("comments-open", isHidden);

            if (isHidden) {
                await loadComments(taskId, container);
            }
        });
    });

    // Add comment
    taskList.querySelectorAll(".comment-form").forEach(form => {
        form.addEventListener("submit", async event => {
            event.preventDefault();

            const container = form.closest(".task-comments");
            const taskId = Number(container.dataset.taskId);
            const input = form.querySelector(".comment-input");
            const comment = input.value.trim();

            if (!comment) {
                return alert("Please enter a comment.");
            }

            const submitButton = form.querySelector(".add-comment-btn");

            submitButton.disabled = true;

            try {
                const response = await fetch(COMMENT_API_URL, {
                    method: "POST",
                    headers: getHeaders(),
                    body: JSON.stringify({
                        task_id: taskId,
                        comment
                    })
                });

                const result = await response.json();

                if (!response.ok) {
                    alert(result.message || "Unable to add comment.");
                    return;
                }

                input.value = "";

                alert(result.message || "Comment added successfully.");

                await loadComments(taskId, container);

            } catch (error) {
                console.error("Add comment error:", error);
                alert("Unable to connect to server.");

            } finally {
                submitButton.disabled = false;
            }
        });
    });
}

// Load comments
async function loadComments(taskId, container) {
    const commentsList = container.querySelector(".comments-list");

    commentsList.innerHTML =
        "<p class='comments-loading'>Loading comments...</p>";

    try {
        const response = await fetch(
            `${COMMENT_API_URL}/${taskId}`,
            {
                headers: getHeaders()
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to load comments.");
        }

        const comments = result.comments || [];

        if (!comments.length) {
            commentsList.innerHTML = `
                <div class="no-comments">
                    <span>💬</span>
                    <p>No comments yet. Be the first to comment!</p>
                </div>
            `;
            return;
        }

        commentsList.innerHTML = comments.map(item => {
            const createdAt = item.created_at
                ? new Date(item.created_at).toLocaleString()
                : "";

            return `
                <div class="comment-item">
                    <div class="comment-header">
                        <strong>${escapeHTML(item.user_name || "User")}</strong>
                        <small>${escapeHTML(createdAt)}</small>
                    </div>

                    <p>${escapeHTML(item.comment)}</p>
                </div>
            `;
        }).join("");

    } catch (error) {
        console.error("Load comments error:", error);

        commentsList.innerHTML =
            `<p class="comments-error">${escapeHTML(error.message)}</p>`;
    }
}

// Edit task
async function editTask(task) {
    editingTaskId = task.id;

    selectedProjectId = Number(task.project_id);

    document.getElementById("task-form").reset();

    document.getElementById("task-project").value = task.project_id;
    document.getElementById("task-title").value = task.title;
    document.getElementById("task-description").value = task.description || "";
    document.getElementById("task-priority").value = task.priority || "medium";
    document.getElementById("task-status").value = task.status || "todo";

    document.getElementById("task-status-group").style.display = "block";

    document.getElementById("task-due-date").value =
        task.due_date ? String(task.due_date).slice(0, 10) : "";

    document.getElementById("task-form-title").textContent = "Edit Task";
    document.getElementById("task-submit-btn").textContent = "Update Task";
    document.getElementById("task-form-card").style.display = "block";

    // Load project members and select existing assignee
    const assignedId = task.assigned_to ?? task.assigned_user_id ?? null;

    await loadProjectMembers(task.project_id, assignedId);

    document.getElementById("task-form-card").scrollIntoView({
        behavior: "smooth"
    });
}

// Delete task
async function deleteTask(taskId) {
    if (!confirm("Are you sure you want to delete this task?")) return;

    try {
        const response = await fetch(`${TASK_API_URL}/${taskId}`, {
            method: "DELETE",
            headers: getHeaders()
        });

        const result = await response.json();

        if (!response.ok) {
            return alert(result.message || "Failed to delete task.");
        }

        alert(result.message);

        if (selectedProjectId) {
            await loadTasks(selectedProjectId);
        }

    } catch (error) {
        console.error(error);
        alert("Unable to connect to server.");
    }
}

// ================= NOTIFICATION MANAGEMENT =================

// Load notifications
async function loadNotifications() {
    const notificationList = document.getElementById("notification-list");

    if (!notificationList) return;

    notificationList.innerHTML =
        '<p class="notification-loading">Loading notifications...</p>';

    try {
        const response = await fetch(NOTIFICATION_API_URL, {
            headers: getHeaders()
        });

        if (response.status === 401 || response.status === 403) {
            logout();
            return;
        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to load notifications.");
        }

        const notifications = result.notifications || [];

        displayNotifications(notifications);

    } catch (error) {
        console.error("Notification loading error:", error);

        notificationList.innerHTML = `
            <p class="notification-error">
                ${escapeHTML(error.message)}
            </p>
        `;
    }
}

// Display notifications
function displayNotifications(notifications) {
    const notificationList = document.getElementById("notification-list");
    const notificationCount = document.getElementById("notification-count");

    if (!notificationList || !notificationCount) return;

    const unreadCount = notifications.filter(item =>
        Number(item.is_read) === 0
    ).length;

    notificationCount.textContent = unreadCount;
    notificationCount.style.display = unreadCount > 0 ? "flex" : "none";

    if (!notifications.length) {
        notificationList.innerHTML = `
            <div class="notification-empty">
                <p>🔔</p>
                <p>No notifications yet.</p>
            </div>
        `;
        return;
    }

    notificationList.innerHTML = notifications.map(item => {
        const isUnread = Number(item.is_read) === 0;

        const createdAt = item.created_at
            ? new Date(item.created_at).toLocaleString()
            : "";

        return `
            <div class="notification-item ${isUnread ? "unread" : ""}"
                 data-id="${Number(item.id)}">

                <p class="notification-message">
                    ${escapeHTML(item.message)}
                </p>

                <small class="notification-date">
                    ${escapeHTML(createdAt)}
                </small>

                <div class="notification-item-actions">
                    ${isUnread ? `
                        <button
                            type="button"
                            class="mark-read-btn"
                            data-id="${Number(item.id)}">
                            Mark as Read
                        </button>
                    ` : ""}

                    <button
                        type="button"
                        class="delete-notification-btn"
                        data-id="${Number(item.id)}">
                        Delete
                    </button>
                </div>
            </div>
        `;
    }).join("");

    // Mark as read
    notificationList.querySelectorAll(".mark-read-btn").forEach(button => {
        button.addEventListener("click", () => {
            markNotificationAsRead(Number(button.dataset.id));
        });
    });

    // Delete notification
    notificationList.querySelectorAll(".delete-notification-btn").forEach(button => {
        button.addEventListener("click", () => {
            deleteNotification(Number(button.dataset.id));
        });
    });
}

// Mark notification as read
async function markNotificationAsRead(notificationId) {
    try {
        const response = await fetch(
            `${NOTIFICATION_API_URL}/${notificationId}/read`,
            {
                method: "PUT",
                headers: getHeaders()
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to mark as read.");
        }

        await loadNotifications();

    } catch (error) {
        console.error("Mark notification error:", error);
        alert(error.message);
    }
}

// Delete notification
async function deleteNotification(notificationId) {
    if (!confirm("Are you sure you want to delete this notification?")) {
        return;
    }

    try {
        const response = await fetch(
            `${NOTIFICATION_API_URL}/${notificationId}`,
            {
                method: "DELETE",
                headers: getHeaders()
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to delete notification.");
        }

        await loadNotifications();

    } catch (error) {
        console.error("Delete notification error:", error);
        alert(error.message);
    }
}

// Open / close notification panel
const notificationButton = document.getElementById("notification-btn");
const notificationPanel = document.getElementById("notification-panel");

if (notificationButton && notificationPanel) {
    notificationButton.addEventListener("click", event => {
        event.stopPropagation();

        const isHidden = notificationPanel.style.display === "none";

        notificationPanel.style.display = isHidden ? "flex" : "none";

        if (isHidden) {
            loadNotifications();
        }
    });

    document.addEventListener("click", event => {
        if (
            !notificationPanel.contains(event.target) &&
            !notificationButton.contains(event.target)
        ) {
            notificationPanel.style.display = "none";
        }
    });
}

// ================= SOCKET.IO REAL-TIME NOTIFICATIONS =================

if (socket) {
    socket.on("connect", () => {
        console.log("TaskNest real-time connection established!");
    });

    socket.on("newNotification", notification => {
        console.log("New notification received:", notification);

        loadNotifications();
    });

    socket.on("connect_error", error => {
        console.error("Socket.IO connection error:", error.message);
    });

    socket.on("disconnect", reason => {
        console.log("Socket.IO disconnected:", reason);
    });

} else {
    console.warn("Socket.IO client is not available.");
}

// ================= LOGOUT =================

function logout() {
    if (socket) {
        socket.disconnect();
    }

    localStorage.removeItem("tasknestToken");
    localStorage.removeItem("tasknestUser");

    window.location.href = "index.html";
}

// Make functions available to HTML
window.openProjectForm = openProjectForm;
window.closeProjectForm = closeProjectForm;
window.openTaskForm = openTaskForm;
window.closeTaskForm = closeTaskForm;
window.logout = logout;

// Initial load
loadProjects();
loadNotifications();
