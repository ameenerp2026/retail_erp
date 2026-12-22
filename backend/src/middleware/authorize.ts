import { Response, NextFunction } from "express";
import prisma from "../config/prisma.js";
import { AuthRequest } from "./auth.middleware.js";

export const authorize = (requiredPermission: string) => {
  return async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({
          message: "Authentication required",
        });
        return;
      }

      // Only ACTIVE roles grant permissions
      const grant = await prisma.userRole.findFirst({
        where: {
          userId: req.user.id,
          role: {
            status: "ACTIVE",
            rolePermissions: {
              some: { permission: { code: requiredPermission } },
            },
          },
        },
        select: { id: true },
      });

      if (!grant) {
        res.status(403).json({
          message: "Forbidden",
          requiredPermission,
        });
        return;
      }

      next();
    } catch (error) {
      console.error("Authorization error:", error);

      res.status(500).json({
        message: "Authorization check failed",
      });
    }
  };
};
