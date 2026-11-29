
const { prisma } = require("../config/prisma");

const getDashboard = async (req, res) => {
  try {
    const userId = req.user.id;

    const [
      user,
      totalConnections,
      pendingRequests,
      communitiesJoined,
      publishedResources,
      myResources,
      savedResources,
      unreadNotifications,
      recentNotifications,
      totalConversations,
      unreadMessages,
      recentMessages
    ] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          university: true,
          universityId: true,
          course: true,
          year: true,
          bio: true,
          skills: true,
          interests: true,
          profileImage: true,
          role: true
        }
      }),

      prisma.connection.count({
        where: {
          status: "accepted",
          OR: [
            { requesterId: userId },
            { recipientId: userId }
          ]
        }
      }),

      prisma.connection.count({
        where: {
          recipientId: userId,
          status: "pending"
        }
      }),

      prisma.communityMember.count({
        where: {
          userId,
          community: {
            isActive: true
          }
        }
      }),

      prisma.resource.count({
        where: {
          isPublished: true
        }
      }),

      prisma.resource.count({
        where: {
          uploadedById: userId
        }
      }),

      prisma.resourceBookmark.count({
        where: {
          userId,
          resource: {
            isPublished: true
          }
        }
      }),

      prisma.notification.count({
        where: {
          recipientId: userId,
          isRead: false
        }
      }),

      prisma.notification.findMany({
        where: {
          recipientId: userId
        },
        include: {
          sender: {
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
        take: 5
      }),

      prisma.conversationParticipant.count({
        where: {
          userId
        }
      }),

      prisma.message.count({
        where: {
          receiverId: userId,
          isRead: false
        }
      }),

      prisma.message.findMany({
        where: {
          OR: [
            { senderId: userId },
            { receiverId: userId }
          ]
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
        take: 5
      })
    ]);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Dashboard data retrieved successfully",
      dashboard: {
        profile: user,
        statistics: {
          totalConnections,
          pendingRequests,
          communitiesJoined,
          publishedResources,
          myResources,
          savedResources,
          unreadNotifications,
          totalConversations,
          unreadMessages
        },
        recentNotifications,
        recentMessages
      }
    });
  } catch (error) {
    console.error("Dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve dashboard data"
    });
  }
};

module.exports = {
  getDashboard
};
