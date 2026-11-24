
const mongoose = require("mongoose");

const marketplaceSchema = new mongoose.Schema(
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
      enum: ["digital", "services", "design", "books", "physical"]
    },
    type: {
      type: String,
      enum: ["sell", "rent"],
      default: "sell"
    },
    unit: {
      type: String,
      enum: ["day", "week", "month"],
      default: "day"
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    currency: {
      type: String,
      enum: ["INR", "USD", "EUR", "GBP"],
      default: "INR"
    },
    contact: {
      type: String,
      default: ""
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    savedBy: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }],
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

marketplaceSchema.index({ title: "text", description: "text" });
marketplaceSchema.index({ owner: 1, createdAt: -1 });
marketplaceSchema.index({ category: 1, isActive: 1 });

module.exports = mongoose.model("Marketplace", marketplaceSchema);
