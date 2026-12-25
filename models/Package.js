
import mongoose from "mongoose";

const menuItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Menu item name is required"],
      trim: true,
    },

    image: {
      type: String,
      default: "",
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    foodCategory: {
      type: String,
      required: [true, "Food category is required"],
      enum: ["Main Course", "Appetizer", "Dessert", "Beverage"],
    },
  },
  {
    _id: true,
  }
);

const packageSchema = new mongoose.Schema(
  {
    manager: {
      type: String,
      required: [true, "Manager ID is required"],
    },

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Package category is required"],
    },

    name: {
      type: String,
      required: [true, "Package name is required"],
      trim: true,
    },

    description: {
      type: String,
      required: [true, "Package description is required"],
      trim: true,
    },

    image: {
      type: String,
      required: [true, "Package image is required"],
    },

    images: {
      type: [String],
      default: [],
    },

    pricePerPerson: {
      type: Number,
      required: [true, "Price per person is required"],
      min: [0, "Price cannot be negative"],
    },

    minGuests: {
      type: Number,
      required: [true, "Minimum guest count is required"],
      min: [1, "Minimum guests must be at least 1"],
    },

    menuItems: {
      type: [menuItemSchema],
      default: [],
    },

    additionalInfo: {
      type: String,
      default: "",
      trim: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const Package = mongoose.model("Package", packageSchema);

export default Package;
