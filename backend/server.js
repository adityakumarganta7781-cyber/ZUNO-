
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const http = require("http");
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");

const { connectDB, prisma } = require("./config/prisma");

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5001;

const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:3001",
  "http://localhost:3002",
  "http://localhost:3003",
  "http://localhost:3004",
  "http://localhost:3005",
  "https://zuno-seven-rose.vercel.app"
];

const isAllowedOrigin = (origin) => {
  if (!origin) return true;

  if (allowedOrigins.includes(origin)) {
    return true;
  }

  // Allow localhost development ports.
  if (/^http:\/\/localhost:\d+$/.test(origin)) {
    return true;
  }

  return false;
};

// CORS CONFIGURATION
app.use(cors({
  origin: (origin, callback) => {
    if (isAllowedOrigin(origin)) {
      return callback(null, true);
    }

    console.error("Blocked CORS origin:", origin);
    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "Accept",
    "X-Requested-With"
  ]
}));

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// SOCKET.IO CONFIGURATION
const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true
  }
});

app.set("io", io);

// SOCKET AUTHENTICATION
io.use(async (socket, next) => {
  try {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace("Bearer ", "");

    if (!token) {
      return next(new Error("Authentication required"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: {
        id: decoded.userId
      },
      select: {
        id: true,
        isActive: true
      }
    });

    if (!user || user.isActive === false) {
      return next(new Error("Unauthorized user"));
    }

    socket.userId = user.id;
    next();
  } catch (error) {
    console.error("Socket authentication error:", error.message);
    next(new Error("Unauthorized"));
  }
});

// SOCKET CONNECTION
io.on("connection", (socket) => {
  console.log("User connected:", socket.userId);

  socket.join(socket.userId);

  // JOIN CONVERSATION
  socket.on("joinConversation", async (conversationId) => {
    try {
      if (!conversationId) return;

      const participant =
        await prisma.conversationParticipant.findFirst({
          where: {
            conversationId,
            userId: socket.userId
          }
        });

      if (!participant) return;

      socket.join(conversationId);
    } catch (error) {
      console.error("Join conversation error:", error.message);
    }
  });

  // SEND MESSAGE
  socket.on("sendMessage", async (message) => {
    try {
      if (!message?.conversationId) return;

      const participant =
        await prisma.conversationParticipant.findFirst({
          where: {
            conversationId: message.conversationId,
            userId: socket.userId
          }
        });

      if (!participant) return;

      io.to(message.conversationId).emit(
        "receiveMessage",
        message
      );
    } catch (error) {
      console.error("Send message socket error:", error.message);
    }
  });

  // DISCONNECT
  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.userId);
  });
});

// HEALTH CHECK
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "ZUNO Backend API is running",
    port: PORT
  });
});

// API ROUTES
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/universities", require("./routes/universityRoutes"));
app.use("/api/associations", require("./routes/associationRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));
app.use("/api/messages", require("./routes/messageRoutes"));
app.use("/api/discovery", require("./routes/discoveryRoutes"));
app.use("/api/resources", require("./routes/resourceRoutes"));
app.use("/api/communities", require("./routes/communityRoutes"));
app.use("/api/dashboard", require("./routes/dashboardRoutes"));
app.use("/api/search", require("./routes/searchRoutes"));
app.use("/api/events", require("./routes/eventRoutes"));
app.use("/api/projects", require("./routes/projectRoutes"));
app.use("/api/marketplace", require("./routes/marketplaceRoutes"));
app.use("/api/startups", require("./routes/startupRoutes"));

// NOT FOUND HANDLER
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `API route not found: ${req.method} ${req.originalUrl}`
  });
});

// ERROR HANDLER
app.use((error, req, res, next) => {
  console.error("Backend error:", error.message);

  if (error.message === "Not allowed by CORS") {
    return res.status(403).json({
      success: false,
      message: "Request origin is not allowed by CORS."
    });
  }

  return res.status(error.status || 500).json({
    success: false,
    message: error.message || "Internal server error."
  });
});

// START SERVER
const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing from .env");
    }

    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL is missing from .env");
    }

    await connectDB();

    server.listen(PORT, () => {
      console.log("-----------------------------------");
      console.log("ZUNO BACKEND STARTED SUCCESSFULLY");
      console.log(`Backend URL: http://localhost:${PORT}`);
      console.log("Frontend CORS: enabled");
      console.log("Supabase PostgreSQL connection established");
      console.log("-----------------------------------");
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
