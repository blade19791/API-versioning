import { Router } from "express";
const router = Router();

import { getUser } from "../../controllers/header-versioning/user.controller.js";

router.get("/api/user", getUser);

export default router;
