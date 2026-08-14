import { Request, Response, NextFunction } from "express";

export const sellerOnly = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!req.user) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  if (req.user.role !== "SELLER") {
    return res.status(403).json({
      message: "Seller access required",
    });
  }

  next();
};