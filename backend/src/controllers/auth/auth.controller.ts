import { Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { getJwtSecret } from "../../config/jwt.js";
import prisma from '../../config/prisma.js'
import { AuthRequest } from "../../middleware/auth.middleware.js";
import { createAuditLog } from "../../services/admin/userLogs.service.js";



const logAuthAction = async(
  req: AuthRequest,
  action:string,
  description:string,
  level: "SUCCESS" | "ERROR" | "WARNING" | "INFO" = "SUCCESS",
  // No token exists yet during login, so req.user is not set
  account?: { id: number; email: string }
): Promise<void> => {
  try{
    await createAuditLog({
      level,
      action,
      module:'Auth',
      userId: account?.id ?? req.user?.id ?? null,
      userName: account?.email ?? req.user?.email ?? null,
      description,
      ipAddress:req.ip
    })
  }
  catch (error) {
    console.error("Failed to login", error);
     
  }
}

export const login = async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const password =
      typeof body.password === "string" ? body.password : "";

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      await logAuthAction(
        req,
        "LOGIN_FAILED",
        `Failed login attempt for email: ${email}`,
         "ERROR"
      );

      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      await logAuthAction(
        req,
        "LOGIN_FAILED",
        `Invalid password for: ${user.email}`,
        "ERROR",
        user
      );
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    // Only reported after the password is proven, so it reveals nothing to guessers
    if (!user.isActive) {
      await logAuthAction(
        req,
        "LOGIN_FAILED",
        `Login attempt on deactivated account: ${user.email}`,
        "WARNING",
        user
      );
      return res.status(403).json({
        message: "Your account has been deactivated",
      });
    }

    // Retrieve permissions assigned through the user's roles
    const userRoles = await prisma.userRole.findMany({
      where: { userId: user.id, role: { status: "ACTIVE" } },
      include: {
        role: {
          include: {
            rolePermissions: {
              include: {
                permission: {
                  select: { code: true },
                },
              },
            },
          },
        },
      },
    });

    const permissions = [
      ...new Set(
        userRoles.flatMap((userRole) =>
          userRole.role.rolePermissions.map(
            (rolePermission) =>
              rolePermission.permission.code
          )
        )
      ),
    ];

    const token = jwt.sign(
      {
        id: user.id,
        mail: user.email,
      },
      getJwtSecret(),
      { expiresIn: "1d" }
    );
 await logAuthAction(
      req,
      "LOGIN_SUCCESS",
      `User logged in successfully: ${user.email}`,
      "SUCCESS",
      user
    );
    return res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        permissions,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      message: "Login failed",
    });
  }
};
