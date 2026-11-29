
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

const allowedOrigins = [
  "http://localhost:3005",
  "http://localhost:3000",
  "http://localhost:3002",
  "http://localhost:3001",
  "https://zuno-seven-rose.vercel.app"
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true
}));

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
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

      if (!participant) {
        return;
      }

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
    message: "ZUNO Backend API is running"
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

    const PORT = process.env.PORT || 5001;

    server.listen(PORT, () => {
      console.log(`ZUNO backend running on port ${PORT}`);
      console.log("Supabase PostgreSQL connection established");
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
