import "dotenv/config";
import mongoose from "mongoose";
import Package from "../models/Package.js";
import Category from "../models/Category.js";

const managerId = "6b2eaf01a36160dfea2bc8cf";
const categoryId = "6b2ea9c07e0473099ba2597e";

const packages = [
  {
    name: "Wedding Grand Feast",
    description: "An elegant wedding dining experience featuring traditional favorites and premium dishes.",
    image: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=900",
    pricePerPerson: 1800,
    minGuests: 100,
    menuItems: [
      { name: "Chicken Roast", foodCategory: "Main Course" },
      { name: "Beef Rezala", foodCategory: "Main Course" },
      { name: "Chicken Jhal Fry", foodCategory: "Main Course" },
      { name: "Jorda", foodCategory: "Dessert" },
      { name: "Borhani", foodCategory: "Beverage" }
    ]
  },
  {
    name: "Birthday Celebration",
    description: "A cheerful party menu with delicious food for birthdays and family celebrations.",
    image: "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=900",
    pricePerPerson: 750,
    minGuests: 20,
    menuItems: [
      { name: "Chicken BBQ", foodCategory: "Main Course" },
      { name: "Fried Rice", foodCategory: "Main Course" },
      { name: "Chicken Wings", foodCategory: "Appetizer" },
      { name: "Chocolate Cake", foodCategory: "Dessert" },
      { name: "Soft Drinks", foodCategory: "Beverage" }
    ]
  },
  {
    name: "Premium Buffet Dinner",
    description: "A premium buffet with a carefully selected menu for formal dinners and special events.",
    image: "https://images.unsplash.com/photo-1555244162-803834f70033?w=900",
    pricePerPerson: 1500,
    minGuests: 30,
    menuItems: [
      { name: "Kacchi Biryani", foodCategory: "Main Course" },
      { name: "Mutton Rezala", foodCategory: "Main Course" },
      { name: "Chicken Tikka", foodCategory: "Appetizer" },
      { name: "Firni", foodCategory: "Dessert" },
      { name: "Fresh Juice", foodCategory: "Beverage" }
    ]
  },
  {
    name: "Office Tea & Snacks",
    description: "A refreshing selection of tea-time snacks for meetings, workshops, and office gatherings.",
    image: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=900",
    pricePerPerson: 450,
    minGuests: 10,
    menuItems: [
      { name: "Chicken Sandwich", foodCategory: "Appetizer" },
      { name: "Vegetable Samosa", foodCategory: "Appetizer" },
      { name: "Chicken Patties", foodCategory: "Appetizer" },
      { name: "Assorted Cookies", foodCategory: "Dessert" },
      { name: "Milk Tea", foodCategory: "Beverage" }
    ]
  },
  {
    name: "Family Celebration",
    description: "A delicious family-style menu perfect for reunions, anniversaries, and intimate gatherings.",
    image: "https://images.unsplash.com/photo-1547592180-85f173990554?w=900",
    pricePerPerson: 1000,
    minGuests: 15,
    menuItems: [
      { name: "Chicken Roast", foodCategory: "Main Course" },
      { name: "Polao", foodCategory: "Main Course" },
      { name: "Beef Bhuna", foodCategory: "Main Course" },
      { name: "Salad", foodCategory: "Appetizer" },
      { name: "Firni", foodCategory: "Dessert" }
    ]
  }
];

if (!process.env.MONGODB_URI) {
  console.error("MONGODB_URI is missing from the environment.");
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MONGODB_URI);

  const categoryExists = await Category.exists({ _id: categoryId });

  if (!categoryExists) {
    throw new Error("Demo category not found. Check categoryId before seeding.");
  }

  let added = 0;
  let skipped = 0;

  for (const item of packages) {
    const result = await Package.updateOne(
      { name: item.name, manager: managerId },
      {
        $setOnInsert: {
          ...item,
          manager: managerId,
          category: categoryId,
          images: [item.image],
          isActive: true
        }
      },
      { upsert: true, runValidators: true }
    );

    if (result.upsertedCount > 0) added++;
    else skipped++;
  }

  console.log(`Demo packages added: ${added}`);
  console.log(`Already existed: ${skipped}`);
} catch (error) {
  console.error("Seeding failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
