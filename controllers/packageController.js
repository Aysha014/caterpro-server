
import mongoose from "mongoose";

import Package from "../models/Package.js";
import Category from "../models/Category.js";
import { db } from "../config/mongoClient.js";

// Get active packages with search, filtering, sorting, and pagination
export const getPackages = async (req, res) => {
  try {
    const {
      search = "",
      category,
      minPrice,
      maxPrice,
      sort = "newest",
      page = 1,
      limit = 9,
    } = req.query;

    const pageNumber = Math.max(1, parseInt(page, 10) || 1);
    const limitNumber = Math.min(50, Math.max(1, parseInt(limit, 10) || 9));

    const filter = { isActive: true };

    if (search.trim()) {
      filter.name = { $regex: search.trim(), $options: "i" };
    }

    if (category) {
      if (!mongoose.isValidObjectId(category)) {
        return res.status(400).json({
          success: false,
          message: "Invalid category ID",
        });
      }

      filter.category = category;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.pricePerPerson = {};

      if (minPrice !== undefined) {
        filter.pricePerPerson.$gte = Number(minPrice);
      }

      if (maxPrice !== undefined) {
        filter.pricePerPerson.$lte = Number(maxPrice);
      }

      if (
        Object.values(filter.pricePerPerson).some(
          (value) => !Number.isFinite(value) || value < 0
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid price range",
        });
      }

      if (
        minPrice !== undefined &&
        maxPrice !== undefined &&
        Number(minPrice) > Number(maxPrice)
      ) {
        return res.status(400).json({
          success: false,
          message: "Minimum price cannot exceed maximum price",
        });
      }
    }

    const sortOptions = {
      newest: { createdAt: -1 },
      "price-asc": { pricePerPerson: 1 },
      "price-desc": { pricePerPerson: -1 },
    };

    if (!sortOptions[sort]) {
      return res.status(400).json({
        success: false,
        message: "Invalid sort option",
      });
    }

    const [packages, total] = await Promise.all([
      Package.find(filter)
        .populate("category", "name image icon")
        .sort(sortOptions[sort])
        .skip((pageNumber - 1) * limitNumber)
        .limit(limitNumber),
      Package.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      count: packages.length,
      total,
      page: pageNumber,
      totalPages: Math.ceil(total / limitNumber),
      data: packages,
    });
  } catch (error) {
    console.error("Get packages error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve packages",
    });
  }
};

// Get single active package details with catering manager information
export const getPackageById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid package ID",
      });
    }

    const packageData = await Package.findOne({
      _id: req.params.id,
      isActive: true,
    }).populate("category", "name image icon");

    if (!packageData) {
      return res.status(404).json({
        success: false,
        message: "Package not found",
      });
    }

    const manager = await db.collection("users").findOne(
      {
        _id: new mongoose.Types.ObjectId(packageData.manager),
      },
      {
        projection: {
          name: 1,
          businessName: 1,
          businessDescription: 1,
          businessAddress: 1,
          businessImage: 1,
          image: 1,
        },
      }
    );

    return res.status(200).json({
      success: true,
      data: {
        ...packageData.toObject(),
        manager: manager
          ? {
              id: manager._id,
              name: manager.name,
              businessName: manager.businessName || "",
              businessDescription: manager.businessDescription || "",
              businessAddress: manager.businessAddress || "",
              businessImage: manager.businessImage || "",
              profileImage: manager.image || "",
            }
          : null,
      },
    });
  } catch (error) {
    console.error("Get package details error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve package",
    });
  }
};

// Get packages belonging to the logged-in manager
export const getMyPackages = async (req, res) => {
  try {
    const packages = await Package.find({
      manager: req.user.id,
    })
      .populate("category", "name image icon")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: packages.length,
      data: packages,
    });
  } catch (error) {
    console.error("Get manager packages error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve your packages",
    });
  }
};

// Get all packages for admin management
export const getAllPackages = async (req, res) => {
  try {
    const {
      search = "",
      category,
      status,
      sort = "newest",
      page = 1,
      limit = 9,
    } = req.query;

    const pageNumber = Math.max(1, parseInt(page, 10) || 1);
    const limitNumber = Math.min(50, Math.max(1, parseInt(limit, 10) || 9));

    const filter = {};

    if (search.trim()) {
      filter.name = { $regex: search.trim(), $options: "i" };
    }

    if (category) {
      if (!mongoose.isValidObjectId(category)) {
        return res.status(400).json({
          success: false,
          message: "Invalid category ID",
        });
      }

      filter.category = category;
    }

    if (status === "active") {
      filter.isActive = true;
    } else if (status === "inactive") {
      filter.isActive = false;
    } else if (status !== undefined && status !== "all") {
      return res.status(400).json({
        success: false,
        message: "Invalid package status",
      });
    }

    const sortOptions = {
      newest: { createdAt: -1 },
      "price-asc": { pricePerPerson: 1 },
      "price-desc": { pricePerPerson: -1 },
    };

    if (!sortOptions[sort]) {
      return res.status(400).json({
        success: false,
        message: "Invalid sort option",
      });
    }

    const [packages, total] = await Promise.all([
      Package.find(filter)
        .populate("category", "name image icon")
        .sort(sortOptions[sort])
        .skip((pageNumber - 1) * limitNumber)
        .limit(limitNumber),
      Package.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      count: packages.length,
      total,
      page: pageNumber,
      totalPages: Math.ceil(total / limitNumber),
      data: packages,
    });
  } catch (error) {
    console.error("Get all packages error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve all packages",
    });
  }
};

// Create a package
export const createPackage = async (req, res) => {
  try {
    const {
      category,
      name,
      description,
      image,
      images,
      pricePerPerson,
      minGuests,
      menuItems,
      additionalInfo,
    } = req.body;

    if (
      !category ||
      !name?.trim() ||
      !description?.trim() ||
      !image ||
      pricePerPerson === undefined ||
      minGuests === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required package information",
      });
    }

    if (!mongoose.isValidObjectId(category)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID",
      });
    }

    const categoryExists = await Category.findOne({
      _id: category,
      isActive: true,
    });

    if (!categoryExists) {
      return res.status(400).json({
        success: false,
        message: "Selected category does not exist or is inactive",
      });
    }

    const price = Number(pricePerPerson);
    const minimumGuests = Number(minGuests);

    if (!Number.isFinite(price) || price < 0) {
      return res.status(400).json({
        success: false,
        message: "Price per person must be a valid non-negative number",
      });
    }

    if (!Number.isInteger(minimumGuests) || minimumGuests < 1) {
      return res.status(400).json({
        success: false,
        message: "Minimum guest count must be a positive integer",
      });
    }

    if (images !== undefined && !Array.isArray(images)) {
      return res.status(400).json({
        success: false,
        message: "Images must be an array",
      });
    }

    if (menuItems !== undefined && !Array.isArray(menuItems)) {
      return res.status(400).json({
        success: false,
        message: "Menu items must be an array",
      });
    }

    const packageData = await Package.create({
      manager: req.user.id,
      category,
      name,
      description,
      image,
      images,
      pricePerPerson: price,
      minGuests: minimumGuests,
      menuItems,
      additionalInfo,
    });

    return res.status(201).json({
      success: true,
      message: "Package created successfully",
      data: packageData,
    });
  } catch (error) {
    console.error("Create package error:", error.message);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create package",
    });
  }
};

// Update package - managers can update their own, admins can update any
export const updatePackage = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid package ID",
      });
    }

    const packageFilter = {
      _id: req.params.id,
    };

    if (req.user.role === "manager") {
      packageFilter.manager = req.user.id;
    }

    const packageData = await Package.findOne(packageFilter);

    if (!packageData) {
      return res.status(404).json({
        success: false,
        message: "Package not found or you do not have permission",
      });
    }

    const allowedFields = [
      "category",
      "name",
      "description",
      "image",
      "images",
      "pricePerPerson",
      "minGuests",
      "menuItems",
      "additionalInfo",
    ];

    for (const field of allowedFields) {
      if (Object.hasOwn(req.body, field)) {
        packageData[field] = req.body[field];
      }
    }

    if (
      Object.hasOwn(req.body, "category") &&
      !mongoose.isValidObjectId(req.body.category)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID",
      });
    }

    if (Object.hasOwn(req.body, "category")) {
      const categoryExists = await Category.findOne({
        _id: req.body.category,
        isActive: true,
      });

      if (!categoryExists) {
        return res.status(400).json({
          success: false,
          message: "Selected category does not exist or is inactive",
        });
      }
    }

    if (
      Object.hasOwn(req.body, "pricePerPerson") &&
      (!Number.isFinite(Number(req.body.pricePerPerson)) ||
        Number(req.body.pricePerPerson) < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid price per person",
      });
    }

    if (
      Object.hasOwn(req.body, "minGuests") &&
      (!Number.isInteger(Number(req.body.minGuests)) ||
        Number(req.body.minGuests) < 1)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid minimum guest count",
      });
    }

    if (
      Object.hasOwn(req.body, "images") &&
      !Array.isArray(req.body.images)
    ) {
      return res.status(400).json({
        success: false,
        message: "Images must be an array",
      });
    }

    if (
      Object.hasOwn(req.body, "menuItems") &&
      !Array.isArray(req.body.menuItems)
    ) {
      return res.status(400).json({
        success: false,
        message: "Menu items must be an array",
      });
    }

    await packageData.save();

    return res.status(200).json({
      success: true,
      message: "Package updated successfully",
      data: packageData,
    });
  } catch (error) {
    console.error("Update package error:", error.message);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update package",
    });
  }
};

// Delete (deactivate) a package
export const deletePackage = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid package ID",
      });
    }

    const packageFilter = {
      _id: req.params.id,
    };

    if (req.user.role === "manager") {
      packageFilter.manager = req.user.id;
    }

    const packageData = await Package.findOne(packageFilter);

    if (!packageData) {
      return res.status(404).json({
        success: false,
        message: "Package not found or you do not have permission",
      });
    }

    packageData.isActive = false;
    await packageData.save();

    return res.status(200).json({
      success: true,
      message: "Package deactivated successfully",
    });
  } catch (error) {
    console.error("Delete package error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to delete package",
    });
  }
};

// Admin: Activate or deactivate a package
export const updatePackageVisibility = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid package ID",
      });
    }

    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false",
      });
    }

    const packageData = await Package.findByIdAndUpdate(
      req.params.id,
      { isActive },
      { new: true, runValidators: true }
    );

    if (!packageData) {
      return res.status(404).json({
        success: false,
        message: "Package not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Package ${isActive ? "activated" : "deactivated"} successfully`,
      data: packageData,
    });
  } catch (error) {
    console.error("Update package visibility error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update package visibility",
    });
  }
};
