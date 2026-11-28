
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const http = require("http");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");

const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const universityRoutes = require("./routes/universityRoutes");
const associationRoutes = require("./routes/associationRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const messageRoutes = require("./routes/messageRoutes");
const discoveryRoutes = require("./routes/discoveryRoutes");
const resourceRoutes = require("./routes/resourceRoutes");
const communityRoutes = require("./routes/communityRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const searchRoutes = require("./routes/searchRoutes");
const eventRoutes = require("./routes/eventRoutes");
const projectRoutes = require("./routes/projectRoutes");
const marketplaceRoutes = require("./routes/marketplaceRoutes");
const startupRoutes = require("./routes/startupRoutes");

const User = require("./models/User");
const Conversation = require("./models/Conversation");

const app = express();
const httpServer = http.createServer(app);

const PORT = process.env.PORT || 5001;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3005";

const JAVA_BACKEND_URL = (
  process.env.JAVA_BACKEND_URL || "http://127.0.0.1:8080"
).replace(/\/+$/, "");

const STARTUP_HUB_ENDPOINTS = new Set([
  "health",
  "colleges",
  "funders",
  "resources"
]);

const ALLOWED_ORIGINS = [
  CLIENT_URL,
  "http://localhost:3000",
  "http://localhost:3001",
  "http://localhost:3002",
  "http://localhost:3003",
  "http://localhost:3005",
  "https://zuno-seven-rose.vercel.app"
];

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || ALLOWED_ORIGINS.includes(origin)) {
      return callback(null, true);
    }

    console.error(`CORS blocked for origin: ${origin}`);
    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
};

app.disable("x-powered-by");

app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());

const io = new Server(httpServer, {
  cors: corsOptions,
  transports: ["websocket", "polling"]
});

app.set("io", io);

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error("Authentication required"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId);

    if (!user || user.isActive === false) {
      return next(new Error("Unauthorized user"));
    }

    socket.userId = user._id.toString();
    next();
  } catch (error) {
    console.error("Socket authentication error:", error.message);
    next(new Error("Invalid or expired token"));
  }
});

io.on("connection", socket => {
  console.log(`User connected: ${socket.userId}`);
  socket.join(`user:${socket.userId}`);

  socket.on("join_conversation", async ({ conversationId } = {}) => {
    try {
      if (!conversationId) return;

      const conversation = await Conversation.findOne({
        _id: conversationId,
        participants: socket.userId
      });

      if (conversation) {
        socket.join(`conversation:${conversationId}`);
      } else {
        socket.emit("socket_error", {
          message: "You are not authorized to join this conversation"
        });
      }
    } catch (error) {
      console.error("Conversation join error:", error.message);
      socket.emit("socket_error", {
        message: "Unable to join conversation"
      });
    }
  });

  socket.on("leave_conversation", ({ conversationId } = {}) => {
    if (!conversationId) return;
    socket.leave(`conversation:${conversationId}`);
  });

  socket.on("typing", ({ conversationId, isTyping } = {}) => {
    if (!conversationId) return;

    socket.to(`conversation:${conversationId}`).emit("user_typing", {
      conversationId,
      userId: socket.userId,
      isTyping: Boolean(isTyping)
    });
  });

  socket.on("disconnect", reason => {
    console.log(`User disconnected: ${socket.userId}`, reason);
  });
});

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to ZUNO API"
  });
});

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "ZUNO backend is healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

/*
 * Startup Knowledge Hub Java API proxy.
 * Example: GET /api/startup-hub/colleges
 * Java service: http://127.0.0.1:8080/api/colleges
 */

app.get("/api/startup-hub/:resource", async (req, res) => {
  const { resource } = req.params;

  if (!STARTUP_HUB_ENDPOINTS.has(resource)) {
    return res.status(404).json({
      success: false,
      message: "Startup Hub endpoint not found"
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const javaUrl = new URL(`${JAVA_BACKEND_URL}/api/${resource}`);

    for (const [key, value] of Object.entries(req.query)) {
      if (Array.isArray(value)) {
        value.forEach(item => javaUrl.searchParams.append(key, item));
      } else if (value !== undefined) {
        javaUrl.searchParams.set(key, value);
      }
    }

    const javaResponse = await fetch(javaUrl, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal
    });

    const responseBody = await javaResponse.text();

    return res
      .status(javaResponse.status)
      .type("application/json")
      .send(responseBody);
  } catch (error) {
    console.error("Java Startup Hub service error:", error.message);

    return res.status(502).json({
      success: false,
      message: "Java Startup Hub service is unavailable. Check that it is running on port 8080."
    });
  } finally {
    clearTimeout(timeout);
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/universities", universityRoutes);
app.use("/api/associations", associationRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/discovery", discoveryRoutes);

app.use("/api/resources", resourceRoutes);
app.use("/api/knowledge-hub", resourceRoutes);

app.use("/api/communities", communityRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/marketplace", marketplaceRoutes);
app.use("/api/startups", startupRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found",
    requestedUrl: req.originalUrl
  });
});

app.use((err, req, res, next) => {
  console.error("Server error:", err.message);

  if (err.message.startsWith("CORS blocked")) {
    return res.status(403).json({
      success: false,
      message: "Origin not allowed by CORS policy"
    });
  }

  if (res.headersSent) {
    return next(err);
  }

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal server error"
  });
});

const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing from .env");
    }

    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing from .env");
    }

    await connectDB();

    httpServer.on("error", error => {
      if (error.code === "EADDRINUSE") {
        console.error(`Port ${PORT} is already in use.`);
      } else {
        console.error("HTTP server error:", error.message);
      }

      process.exit(1);
    });

    httpServer.listen(PORT, () => {
      console.log("-----------------------------------");
      console.log(`ZUNO backend running on port ${PORT}`);
      console.log("-----------------------------------");
      console.log("MongoDB connection established");
      console.log("Authentication enabled");
      console.log("Real-time messaging enabled");
      console.log("Notifications enabled");
      console.log("Knowledge Hub enabled");
      console.log("Knowledge Hub API: /api/knowledge-hub");
      console.log("Startup Hub proxy: /api/startup-hub");
      console.log("Java service URL:", JAVA_BACKEND_URL);
      console.log("Resources API: /api/resources");
      console.log("Communities enabled");
      console.log("Student Dashboard enabled");
      console.log("Global Search enabled");
      console.log("Events Module enabled");
      console.log("Projects Module enabled");
      console.log("Projects API: /api/projects");
      console.log("Marketplace Module enabled");
      console.log("Marketplace API: /api/marketplace");
      console.log("Cookie Authentication enabled");
      console.log("Socket.IO authentication enabled");
      console.log("Allowed frontend origins:", ALLOWED_ORIGINS);
      console.log("-----------------------------------");
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
