
import { db } from "../config/mongoClient.js";
import { ObjectId } from "mongodb";

// Get the logged-in customer's profile
export const getMyProfile = async (req, res) => {
  try {
    const user = await db.collection("users").findOne(
      { _id: new ObjectId(req.user.id) },
      {
        projection: {
          name: 1,
          email: 1,
          phone: 1,
          role: 1,
          createdAt: 1,
        },
      }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Customer profile not found.",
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
      },
    });
  } catch (error) {
    console.error("Get customer profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load customer profile.",
    });
  }
};

// Update the logged-in customer's profile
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

    if (phone !== undefined && typeof phone !== "string") {
      return res.status(400).json({
        success: false,
        message: "Phone number must be text.",
      });
    }

    const cleanPhone = (phone || "").trim();

    if (cleanPhone.length > 20) {
      return res.status(400).json({
        success: false,
        message: "Phone number cannot exceed 20 characters.",
      });
    }

    if (
      cleanPhone &&
      !/^[+0-9()\-\s]+$/.test(cleanPhone)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid phone number.",
      });
    }

    const result = await db.collection("users").updateOne(
      { _id: new ObjectId(req.user.id) },
      {
        $set: {
          name: name.trim(),
          phone: cleanPhone,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Customer profile not found.",
      });
    }

    const updatedUser = await db.collection("users").findOne(
      { _id: new ObjectId(req.user.id) },
      {
        projection: {
          name: 1,
          email: 1,
          phone: 1,
          role: 1,
          createdAt: 1,
        },
      }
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
      },
    });
  } catch (error) {
    console.error("Update customer profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update customer profile.",
    });
  }
};
