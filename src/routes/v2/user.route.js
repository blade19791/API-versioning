import { Router } from "express";
const router = Router();

import { getUser } from "../../controllers/v2/user.controller.js";

router.get("/user", getUser);

export default router;
