const { PrismaPg } = require("@prisma/adapter-pg");
const { PrismaClient } = require("../generated/prisma");

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL
});

const prisma = new PrismaClient({
  adapter
});

const connectDB = async () => {
  try {
    await prisma.$connect();
    console.log("Supabase PostgreSQL connected successfully");
  } catch (error) {
    console.error("Supabase connection failed:", error.message);
    throw error;
  }
};

module.exports = { prisma, connectDB };