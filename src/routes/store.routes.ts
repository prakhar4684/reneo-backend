import { Router } from "express";
import {
  createStore,
  getStores,
  getStoreById,
  updateStore,
  deleteStore
} from "../controllers/store.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { sellerOnly } from "../middleware/role.middleware.js";

const router = Router();

router.post(
  "/",
  authMiddleware,
  sellerOnly,
  createStore
);

router.get(
  "/",
  authMiddleware,
  sellerOnly,
  getStores
);

router.get(
  "/:id",
  authMiddleware,
  sellerOnly,
  getStoreById
);



router.patch(
  "/:id",
  authMiddleware,
  sellerOnly,
  updateStore
);

router.delete(
  "/:id",
  authMiddleware,
  sellerOnly,
  deleteStore
);
export default router;