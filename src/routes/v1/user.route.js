import { getUser } from "../../controllers/v1/user.controller.js";
import { Router } from "express";
const router = Router();

router.get("/user", getUser);

export default router;
