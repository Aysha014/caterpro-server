
import { db } from "../config/mongoClient.js";
import { ObjectId } from "mongodb";

const getUserId = (req) => new ObjectId(req.user.id);

const profileFields = {
  name: 1,
  email: 1,
  phone: 1,
  role: 1,
  createdAt: 1,
  businessName: 1,
  businessDescription: 1,
  businessAddress: 1,
  businessImage: 1,
  businessPhone: 1,
};

// Get the logged-in customer's or manager's profile
export const getMyProfile = async (req, res) => {
  try {
    const user = await db.collection("users").findOne(
      { _id: getUserId(req) },
      { projection: profileFields }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Profile not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone || "",
        role: user.role,
        createdAt: user.createdAt,

        businessName: user.businessName || "",
        businessDescription: user.businessDescription || "",
        businessAddress: user.businessAddress || "",
        businessImage: user.businessImage || "",
        businessPhone: user.businessPhone || "",
      },
    });
  } catch (error) {
    console.error("Get profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load profile.",
    });
  }
};

// Update the logged-in customer's or manager's profile
export const updateMyProfile = async (req, res) => {
  try {
    const { name, phone } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Name is required.",
      });
    }

    if (name.trim().length < 2 || name.trim().length > 80) {
      return res.status(400).json({
        success: false,
        message: "Name must be between 2 and 80 characters.",
      });
    }

    const cleanPhone = phone === undefined ? "" : phone.trim();

    if (phone !== undefined && typeof phone !== "string") {
      return res.status(400).json({
        success: false,
        message: "Phone number must be text.",
      });
    }

    if (cleanPhone.length > 20) {
      return res.status(400).json({
        success: false,
        message: "Phone number cannot exceed 20 characters.",
      });
    }

    if (cleanPhone && !/^[+0-9()\-\s]+$/.test(cleanPhone)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid phone number.",
      });
    }

    const updateData = {
      name: name.trim(),
      phone: cleanPhone,
      updatedAt: new Date(),
    };

    // Managers can also update their business information.
    if (req.user.role === "manager") {
      const businessFields = [
        "businessName",
        "businessDescription",
        "businessAddress",
        "businessImage",
        "businessPhone",
      ];

      for (const field of businessFields) {
        if (req.body[field] !== undefined) {
          if (typeof req.body[field] !== "string") {
            return res.status(400).json({
              success: false,
              message: `${field} must be text.`,
            });
          }

          const value = req.body[field].trim();

          if (value.length > 2000) {
            return res.status(400).json({
              success: false,
              message: `${field} cannot exceed 2000 characters.`,
            });
          }

          updateData[field] = value;
        }
      }

      if (
        updateData.businessPhone &&
        !/^[+0-9()\-\s]+$/.test(updateData.businessPhone)
      ) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid business phone number.",
        });
      }
    }

    const result = await db.collection("users").updateOne(
      { _id: getUserId(req) },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Profile not found.",
      });
    }

    const updatedUser = await db.collection("users").findOne(
      { _id: getUserId(req) },
      { projection: profileFields }
    );

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      data: {
        id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone || "",
        role: updatedUser.role,
        createdAt: updatedUser.createdAt,

        businessName: updatedUser.businessName || "",
        businessDescription: updatedUser.businessDescription || "",
        businessAddress: updatedUser.businessAddress || "",
        businessImage: updatedUser.businessImage || "",
        businessPhone: updatedUser.businessPhone || "",
      },
    });
  } catch (error) {
    console.error("Update profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update profile.",
    });
  }
};
