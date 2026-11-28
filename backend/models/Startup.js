
const mongoose = require("mongoose");

const startupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    tagline: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 20,
      maxlength: 2000
    },
    industry: {
      type: String,
      required: true,
      enum: [
        "Technology & AI",
        "Healthcare & Biotech",
        "Education",
        "Sustainability",
        "Research & Innovation",
        "Business & Finance",
        "Agriculture",
        "Social Impact",
        "Other"
      ]
    },
    stage: {
      type: String,
      required: true,
      enum: [
        "Idea Stage",
        "MVP Development",
        "Early Stage",
        "Growth Stage"
      ]
    },
    university: {
      type: String,
      trim: true,
      default: ""
    },
    website: {
      type: String,
      trim: true,
      default: ""
    },
    founder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Startup", startupSchema);
