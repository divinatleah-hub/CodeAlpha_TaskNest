
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const http = require("http");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
const db = require("./config/db");

const app = express();

// Create HTTP Server
const server = http.createServer(app);

// Initialize Socket.IO
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST", "PUT", "DELETE"]
    }
});

// Make Socket.IO available in routes/controllers
app.set("io", io);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static Files
app.use(express.static("public"));

// ================= SOCKET.IO AUTHENTICATION =================

// Verify JWT token before allowing Socket.IO connection
io.use((socket, next) => {

    const token = socket.handshake.auth?.token;

    if (!token) {
        return next(new Error("Authentication error: Token missing"));
    }

    jwt.verify(token, process.env.JWT_SECRET, (error, decoded) => {

        if (error) {
            return next(new Error("Authentication error: Invalid token"));
        }

        if (!decoded.id) {
            return next(new Error("Authentication error: User ID missing"));
        }

        socket.userId = decoded.id;

        next();
    });
});

// ================= SOCKET.IO CONNECTION =================

io.on("connection", (socket) => {

    console.log("Socket.IO Client Connected:", socket.id);

    // Join user-specific room
    const userRoom = `user_${socket.userId}`;

    socket.join(userRoom);

    console.log(`User ${socket.userId} joined room: ${userRoom}`);

    socket.on("disconnect", () => {
        console.log("Socket.IO Client Disconnected:", socket.id);
    });

});

// ================= AUTHENTICATION ROUTES =================

const authRoutes = require("./routes/authRoutes");
app.use("/api/auth", authRoutes);

// ================= PROJECT ROUTES =================

const projectRoutes = require("./routes/projectRoutes");
app.use("/api/projects", projectRoutes);

// ================= TASK ROUTES =================

const taskRoutes = require("./routes/taskRoutes");
app.use("/api/tasks", taskRoutes);

// ================= COMMENT ROUTES =================

const commentRoutes = require("./routes/commentRoutes");
app.use("/api/comments", commentRoutes);

// ================= NOTIFICATION ROUTES =================

const notificationRoutes = require("./routes/notificationRoutes");
app.use("/api/notifications", notificationRoutes);

// ================= PROFILE ROUTES =================

const profileRoutes = require("./routes/profileRoutes");
app.use("/api/profile", profileRoutes);

// ================= API WELCOME ROUTE =================

app.get("/api", (req, res) => {
    res.send("Welcome to TaskNest API!");
});

// ================= START SERVER =================

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
    console.log(`TaskNest server running on port ${PORT}`);
    console.log("Socket.IO is ready!");
    console.log("Socket.IO JWT Authentication is enabled!");
});
