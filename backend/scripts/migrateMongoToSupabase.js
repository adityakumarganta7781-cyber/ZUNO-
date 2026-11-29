
require("dotenv").config();

const mongoose = require("mongoose");
const crypto = require("crypto");
const { prisma } = require("../config/prisma");

const model = (name) => require(`../models/${name}`);

const models = {
  University: model("University"),
  User: model("User"),
  Community: model("Community"),
  CommunityPost: model("CommunityPost"),
  Connection: model("Connection"),
  Conversation: model("Conversation"),
  Message: model("Message"),
  Event: model("Event"),
  Marketplace: model("Marketplace"),
  Notification: model("Notification"),
  Project: model("Project"),
  Resource: model("Resource"),
  Startup: model("Startup")
};

const id = (value) => {
  if (value == null) return null;
  if (typeof value === "string") return value;
  if (typeof value.toHexString === "function") return value.toHexString();
  if (value._id) return id(value._id);
  if (typeof value.id === "string") return value.id;
  return String(value);
};

const makeId = (value) =>
  crypto.createHash("sha256").update(String(value)).digest("hex").slice(0, 24);

const arr = (value) => Array.isArray(value) ? value : [];

const asDate = (value, fallback = new Date()) => {
  if (!value) return fallback;
  const result = new Date(value);
  return Number.isNaN(result.getTime()) ? fallback : result;
};

const optionalDate = (value) => value ? asDate(value) : null;

const records = async (name) =>
  models[name].collection.find({}).toArray();

async function save(delegate, data) {
  await prisma[delegate].upsert({
    where: { id: data.id },
    create: data,
    update: data
  });
}

async function migrate() {
  if (!process.env.MONGO_URI || !process.env.DATABASE_URL) {
    throw new Error(
      "MONGO_URI or DATABASE_URL is missing from backend/.env"
    );
  }

  console.log("Connecting to MongoDB...");
  await mongoose.connect(process.env.MONGO_URI);
  console.log("MongoDB connected.");

  console.log("Reading MongoDB records...");

  const data = {};
  for (const name of Object.keys(models)) {
    data[name] = await records(name);
    console.log(`${name}: ${data[name].length}`);
  }

  const userIds = new Set(data.User.map((u) => id(u._id)));
  const universityIds = new Set(data.University.map((u) => id(u._id)));
  const communityIds = new Set(data.Community.map((c) => id(c._id)));
  const conversationIds = new Set(data.Conversation.map((c) => id(c._id)));
  const eventIds = new Set(data.Event.map((e) => id(e._id)));
  const projectIds = new Set(data.Project.map((p) => id(p._id)));
  const marketplaceIds = new Set(data.Marketplace.map((m) => id(m._id)));
  const resourceIds = new Set(data.Resource.map((r) => id(r._id)));

  const validUser = (value) => userIds.has(id(value));
  const validUniversity = (value) => universityIds.has(id(value));

  // 1. UNIVERSITIES
  console.log("\nMigrating universities...");

  for (const u of data.University) {
    await save("university", {
      id: id(u._id),
      name: u.name,
      code: u.code,
      country: u.country,
      state: u.state || "",
      city: u.city || "",
      district: u.district || "",
      category: u.category || "",
      institutionType: u.institutionType || "",
      ownership: u.ownership || "",
      courses: arr(u.courses),
      admissionExams: arr(u.admissionExams),
      accreditation: arr(u.accreditation),
      website: u.website || "",
      logo: u.logo || "",
      description: u.description || "",
      establishedYear: u.establishedYear ?? null,
      isActive: u.isActive ?? true,
      createdAt: asDate(u.createdAt),
      updatedAt: asDate(u.updatedAt)
    });
  }

  // 2. USERS AND EMBEDDED USER DATA
  console.log("Migrating users and account settings...");

  const usernames = new Set();

  for (const u of data.User) {
    const userId = id(u._id);
    let username = u.username?.trim() || null;

    if (username && usernames.has(username.toLowerCase())) {
      console.log(`Duplicate username skipped: ${username}`);
      username = null;
    }

    if (username) usernames.add(username.toLowerCase());

    await save("user", {
      id: userId,
      name: u.name,
      username,
      email: u.email,
      password: u.password,
      phone: u.phone || "",
      emailVerified: u.emailVerified ?? false,
      university: u.university || "",
      universityId: validUniversity(u.universityId)
        ? id(u.universityId)
        : null,
      course: u.course || "",
      year: u.year || "",
      bio: u.bio || "",
      website: u.website || "",
      skills: arr(u.skills),
      interests: arr(u.interests),
      profileImage: u.profileImage || "",
      twoFactorEnabled: u.twoFactorEnabled ?? false,
      role: u.role || "student",
      isActive: u.isActive ?? true,
      passwordChangedAt: optionalDate(u.passwordChangedAt),
      createdAt: asDate(u.createdAt),
      updatedAt: asDate(u.updatedAt)
    });

    const pref = u.preferences || {};

    const preferenceData = {
      emailNotifications: pref.emailNotifications ?? true,
      platformNotifications: pref.platformNotifications ?? true,
      eventUpdates: pref.eventUpdates ?? true,
      connectionRequests: pref.connectionRequests ?? true,
      startupUpdates: pref.startupUpdates ?? true,
      publicProfile: pref.publicProfile ?? true,
      showUniversity: pref.showUniversity ?? true,
      showEmail: pref.showEmail ?? false,
      language: pref.language || "English"
    };

    await prisma.userPreference.upsert({
      where: { userId },
      create: {
        id: makeId(`preference-${userId}`),
        userId,
        ...preferenceData
      },
      update: preferenceData
    });

    const emailOtp = u.emailVerificationOtp || {};
    const resetOtp = u.passwordResetOtp || {};
    const changeOtp = u.passwordChangeOtp || {};

    const otpData = {
      emailVerificationHash: emailOtp.hash || null,
      emailVerificationExpires: optionalDate(emailOtp.expiresAt),
      emailVerificationAttempts: emailOtp.attempts || 0,
      emailVerificationSentAt: optionalDate(emailOtp.lastSentAt),
      passwordResetHash: resetOtp.hash || null,
      passwordResetExpires: optionalDate(resetOtp.expiresAt),
      passwordResetAttempts: resetOtp.attempts || 0,
      passwordResetSentAt: optionalDate(resetOtp.lastSentAt),
      passwordChangeHash: changeOtp.hash || null,
      passwordChangeExpires: optionalDate(changeOtp.expiresAt),
      passwordChangeAttempts: changeOtp.attempts || 0,
      passwordChangeSentAt: optionalDate(changeOtp.lastSentAt)
    };

    await prisma.userOtp.upsert({
      where: { userId },
      create: {
        id: makeId(`otp-${userId}`),
        userId,
        ...otpData
      },
      update: otpData
    });

    const twoFactorData = {
      secret: u.twoFactorSecret || null,
      pendingSecret: u.twoFactorPendingSecret || null,
      recoveryCodes: arr(u.recoveryCodes)
    };

    await prisma.userTwoFactor.upsert({
      where: { userId },
      create: {
        id: makeId(`twofactor-${userId}`),
        userId,
        ...twoFactorData
      },
      update: twoFactorData
    });

    const seenSessions = new Set();

    for (const session of arr(u.sessions)) {
      if (!session.sessionId || seenSessions.has(session.sessionId)) continue;
      seenSessions.add(session.sessionId);

      const sessionData = {
        userId,
        sessionId: session.sessionId,
        device: session.device || "Unknown device",
        ipAddress: session.ipAddress || "",
        createdAt: asDate(session.createdAt),
        lastActiveAt: asDate(session.lastActiveAt)
      };

      await prisma.userSession.upsert({
        where: {
          userId_sessionId: {
            userId,
            sessionId: session.sessionId
          }
        },
        create: {
          id: makeId(`session-${userId}-${session.sessionId}`),
          ...sessionData
        },
        update: sessionData
      });
    }
  }

  // 3. COMMUNITIES AND MEMBERS
  console.log("Migrating communities...");

  for (const c of data.Community) {
    if (!validUser(c.createdBy)) continue;

    const communityId = id(c._id);

    await save("community", {
      id: communityId,
      name: c.name,
      description: c.description || "",
      category: c.category || "",
      coverImage: c.coverImage || "",
      createdById: id(c.createdBy),
      privacy: c.privacy || "public",
      isActive: c.isActive ?? true,
      createdAt: asDate(c.createdAt),
      updatedAt: asDate(c.updatedAt)
    });

    for (const member of new Set(arr(c.members).map(id))) {
      if (!validUser(member)) continue;

      await save("communityMember", {
        id: makeId(`community-member-${communityId}-${member}`),
        communityId,
        userId: member,
        joinedAt: asDate(c.createdAt)
      });
    }

    for (const moderator of new Set(arr(c.moderators).map(id))) {
      if (!validUser(moderator)) continue;

      await save("communityModerator", {
        id: makeId(`community-moderator-${communityId}-${moderator}`),
        communityId,
        userId: moderator
      });
    }

    for (const request of new Set(arr(c.joinRequests).map(id))) {
      if (!validUser(request)) continue;

      await save("communityJoinRequest", {
        id: makeId(`community-request-${communityId}-${request}`),
        communityId,
        userId: request,
        createdAt: asDate(c.createdAt)
      });
    }
  }

  // 4. CONNECTIONS
  console.log("Migrating connections...");

  const connectionPairs = new Set();

  for (const c of data.Connection) {
    if (!validUser(c.requester) || !validUser(c.recipient)) continue;

    const requesterId = id(c.requester);
    const recipientId = id(c.recipient);
    const pair = `${requesterId}-${recipientId}`;

    if (connectionPairs.has(pair)) continue;
    connectionPairs.add(pair);

    await save("connection", {
      id: id(c._id),
      requesterId,
      recipientId,
      status: c.status || "pending",
      createdAt: asDate(c.createdAt),
      updatedAt: asDate(c.updatedAt)
    });
  }

  // 5. CONVERSATIONS AND PARTICIPANTS
  console.log("Migrating conversations...");

  for (const c of data.Conversation) {
    const conversationId = id(c._id);

    await save("conversation", {
      id: conversationId,
      lastMessageId: null,
      createdAt: asDate(c.createdAt),
      updatedAt: asDate(c.updatedAt)
    });

    for (const participant of new Set(arr(c.participants).map(id))) {
      if (!validUser(participant)) continue;

      await save("conversationParticipant", {
        id: makeId(`conversation-participant-${conversationId}-${participant}`),
        conversationId,
        userId: participant
      });
    }
  }

  // 6. EVENTS AND REGISTRATIONS
  console.log("Migrating events...");

  for (const e of data.Event) {
    if (!validUser(e.organizer)) continue;

    const eventId = id(e._id);

    await save("event", {
      id: eventId,
      title: e.title,
      description: e.description || null,
      category: e.category,
      bannerImage: e.bannerImage || null,
      startDate: asDate(e.startDate),
      endDate: optionalDate(e.endDate),
      venue: e.venue || null,
      mode: e.mode || "Offline",
      meetingLink: e.meetingLink || null,
      university: e.university || null,
      universityId: validUniversity(e.universityId)
        ? id(e.universityId)
        : null,
      organizerId: id(e.organizer),
      organizerName: e.organizerName || null,
      capacity: e.capacity ?? 100,
      status: e.status || "Published",
      registrationDeadline: optionalDate(e.registrationDeadline),
      tags: arr(e.tags),
      createdAt: asDate(e.createdAt),
      updatedAt: asDate(e.updatedAt)
    });

    const registeredUsers = new Set();

    for (const registration of arr(e.registrations)) {
      if (!validUser(registration.user)) continue;

      const userId = id(registration.user);
      if (registeredUsers.has(userId)) continue;
      registeredUsers.add(userId);

      await save("eventRegistration", {
        id: makeId(`event-registration-${eventId}-${userId}`),
        eventId,
        userId,
        registeredAt: asDate(registration.registeredAt)
      });
    }
  }

  // 7. PROJECTS, MEMBERS AND LIKES
  console.log("Migrating projects...");

  for (const p of data.Project) {
    if (!validUser(p.owner)) continue;

    const projectId = id(p._id);

    await save("project", {
      id: projectId,
      title: p.title,
      description: p.description || null,
      category: p.category,
      domain: p.domain || null,
      technologies: arr(p.technologies),
      skills: arr(p.skills),
      status: p.status || "Planning",
      difficulty: p.difficulty || "Beginner",
      teamSize: p.teamSize ?? 1,
      lookingForMembers: p.lookingForMembers ?? false,
      ownerId: id(p.owner),
      imageUrl: p.imageUrl || null,
      repositoryUrl: p.repositoryUrl || null,
      liveUrl: p.liveUrl || null,
      isPublished: p.isPublished ?? true,
      createdAt: asDate(p.createdAt),
      updatedAt: asDate(p.updatedAt)
    });

    for (const member of new Set(arr(p.teamMembers).map(id))) {
      if (!validUser(member)) continue;

      await save("projectTeamMember", {
        id: makeId(`project-member-${projectId}-${member}`),
        projectId,
        userId: member,
        joinedAt: asDate(p.createdAt)
      });
    }

    for (const userId of new Set(arr(p.likes).map(id))) {
      if (!validUser(userId)) continue;

      await save("projectLike", {
        id: makeId(`project-like-${projectId}-${userId}`),
        projectId,
        userId,
        createdAt: asDate(p.createdAt)
      });
    }
  }

  // 8. MARKETPLACE AND SAVED ITEMS
  console.log("Migrating marketplace...");

  for (const m of data.Marketplace) {
    if (!validUser(m.owner)) continue;

    const marketplaceId = id(m._id);

    await save("marketplace", {
      id: marketplaceId,
      title: m.title,
      description: m.description || null,
      category: m.category,
      type: m.type || "sell",
      unit: m.unit || "day",
      price: m.price ?? 0,
      currency: m.currency || "INR",
      contact: m.contact || null,
      ownerId: id(m.owner),
      isActive: m.isActive ?? true,
      createdAt: asDate(m.createdAt),
      updatedAt: asDate(m.updatedAt)
    });

    for (const userId of new Set(arr(m.savedBy).map(id))) {
      if (!validUser(userId)) continue;

      await save("marketplaceSavedItem", {
        id: makeId(`marketplace-saved-${marketplaceId}-${userId}`),
        marketplaceId,
        userId,
        createdAt: asDate(m.createdAt)
      });
    }
  }

  // 9. RESOURCES AND BOOKMARKS
  console.log("Migrating resources...");

  for (const r of data.Resource) {
    if (!validUser(r.uploadedBy)) continue;

    const resourceId = id(r._id);

    await save("resource", {
      id: resourceId,
      title: r.title,
      description: r.description || null,
      category: r.category,
      subject: r.subject || null,
      tags: arr(r.tags),
      resourceType: r.resourceType || "other",
      resourceUrl: r.resourceUrl || null,
      uploadedById: id(r.uploadedBy),
      downloads: r.downloads ?? 0,
      isPublished: r.isPublished ?? true,
      createdAt: asDate(r.createdAt),
      updatedAt: asDate(r.updatedAt)
    });

    for (const userId of new Set(arr(r.bookmarks).map(id))) {
      if (!validUser(userId)) continue;

      await save("resourceBookmark", {
        id: makeId(`resource-bookmark-${resourceId}-${userId}`),
        resourceId,
        userId,
        createdAt: asDate(r.createdAt)
      });
    }
  }

  // 10. STARTUPS
  console.log("Migrating startups...");

  for (const s of data.Startup) {
    if (!validUser(s.founder)) continue;

    await save("startup", {
      id: id(s._id),
      name: s.name,
      tagline: s.tagline || null,
      description: s.description,
      industry: s.industry,
      stage: s.stage,
      university: s.university || null,
      website: s.website || null,
      founderId: id(s.founder),
      createdAt: asDate(s.createdAt),
      updatedAt: asDate(s.updatedAt)
    });
  }

  // 11. NOTIFICATIONS
  console.log("Migrating notifications...");

  for (const n of data.Notification) {
    if (!validUser(n.recipient)) continue;

    await save("notification", {
      id: id(n._id),
      recipientId: id(n.recipient),
      senderId: validUser(n.sender) ? id(n.sender) : null,
      type: n.type || "system",
      title: n.title,
      message: n.message,
      link: n.link || null,
      isRead: n.isRead ?? false,
      createdAt: asDate(n.createdAt),
      updatedAt: asDate(n.updatedAt)
    });
  }

  // 12. COMMUNITY POSTS, LIKES AND COMMENTS
  console.log("Migrating community posts...");

  for (const p of data.CommunityPost) {
    if (!validUser(p.author)) continue;

    const postId = id(p._id);
    const communityId = id(p.community);

    if (!communityIds.has(communityId)) continue;

    await save("communityPost", {
      id: postId,
      communityId,
      authorId: id(p.author),
      content: p.content,
      image: p.image || null,
      createdAt: asDate(p.createdAt),
      updatedAt: asDate(p.updatedAt)
    });

    for (const userId of new Set(arr(p.likes).map(id))) {
      if (!validUser(userId)) continue;

      await save("communityPostLike", {
        id: makeId(`post-like-${postId}-${userId}`),
        postId,
        userId,
        createdAt: asDate(p.createdAt)
      });
    }

    let commentIndex = 0;

    for (const comment of arr(p.comments)) {
      if (!validUser(comment.user)) continue;

      commentIndex++;

      await save("communityPostComment", {
        id: makeId(`post-comment-${postId}-${commentIndex}`),
        postId,
        userId: id(comment.user),
        text: comment.text,
        createdAt: asDate(comment.createdAt)
      });
    }
  }

  // 13. MESSAGES
  console.log("Migrating messages...");

  for (const m of data.Message) {
    if (!validUser(m.sender) || !validUser(m.receiver)) continue;

    const conversationId = id(m.conversation);

    if (!conversationIds.has(conversationId)) continue;

    await save("message", {
      id: id(m._id),
      conversationId,
      senderId: id(m.sender),
      receiverId: id(m.receiver),
      text: m.text,
      isRead: m.isRead ?? false,
      readAt: optionalDate(m.readAt),
      createdAt: asDate(m.createdAt),
      updatedAt: asDate(m.updatedAt)
    });
  }

  // 14. RESTORE LAST MESSAGE REFERENCES
  console.log("Restoring conversation last messages...");

  for (const c of data.Conversation) {
    if (!c.lastMessage) continue;

    const conversationId = id(c._id);
    const lastMessageId = id(c.lastMessage);

    await prisma.conversation.updateMany({
      where: { id: conversationId },
      data: { lastMessageId }
    });
  }

  console.log("\n====================================");
  console.log("MIGRATION COMPLETED SUCCESSFULLY");
  console.log("MongoDB data was not deleted or modified.");
  console.log("====================================");
}

migrate()
  .catch((error) => {
    console.error("\nMIGRATION FAILED:");
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();

    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
