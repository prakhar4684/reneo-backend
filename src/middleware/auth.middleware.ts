import { Request, Response, NextFunction } from "express";
import { supabase } from "../config/superbase.js";

export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;

    // 1. Authorization header check
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "This endpoint requires a valid Bearer token",
      });
    }

    // 2. Extract token
    const token = authHeader.substring(7).trim();

    if (!token) {
      return res.status(401).json({
        message: "Access token is missing",
      });
    }

    // 3. Verify token with Supabase
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);

    // DEBUG: token verification failure
    if (error) {
      console.error("AUTH ERROR:", {
        message: error.message,
        status: error.status,
        name: error.name,
      });

      return res.status(401).json({
        message: "Invalid or expired token",
      });
    }

    if (!user) {
      console.error("AUTH ERROR: Supabase returned no user");

      return res.status(401).json({
        message: "Invalid or expired token",
      });
    }

    // 4. Find application profile
    const {
      data: profile,
      error: profileError,
    } = await supabase
      .from("profiles")
      .select("id, full_name, role")
      .eq("id", user.id)
      .single();

    // 5. Profile is required
    if (profileError || !profile) {
      console.error("PROFILE ERROR:", {
        userId: user.id,
        error: profileError,
      });

      return res.status(403).json({
        message: "User profile not found",
      });
    }

    // 6. Attach authenticated user to request
    req.user = {
      id: user.id,
      email: user.email,
      role: profile.role,
    };

    // 7. Continue request
    next();
  } catch (error) {
    console.error("AUTH MIDDLEWARE ERROR:", error);

    return res.status(500).json({
      message: "Authentication failed",
    });
  }
};