import { Router } from "express";
import {
  submitContactMessage,
  getMessages,
  markMessageRead,
  deleteMessage,
} from "../controllers/contactController";
import { contactLimiter } from "../middleware/rateLimiter";

const router = Router();

router.post("/", contactLimiter, submitContactMessage);
router.get("/", ...getMessages);
router.patch("/:id/read", ...markMessageRead);
router.delete("/:id", ...deleteMessage);

export default router;
