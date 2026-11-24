
const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000
    },
    category: {
      type: String,
      required: true,
      trim: true
    },
    domain: {
      type: String,
      default: "",
      trim: true
    },
    technologies: {
      type: [String],
      default: []
    },
    skills: {
      type: [String],
      default: []
    },
    status: {
      type: String,
      enum: ["Planning", "In Progress", "Completed", "On Hold"],
      default: "Planning"
    },
    difficulty: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced"],
      default: "Beginner"
    },
    teamSize: {
      type: Number,
      default: 1,
      min: 1
    },
    lookingForMembers: {
      type: Boolean,
      default: false
    },
    teamMembers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    ],
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    imageUrl: {
      type: String,
      default: ""
    },
    repositoryUrl: {
      type: String,
      default: ""
    },
    liveUrl: {
      type: String,
      default: ""
    },
    isPublished: {
      type: Boolean,
      default: true
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    ]
  },
  {
    timestamps: true
  }
);

projectSchema.index({
  title: "text",
  description: "text",
  category: "text",
  domain: "text",
  technologies: "text"
});

module.exports = mongoose.model("Project", projectSchema);
