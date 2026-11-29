
const { prisma } = require("../config/prisma");

const globalSearch = async (req, res) => {
  try {
    const query = String(req.query.q || "").trim();

    if (query.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Search query must contain at least 2 characters."
      });
    }

    if (query.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Search query cannot exceed 100 characters."
      });
    }

    const currentUserId = req.user?.id;

    const contains = (field) => ({
      [field]: {
        contains: query,
        mode: "insensitive"
      }
    });

    const arrayContains = (field) => ({
      [field]: {
        has: query
      }
    });

    const [students, universities, communities, resources] =
      await Promise.all([
        prisma.user.findMany({
          where: {
            ...(currentUserId
              ? { id: { not: currentUserId } }
              : {}),
            isActive: true,
            OR: [
              contains("name"),
              contains("university"),
              contains("course"),
              contains("bio"),
              arrayContains("skills"),
              arrayContains("interests")
            ]
          },
          select: {
            id: true,
            name: true,
            university: true,
            universityId: true,
            course: true,
            year: true,
            bio: true,
            skills: true,
            interests: true,
            profileImage: true
          },
          take: 5
        }),

        prisma.university.findMany({
          where: {
            isActive: true,
            OR: [
              contains("name"),
              contains("code"),
              contains("city"),
              contains("district"),
              contains("state"),
              contains("country"),
              contains("description"),
              contains("category"),
              contains("institutionType"),
              contains("ownership"),
              arrayContains("courses"),
              arrayContains("admissionExams"),
              arrayContains("accreditation")
            ]
          },
          select: {
            id: true,
            name: true,
            code: true,
            city: true,
            district: true,
            state: true,
            country: true,
            category: true,
            institutionType: true,
            ownership: true,
            courses: true,
            admissionExams: true,
            accreditation: true,
            description: true,
            logo: true,
            website: true,
            establishedYear: true
          },
          take: 20
        }),

        prisma.community.findMany({
          where: {
            isActive: true,
            privacy: "public",
            OR: [
              contains("name"),
              contains("description"),
              contains("category")
            ]
          },
          select: {
            id: true,
            name: true,
            description: true,
            category: true,
            coverImage: true,
            _count: {
              select: {
                members: true
              }
            }
          },
          take: 5
        }),

        prisma.resource.findMany({
          where: {
            isPublished: true,
            OR: [
              contains("title"),
              contains("description"),
              contains("category"),
              contains("subject"),
              arrayContains("tags")
            ]
          },
          include: {
            uploadedBy: {
              select: {
                name: true,
                profileImage: true
              }
            }
          },
          take: 5
        })
      ]);

    const posts = await prisma.communityPost.findMany({
      where: {
        content: {
          contains: query,
          mode: "insensitive"
        },
        community: {
          isActive: true,
          privacy: "public"
        }
      },
      include: {
        author: {
          select: {
            name: true,
            profileImage: true
          }
        },
        community: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      },
      take: 5
    });

    const results = {
      students: students.map((student) => ({
        id: student.id,
        type: "student",
        title: student.name,
        description: [
          student.course,
          student.university,
          student.year
        ]
          .filter(Boolean)
          .join(" · "),
        image: student.profileImage,
        href: `/details/student/${student.id}`
      })),

      universities: universities.map((university) => ({
        id: university.id,
        type: "university",
        title: university.name,
        description: [
          university.category,
          university.institutionType,
          university.city,
          university.district,
          university.state,
          university.country
        ]
          .filter(Boolean)
          .join(" · "),
        image: university.logo,
        category: university.category,
        institutionType: university.institutionType,
        ownership: university.ownership,
        courses: university.courses,
        admissionExams: university.admissionExams,
        accreditation: university.accreditation,
        website: university.website,
        establishedYear: university.establishedYear,
        href: `/details/university/${university.id}`
      })),

      communities: communities.map((community) => ({
        id: community.id,
        type: "community",
        title: community.name,
        description: community.description,
        category: community.category,
        image: community.coverImage,
        membersCount: community._count.members,
        href: `/details/community/${community.id}`
      })),

      posts: posts.map((post) => ({
        id: post.id,
        type: "post",
        title: post.author?.name || "Community Member",
        description: post.content,
        image: post.author?.profileImage || "",
        community: post.community?.name || "",
        communityId: post.community?.id,
        href: `/details/post/${post.id}?communityId=${post.community?.id}`
      })),

      resources: resources.map((resource) => ({
        id: resource.id,
        type: "resource",
        title: resource.title,
        description: resource.description,
        category: resource.category,
        subject: resource.subject,
        resourceType: resource.resourceType,
        resourceUrl: resource.resourceUrl,
        uploadedBy: resource.uploadedBy?.name || "ZUNO Member",
        href: `/details/resource/${resource.id}`
      }))
    };

    const totalResults = Object.values(results).reduce(
      (total, category) => total + category.length,
      0
    );

    return res.status(200).json({
      success: true,
      message: "Search completed successfully.",
      query,
      totalResults,
      results
    });
  } catch (error) {
    console.error("Global Search Error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while searching."
    });
  }
};

module.exports = { globalSearch };
