import bcrypt from "bcryptjs";
import prisma from "./src/config/prisma.js";
const email = "employee@example.com";
const password = process.env.NEW_PASSWORD;
if (!password) throw new Error("Set NEW_PASSWORD in the environment first");
const hashedPassword = await bcrypt.hash(password, 10);
await prisma.user.update({
    where: { email },
    data: {
        password: hashedPassword,
    },
});
console.log("Password converted to bcrypt hash successfully");
await prisma.$disconnect();
