
const { prisma } = require("../config/prisma");
const cloudinary = require("../config/cloudinary");

const defaultPreferences = {
  emailNotifications: true,
  platformNotifications: true,
  eventUpdates: true,
  connectionRequests: true,
  startupUpdates: true,
  publicProfile: true,
  showUniversity: true,
  showEmail: false,
  language: "English"
};

const preferenceFields = Object.keys(defaultPreferences);

const getUserData = (user) => ({
  id: user.id,
  name: user.name,
  username: user.username,
  email: user.email,
  phone: user.phone,
  university: user.university,
  course: user.course,
  year: user.year,
  bio: user.bio,
  website: user.website,
  skills: user.skills || [],
  interests: user.interests || [],
  profileImage: user.profileImage,
  preferences: {
    ...defaultPreferences,
    ...(user.preferences || {})
  },
  role: user.role
});

const getUserWithPreferences = async (userId) => {
  return prisma.user.findUnique({
    where: { id: userId },
    include: { preferences: true }
  });
};

exports.getProfile = async (req, res) => {
  try {
    const user = await getUserWithPreferences(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    return res.status(200).json({
      success: true,
      user: getUserData(user)
    });
  } catch (error) {
    console.error("Get profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch profile"
    });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const user = await getUserWithPreferences(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    const stringFields = [
      "name",
      "username",
      "university",
      "course",
      "year",
      "bio",
      "website"
    ];

    const maxLengths = {
      name: 80,
      username: 30,
      university: 120,
      course: 120,
      year: 40,
      bio: 500,
      website: 300
    };

    const updateData = {};

    for (const field of stringFields) {
      if (req.body[field] !== undefined) {
        if (typeof req.body[field] !== "string") {
          return res.status(400).json({
            success: false,
            message: `Invalid value for ${field}`
          });
        }

        const value = req.body[field].trim();

        if (value.length > maxLengths[field]) {
          return res.status(400).json({
            success: false,
            message: `${field} is too long`
          });
        }

        updateData[field] = value;
      }
    }

    const updatedName = updateData.name ?? user.name;

    if (
      typeof updatedName !== "string" ||
      updatedName.trim().length < 2
    ) {
      return res.status(400).json({
        success: false,
        message: "Name must contain at least 2 characters"
      });
    }

    if (req.body.skills !== undefined) {
      if (
        !Array.isArray(req.body.skills) ||
        !req.body.skills.every(item => typeof item === "string")
      ) {
        return res.status(400).json({
          success: false,
          message: "Skills must be an array of text values"
        });
      }

      updateData.skills = req.body.skills;
    }

    if (req.body.interests !== undefined) {
      if (
        !Array.isArray(req.body.interests) ||
        !req.body.interests.every(item => typeof item === "string")
      ) {
        return res.status(400).json({
          success: false,
          message: "Interests must be an array of text values"
        });
      }

      updateData.interests = req.body.interests;
    }

    let updatedPreferences = null;

    if (req.body.preferences !== undefined) {
      if (
        !req.body.preferences ||
        typeof req.body.preferences !== "object" ||
        Array.isArray(req.body.preferences)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid preferences"
        });
      }

      updatedPreferences = {
        ...defaultPreferences,
        ...(user.preferences || {})
      };

      for (const field of preferenceFields) {
        if (req.body.preferences[field] !== undefined) {
          updatedPreferences[field] = req.body.preferences[field];
        }
      }

      for (const field of preferenceFields) {
        if (
          field !== "language" &&
          typeof updatedPreferences[field] !== "boolean"
        ) {
          return res.status(400).json({
            success: false,
            message: `Invalid value for ${field}`
          });
        }
      }

      if (
        !["English", "Telugu", "Hindi"].includes(
          updatedPreferences.language
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid language selection"
        });
      }
    }

    await prisma.$transaction(async (tx) => {
      if (Object.keys(updateData).length > 0) {
        await tx.user.update({
          where: { id: req.user.id },
          data: updateData
        });
      }

      if (updatedPreferences) {
        await tx.userPreference.upsert({
          where: { userId: req.user.id },
          create: {
            id: require("crypto").randomBytes(12).toString("hex"),
            userId: req.user.id,
            ...updatedPreferences
          },
          update: updatedPreferences
        });
      }
    });

    const refreshedUser = await getUserWithPreferences(req.user.id);

    return res.status(200).json({
      success: true,
      message: "Settings updated successfully",
      user: getUserData(refreshedUser)
    });
  } catch (error) {
    console.error("Update profile error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "Username is already taken"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Settings update failed"
    });
  }
};

exports.uploadProfilePhoto = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please choose an image to upload"
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    const uploadResult = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "zuno/profile-images",
          resource_type: "image",
          transformation: [
            {
              width: 600,
              height: 600,
              crop: "limit"
            },
            {
              quality: "auto",
              fetch_format: "auto"
            }
          ]
        },
        (error, result) => {
          if (error) {
            return reject(error);
          }

          resolve(result);
        }
      );

      uploadStream.end(req.file.buffer);
    });

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        profileImage: uploadResult.secure_url
      },
      include: {
        preferences: true
      }
    });

    return res.status(200).json({
      success: true,
      message: "Profile photo updated successfully",
      user: getUserData(updatedUser)
    });
  } catch (error) {
    console.error("Profile photo upload error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to upload profile photo"
    });
  }
};
