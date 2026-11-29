
const { prisma } = require("../config/prisma");
const crypto = require("crypto");

const getUserId = (req) => req.user?.id;

const isAdmin = (req) => req.user?.role === "admin";

const isValidId = (id) =>
  typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);

const generateId = () => crypto.randomBytes(12).toString("hex");

const sendError = (res, status, message) =>
  res.status(status).json({ success: false, message });

const communityInclude = {
  createdBy: {
    select: {
      id: true,
      name: true,
      profileImage: true,
      university: true
    }
  },
  members: {
    include: {
      user: {
        select: {
          id: true,
          name: true,
          profileImage: true,
          university: true
        }
      }
    }
  },
  moderators: {
    include: {
      user: {
        select: {
          id: true,
          name: true,
          profileImage: true
        }
      }
    }
  },
  _count: {
    select: {
      members: true,
      posts: true
    }
  }
};

const formatCommunity = (community) => {
  if (!community) return null;

  const {
    members = [],
    moderators = [],
    _count,
    ...rest
  } = community;

  return {
    ...rest,
    members: members.map(item => item.user),
    moderators: moderators.map(item => item.user),
    memberCount: _count?.members ?? members.length,
    postCount: _count?.posts ?? 0
  };
};

const isMember = (community, userId) =>
  community.members.some(member => member.userId === userId);

const isModerator = (community, userId) =>
  community.moderators.some(moderator => moderator.userId === userId);

const canManage = (community, user) =>
  community.createdById === getUserId({ user }) ||
  isModerator(community, user.id) ||
  user.role === "admin";

const postInclude = {
  author: {
    select: {
      id: true,
      name: true,
      profileImage: true,
      university: true
    }
  },
  likes: {
    select: {
      userId: true
    }
  },
  comments: {
    include: {
      user: {
        select: {
          id: true,
          name: true,
          profileImage: true
        }
      }
    },
    orderBy: {
      createdAt: "asc"
    }
  }
};

const formatPost = (post, userId) => ({
  ...post,
  likes: post.likes.map(like => like.userId),
  likesCount: post.likes.length,
  likedByMe: post.likes.some(like => like.userId === userId),
  comments: post.comments
});

exports.createCommunity = async (req, res) => {
  try {
    const { name, description, category, coverImage, privacy } = req.body;

    if (!name?.trim() || !description?.trim() || !category?.trim()) {
      return sendError(
        res,
        400,
        "Name, description and category are required"
      );
    }

    if (privacy && !["public", "private"].includes(privacy)) {
      return sendError(res, 400, "Invalid community privacy");
    }

    const community = await prisma.community.create({
      data: {
        id: generateId(),
        name: name.trim(),
        description: description.trim(),
        category: category.trim(),
        coverImage: coverImage || "",
        privacy: privacy || "public",
        createdById: getUserId(req),
        members: {
          create: {
            id: generateId(),
            userId: getUserId(req)
          }
        }
      },
      include: communityInclude
    });

    return res.status(201).json({
      success: true,
      message: "Community created successfully",
      community: formatCommunity(community)
    });
  } catch (error) {
    console.error("Create community error:", error);
    return sendError(res, 500, "Unable to create community");
  }
};

exports.getCommunities = async (req, res) => {
  try {
    const {
      search = "",
      category = "",
      page = 1,
      limit = 12
    } = req.query;

    const currentPage = Math.max(parseInt(page, 10) || 1, 1);
    const pageLimit = Math.min(
      Math.max(parseInt(limit, 10) || 12, 1),
      50
    );

    const userId = getUserId(req);

    const where = {
      isActive: true,
      OR: [
        { privacy: "public" },
        {
          privacy: "private",
          members: {
            some: { userId }
          }
        }
      ]
    };

    if (search.trim()) {
      where.AND = [
        {
          OR: [
            {
              name: {
                contains: search.trim(),
                mode: "insensitive"
              }
            },
            {
              description: {
                contains: search.trim(),
                mode: "insensitive"
              }
            },
            {
              category: {
                contains: search.trim(),
                mode: "insensitive"
              }
            }
          ]
        }
      ];
    }

    if (category.trim()) {
      where.category = {
        contains: category.trim(),
        mode: "insensitive"
      };
    }

    const [communities, total] = await Promise.all([
      prisma.community.findMany({
        where,
        include: {
          createdBy: {
            select: {
              id: true,
              name: true,
              profileImage: true
            }
          },
          members: {
            where: { userId },
            select: { userId: true }
          },
          _count: {
            select: {
              members: true,
              posts: true
            }
          }
        },
        orderBy: {
          createdAt: "desc"
        },
        skip: (currentPage - 1) * pageLimit,
        take: pageLimit
      }),
      prisma.community.count({ where })
    ]);

    return res.json({
      success: true,
      communities: communities.map(community => ({
        ...community,
        isMember: community.members.length > 0,
        members: undefined,
        memberCount: community._count.members,
        postCount: community._count.posts,
        _count: undefined
      })),
      pagination: {
        total,
        page: currentPage,
        limit: pageLimit,
        totalPages: Math.ceil(total / pageLimit)
      }
    });
  } catch (error) {
    console.error("Get communities error:", error);
    return sendError(res, 500, "Unable to fetch communities");
  }
};

exports.getCommunityById = async (req, res) => {
  try {
    const { communityId } = req.params;

    if (!isValidId(communityId)) {
      return sendError(res, 400, "Invalid community ID");
    }

    const community = await prisma.community.findFirst({
      where: {
        id: communityId,
        isActive: true
      },
      include: communityInclude
    });

    if (!community) {
      return sendError(res, 404, "Community not found");
    }

    const userId = getUserId(req);

    if (
      community.privacy === "private" &&
      !isMember(community, userId) &&
      !isAdmin(req)
    ) {
      return sendError(
        res,
        403,
        "You must be a member to view this private community"
      );
    }

    return res.json({
      success: true,
      community: formatCommunity(community)
    });
  } catch (error) {
    console.error("Get community error:", error);
    return sendError(res, 500, "Unable to fetch community");
  }
};

exports.joinCommunity = async (req, res) => {
  try {
    const { communityId } = req.params;
    const userId = getUserId(req);

    if (!isValidId(communityId)) {
      return sendError(res, 400, "Invalid community ID");
    }

    const community = await prisma.community.findFirst({
      where: {
        id: communityId,
        isActive: true
      },
      include: {
        members: {
          where: { userId }
        },
        joinRequests: {
          where: { userId }
        }
      }
    });

    if (!community) {
      return sendError(res, 404, "Community not found");
    }

    if (community.members.length > 0) {
      return sendError(res, 409, "You are already a member");
    }

    if (community.privacy === "private") {
      if (community.joinRequests.length > 0) {
        return sendError(res, 409, "Join request already submitted");
      }

      await prisma.communityJoinRequest.create({
        data: {
          id: generateId(),
          communityId,
          userId
        }
      });

      return res.json({
        success: true,
        message: "Join request submitted"
      });
    }

    await prisma.communityMember.create({
      data: {
        id: generateId(),
        communityId,
        userId
      }
    });

    return res.json({
      success: true,
      message: "Joined community successfully"
    });
  } catch (error) {
    if (error.code === "P2002") {
      return sendError(res, 409, "You are already a member or have requested to join");
    }

    console.error("Join community error:", error);
    return sendError(res, 500, "Unable to join community");
  }
};

exports.leaveCommunity = async (req, res) => {
  try {
    const { communityId } = req.params;
    const userId = getUserId(req);

    if (!isValidId(communityId)) {
      return sendError(res, 400, "Invalid community ID");
    }

    const community = await prisma.community.findUnique({
      where: { id: communityId }
    });

    if (!community) {
      return sendError(res, 404, "Community not found");
    }

    if (community.createdById === userId) {
      return sendError(
        res,
        400,
        "Community creator cannot leave. Transfer ownership or delete the community."
      );
    }

    await prisma.$transaction([
      prisma.communityMember.deleteMany({
        where: { communityId, userId }
      }),
      prisma.communityModerator.deleteMany({
        where: { communityId, userId }
      }),
      prisma.communityJoinRequest.deleteMany({
        where: { communityId, userId }
      })
    ]);

    return res.json({
      success: true,
      message: "Left community successfully"
    });
  } catch (error) {
    console.error("Leave community error:", error);
    return sendError(res, 500, "Unable to leave community");
  }
};

exports.getJoinRequests = async (req, res) => {
  try {
    const { communityId } = req.params;

    if (!isValidId(communityId)) {
      return sendError(res, 400, "Invalid community ID");
    }

    const community = await prisma.community.findUnique({
      where: { id: communityId },
      include: {
        moderators: true
      }
    });

    if (!community) {
      return sendError(res, 404, "Community not found");
    }

    if (!canManage(community, req.user)) {
      return sendError(res, 403, "Not authorized");
    }

    const requests = await prisma.communityJoinRequest.findMany({
      where: { communityId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            profileImage: true,
            university: true
          }
        }
      },
      orderBy: {
        createdAt: "asc"
      }
    });

    return res.json({
      success: true,
      requests: requests.map(request => request.user)
    });
  } catch (error) {
    console.error("Get join requests error:", error);
    return sendError(res, 500, "Unable to fetch join requests");
  }
};

exports.respondToJoinRequest = async (req, res) => {
  try {
    const { communityId, userId } = req.params;
    const { action } = req.body;

    if (!isValidId(communityId) || !isValidId(userId)) {
      return sendError(res, 400, "Invalid community or user ID");
    }

    if (!["accept", "reject"].includes(action)) {
      return sendError(res, 400, "Action must be accept or reject");
    }

    const community = await prisma.community.findUnique({
      where: { id: communityId },
      include: {
        moderators: true
      }
    });

    if (!community) {
      return sendError(res, 404, "Community not found");
    }

    if (!canManage(community, req.user)) {
      return sendError(res, 403, "Not authorized");
    }

    const request = await prisma.communityJoinRequest.findUnique({
      where: {
        communityId_userId: {
          communityId,
          userId
        }
      }
    });

    if (!request) {
      return sendError(res, 404, "Join request not found");
    }

    await prisma.$transaction(async tx => {
      await tx.communityJoinRequest.delete({
        where: {
          communityId_userId: {
            communityId,
            userId
          }
        }
      });

      if (action === "accept") {
        await tx.communityMember.upsert({
          where: {
            communityId_userId: {
              communityId,
              userId
            }
          },
          create: {
            id: generateId(),
            communityId,
            userId
          },
          update: {}
        });
      }
    });

    return res.json({
      success: true,
      message: `Join request ${action}ed`
    });
  } catch (error) {
    console.error("Respond to join request error:", error);
    return sendError(res, 500, "Unable to process join request");
  }
};

exports.createPost = async (req, res) => {
  try {
    const { communityId } = req.params;
    const userId = getUserId(req);

    if (!isValidId(communityId)) {
      return sendError(res, 400, "Invalid community ID");
    }

    const community = await prisma.community.findFirst({
      where: {
        id: communityId,
        isActive: true
      },
      include: {
        members: {
          where: { userId }
        }
      }
    });

    if (!community) {
      return sendError(res, 404, "Community not found");
    }

    if (community.members.length === 0 && !isAdmin(req)) {
      return sendError(
        res,
        403,
        "Join the community before posting"
      );
    }

    const content = typeof req.body.content === "string"
      ? req.body.content.trim()
      : "";

    if (!content || content.length > 5000) {
      return sendError(
        res,
        400,
        "Post must contain 1 to 5000 characters"
      );
    }

    const post = await prisma.communityPost.create({
      data: {
        id: generateId(),
        communityId,
        authorId: userId,
        content,
        image: req.body.image || ""
      },
      include: postInclude
    });

    return res.status(201).json({
      success: true,
      message: "Post created successfully",
      post: formatPost(post, userId)
    });
  } catch (error) {
    console.error("Create post error:", error);
    return sendError(res, 500, "Unable to create post");
  }
};

exports.getPosts = async (req, res) => {
  try {
    const { communityId } = req.params;
    const userId = getUserId(req);

    if (!isValidId(communityId)) {
      return sendError(res, 400, "Invalid community ID");
    }

    const community = await prisma.community.findFirst({
      where: {
        id: communityId,
        isActive: true
      },
      include: {
        members: {
          where: { userId }
        }
      }
    });

    if (!community) {
      return sendError(res, 404, "Community not found");
    }

    if (
      community.privacy === "private" &&
      community.members.length === 0 &&
      !isAdmin(req)
    ) {
      return sendError(
        res,
        403,
        "You must be a member to view posts"
      );
    }

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 20, 1),
      50
    );

    const where = { communityId };

    const [posts, total] = await Promise.all([
      prisma.communityPost.findMany({
        where,
        include: postInclude,
        orderBy: {
          createdAt: "desc"
        },
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.communityPost.count({ where })
    ]);

    return res.json({
      success: true,
      posts: posts.map(post => formatPost(post, userId)),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error("Get posts error:", error);
    return sendError(res, 500, "Unable to fetch posts");
  }
};

exports.toggleLike = async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = getUserId(req);

    if (!isValidId(postId)) {
      return sendError(res, 400, "Invalid post ID");
    }

    const post = await prisma.communityPost.findUnique({
      where: { id: postId },
      include: {
        community: {
          include: {
            members: {
              where: { userId }
            }
          }
        }
      }
    });

    if (!post) {
      return sendError(res, 404, "Post not found");
    }

    if (
      post.community.members.length === 0 &&
      !isAdmin(req)
    ) {
      return sendError(
        res,
        403,
        "Not authorized to like this post"
      );
    }

    const existingLike = await prisma.communityPostLike.findUnique({
      where: {
        postId_userId: {
          postId,
          userId
        }
      }
    });

    let liked;

    if (existingLike) {
      await prisma.communityPostLike.delete({
        where: {
          postId_userId: {
            postId,
            userId
          }
        }
      });
      liked = false;
    } else {
      await prisma.communityPostLike.create({
        data: {
          id: generateId(),
          postId,
          userId
        }
      });
      liked = true;
    }

    const likesCount = await prisma.communityPostLike.count({
      where: { postId }
    });

    return res.json({
      success: true,
      liked,
      likesCount
    });
  } catch (error) {
    if (error.code === "P2002") {
      return sendError(res, 409, "Post already liked");
    }

    console.error("Toggle like error:", error);
    return sendError(res, 500, "Unable to update like");
  }
};

exports.addComment = async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = getUserId(req);

    if (!isValidId(postId)) {
      return sendError(res, 400, "Invalid post ID");
    }

    const post = await prisma.communityPost.findUnique({
      where: { id: postId },
      include: {
        community: {
          include: {
            members: {
              where: { userId }
            }
          }
        }
      }
    });

    if (!post) {
      return sendError(res, 404, "Post not found");
    }

    if (
      post.community.members.length === 0 &&
      !isAdmin(req)
    ) {
      return sendError(
        res,
        403,
        "Not authorized to comment"
      );
    }

    const commentText = typeof req.body.text === "string"
      ? req.body.text.trim()
      : "";

    if (!commentText || commentText.length > 1000) {
      return sendError(
        res,
        400,
        "Comment must contain 1 to 1000 characters"
      );
    }

    await prisma.communityPostComment.create({
      data: {
        id: generateId(),
        postId,
        userId,
        text: commentText
      }
    });

    const comments = await prisma.communityPostComment.findMany({
      where: { postId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            profileImage: true
          }
        }
      },
      orderBy: {
        createdAt: "asc"
      }
    });

    return res.status(201).json({
      success: true,
      message: "Comment added successfully",
      comments
    });
  } catch (error) {
    console.error("Add comment error:", error);
    return sendError(res, 500, "Unable to add comment");
  }
};

exports.deleteCommunity = async (req, res) => {
  try {
    const { communityId } = req.params;

    if (!isValidId(communityId)) {
      return sendError(res, 400, "Invalid community ID");
    }

    const community = await prisma.community.findUnique({
      where: { id: communityId }
    });

    if (!community) {
      return sendError(res, 404, "Community not found");
    }

    if (
      community.createdById !== getUserId(req) &&
      !isAdmin(req)
    ) {
      return sendError(
        res,
        403,
        "Only the creator or admin can delete this community"
      );
    }

    await prisma.community.delete({
      where: { id: communityId }
    });

    return res.json({
      success: true,
      message: "Community and its posts deleted successfully"
    });
  } catch (error) {
    console.error("Delete community error:", error);
    return sendError(res, 500, "Unable to delete community");
  }
};
