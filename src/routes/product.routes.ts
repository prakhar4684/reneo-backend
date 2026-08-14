import { Router } from "express";
import {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct
} from "../controllers/product.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { sellerOnly } from "../middleware/role.middleware.js";

const router = Router();

router.post(
  "/",
  authMiddleware,
  sellerOnly,
  createProduct
);

router.get(
  "/",
  authMiddleware,
  getProducts
);

router.get(
  "/:id",
  authMiddleware,
  getProductById
);

router.patch(
  "/:id",
  authMiddleware,
  sellerOnly,
  updateProduct
);


router.delete(
  "/:id",
  authMiddleware,
  sellerOnly,
  deleteProduct
);

export default router;