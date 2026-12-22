import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import prisma from "../config/prisma.js";
import { getJwtSecret } from "../config/jwt.js";

export type AuthUser = { id: number; email: string };

declare module "express-serve-static-core" {
  interface Request {
    /** Set by authMiddleware */
    user?: AuthUser;
  }
}

export type AuthRequest = Request;

const verifyToken = (token: string): number | null => {
  const secret = getJwtSecret();
  try {
    const decoded = jwt.verify(token, secret, { algorithms: ["HS256"] });
    if (typeof decoded === "string") return null;
    return Number.isInteger(decoded.id) ? decoded.id : null;
  } catch {
    return null;
  }
};

export const authMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const [scheme, token] = (req.headers.authorization ?? "").split(" ");
    if (scheme !== "Bearer" || !token) {
      res.status(401).json({ message: "Authorization Token missing" });
      return;
    }

    const userId = verifyToken(token);
    if (userId === null) {
      res.status(401).json({ message: "Invalid token" });
      return;
    }

    // Checked on every request so that deactivating a user takes effect
    // immediately instead of when their token expires.
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, isActive: true },
    });
    if (!user || !user.isActive) {
      res.status(401).json({ message: "Invalid token" });
      return;
    }

    req.user = { id: user.id, email: user.email };
    next();
  } catch (error) {
    console.error("Authentication error:", error);
    res.status(500).json({ message: "Authentication check failed" });
  }
};
