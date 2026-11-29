
const { prisma } = require("../config/prisma");
const crypto = require("crypto");

const isValidId = (id) => {
  return typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);
};

const getConversations = async (req, res) => {
  try {
    const conversations = await prisma.conversation.findMany({
      where: {
        participants: {
          some: {
            userId: req.user.id
          }
        }
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                profileImage: true,
                university: true,
                course: true
              }
            }
          }
        },
        lastMessage: true
      },
      orderBy: {
        updatedAt: "desc"
      }
    });

    const formattedConversations = conversations.map(conversation => ({
      ...conversation,
      participants: conversation.participants.map(item => item.user)
    }));

    return res.json({
      success: true,
      conversations: formattedConversations
    });
  } catch (error) {
    console.error("Get conversations error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch conversations"
    });
  }
};

const createConversation = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!isValidId(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID"
      });
    }

    if (userId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "Cannot message yourself"
      });
    }

    const otherUser = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!otherUser || otherUser.isActive === false) {
      return res.status(404).json({
        success: false,
        message: "User not found or inactive"
      });
    }

    const existingConversations = await prisma.conversation.findMany({
      where: {
        AND: [
          {
            participants: {
              some: { userId: req.user.id }
            }
          },
          {
            participants: {
              some: { userId }
            }
          }
        ]
      },
      include: {
        participants: true
      }
    });

    let conversation = existingConversations.find(
      item => item.participants.length === 2
    );

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          id: crypto.randomBytes(12).toString("hex"),
          participants: {
            create: [
              {
                id: crypto.randomBytes(12).toString("hex"),
                userId: req.user.id
              },
              {
                id: crypto.randomBytes(12).toString("hex"),
                userId
              }
            ]
          }
        },
        include: {
          participants: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  profileImage: true,
                  university: true,
                  course: true
                }
              }
            }
          },
          lastMessage: true
        }
      });
    } else {
      conversation = await prisma.conversation.findUnique({
        where: { id: conversation.id },
        include: {
          participants: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  profileImage: true,
                  university: true,
                  course: true
                }
              }
            }
          },
          lastMessage: true
        }
      });
    }

    return res.status(200).json({
      success: true,
      conversation: {
        ...conversation,
        participants: conversation.participants.map(item => item.user)
      }
    });
  } catch (error) {
    console.error("Create conversation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create conversation"
    });
  }
};

const getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;

    if (!isValidId(conversationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID"
      });
    }

    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,
        participants: {
          some: {
            userId: req.user.id
          }
        }
      }
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found"
      });
    }

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 50, 1),
      100
    );

    const messages = await prisma.message.findMany({
      where: {
        conversationId
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            profileImage: true
          }
        },
        receiver: {
          select: {
            id: true,
            name: true,
            profileImage: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      },
      skip: (page - 1) * limit,
      take: limit
    });

    return res.json({
      success: true,
      messages: messages.reverse(),
      page,
      limit
    });
  } catch (error) {
    console.error("Get messages error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch messages"
    });
  }
};

const sendMessage = async (req, res) => {
  try {
    const { conversationId } = req.params;

    const text =
      typeof req.body.text === "string"
        ? req.body.text.trim()
        : "";

    if (!isValidId(conversationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID"
      });
    }

    if (!text || text.length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Message must contain 1 to 5000 characters"
      });
    }

    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,
        participants: {
          some: {
            userId: req.user.id
          }
        }
      },
      include: {
        participants: true
      }
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found"
      });
    }

    const receiver = conversation.participants.find(
      participant => participant.userId !== req.user.id
    );

    if (!receiver) {
      return res.status(400).json({
        success: false,
        message: "Recipient not found"
      });
    }

    const message = await prisma.$transaction(async tx => {
      const newMessage = await tx.message.create({
        data: {
          id: crypto.randomBytes(12).toString("hex"),
          conversationId,
          senderId: req.user.id,
          receiverId: receiver.userId,
          text
        },
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              profileImage: true
            }
          },
          receiver: {
            select: {
              id: true,
              name: true,
              profileImage: true
            }
          }
        }
      });

      await tx.conversation.update({
        where: { id: conversationId },
        data: {
          lastMessageId: newMessage.id
        }
      });

      return newMessage;
    });

    const io = req.app.get("io");

    if (io) {
      io.to(`user:${receiver.userId}`).emit("new_message", message);
      io.to(`user:${req.user.id}`).emit("new_message", message);
    }

    return res.status(201).json({
      success: true,
      message
    });
  } catch (error) {
    console.error("Send message error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to send message"
    });
  }
};

const markMessagesRead = async (req, res) => {
  try {
    const { conversationId } = req.params;

    if (!isValidId(conversationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID"
      });
    }

    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,
        participants: {
          some: {
            userId: req.user.id
          }
        }
      },
      include: {
        participants: true
      }
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found"
      });
    }

    const result = await prisma.message.updateMany({
      where: {
        conversationId,
        receiverId: req.user.id,
        isRead: false
      },
      data: {
        isRead: true,
        readAt: new Date()
      }
    });

    const otherParticipant = conversation.participants.find(
      participant => participant.userId !== req.user.id
    );

    const io = req.app.get("io");

    if (io && otherParticipant) {
      io.to(`user:${otherParticipant.userId}`).emit("messages_read", {
        conversationId,
        readerId: req.user.id
      });
    }

    return res.json({
      success: true,
      updated: result.count
    });
  } catch (error) {
    console.error("Mark messages read error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to mark messages as read"
    });
  }
};

const getUnreadCount = async (req, res) => {
  try {
    const unreadCount = await prisma.message.count({
      where: {
        receiverId: req.user.id,
        isRead: false
      }
    });

    return res.json({
      success: true,
      unreadCount
    });
  } catch (error) {
    console.error("Get unread count error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch unread count"
    });
  }
};

module.exports = {
  getConversations,
  createConversation,
  getMessages,
  sendMessage,
  markMessagesRead,
  getUnreadCount
};
