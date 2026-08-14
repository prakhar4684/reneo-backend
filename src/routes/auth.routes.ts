import { Router } from "express";
import {
  sellerSignup,
  login,
  customerSignup
} from "../controllers/auth.controller.js";

const router = Router();

router.post("/seller/signup", sellerSignup);
router.post("/login", login);
router.post("/customer/signup", customerSignup);
export default router;