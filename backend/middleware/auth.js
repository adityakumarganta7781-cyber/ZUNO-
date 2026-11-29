const jwt = require("jsonwebtoken");
const { prisma } = require("../config/prisma");

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    const token =
      req.cookies?.zuno_token ||
      (authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : null);

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.sessionId || decoded.purpose || !decoded.userId) {
      return res.status(401).json({
        success: false,
        message: "Valid session required"
      });
    }

    const user = await prisma.user.findUnique({
      where: {
        id: decoded.userId
      },
      include: {
        sessions: true,
        preferences: true
      }
    });

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "User not found or account inactive"
      });
    }

    const session = user.sessions.find(
      (item) => item.sessionId === decoded.sessionId
    );

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "Session expired or revoked. Please log in again."
      });
    }

    await prisma.userSession.update({
      where: {
        userId_sessionId: {
          userId: user.id,
          sessionId: decoded.sessionId
        }
      },
      data: {
        lastActiveAt: new Date()
      }
    });

    const { password, ...safeUser } = user;

    req.user = safeUser;
    req.sessionId = decoded.sessionId;

    next();
  } catch (error) {
    console.error("Authentication error:", error.message);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    });
  }
};

module.exports = protect;