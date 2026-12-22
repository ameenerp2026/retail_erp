import type { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

/** The global administrator. Set ADMIN_EMAIL when it is another account. */
export const getAdminEmail = (): string =>
  (process.env.ADMIN_EMAIL ?? "admin@streamys.in").trim().toLowerCase();

const MIN_PASSWORD_LENGTH = 12;

/** Creates the company and its first user in a new database; does nothing later. */
export async function seedFirstAdmin(prisma: PrismaClient): Promise<void> {
  if ((await prisma.user.count()) > 0) {
    console.log("Users already exist; first administrator not created");
    return;
  }

  const password = process.env.ADMIN_PASSWORD ?? "";
  const companyName = process.env.COMPANY_NAME?.trim();
  if (password.length < MIN_PASSWORD_LENGTH || !companyName) {
    throw new Error(
      `This database has no users. Set COMPANY_NAME and ADMIN_PASSWORD (at least ${MIN_PASSWORD_LENGTH} characters) to create the first administrator.`,
    );
  }

  const organizationGroup =
    (await prisma.organizationGroup.findFirst({ orderBy: { id: "asc" } })) ??
    // The other details are filled in on the Org Group page
    (await prisma.organizationGroup.create({
      data: {
        companyName,
        shortName: companyName.slice(0, 50),
        financialYear: "April - March",
        currency: "INR",
        cinNumber: "",
        panNumber: "",
        email: getAdminEmail(),
        phoneNumber: "",
        address: "",
        state: "",
        country: "IN",
        pinCode: "",
      },
    }));

  await prisma.user.create({
    data: {
      name: process.env.ADMIN_NAME?.trim() || "Administrator",
      email: getAdminEmail(),
      password: await bcrypt.hash(password, 10),
      role: "ADMIN",
      organizationGroupId: organizationGroup.id,
    },
  });
  console.log(`First administrator created: ${getAdminEmail()}`);
}
