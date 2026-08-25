import { Request, Response } from "express";
import { z } from "zod";
import { ContactMessage } from "../models/ContactMessage";
import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";
import { sendContactNotification } from "../services/emailService";
import { requireAuth } from "../middleware/auth";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().trim().email("Enter a valid email address"),
  subject: z.string().trim().min(2, "Subject is required"),
  message: z.string().trim().min(10, "Message must be at least 10 characters"),
});

// Very small sanitizer to strip HTML tags from free-text input before storage.
function sanitize(input: string): string {
  return input.replace(/<[^>]*>?/gm, "").trim();
}

export const submitContactMessage = asyncHandler(async (req: Request, res: Response) => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError(400, "Please check your form fields", parsed.error.flatten());
  }

  const clean = {
    name: sanitize(parsed.data.name),
    email: sanitize(parsed.data.email),
    subject: sanitize(parsed.data.subject),
    message: sanitize(parsed.data.message),
  };

  const saved = await ContactMessage.create(clean);

  try {
    await sendContactNotification(clean);
  } catch (err) {
    // Don't fail the request just because email delivery failed — the message is safely stored.
    // eslint-disable-next-line no-console
    console.error("[contact] Failed to send notification email:", err);
  }

  res.status(201).json({
    success: true,
    message: "Thanks for reaching out! I'll get back to you soon.",
    data: { id: saved.id },
  });
});

export const getMessages = [
  requireAuth,
  asyncHandler(async (_req: Request, res: Response) => {
    const messages = await ContactMessage.find().sort({ createdAt: -1 });
    res.json({ success: true, count: messages.length, data: messages });
  }),
];

export const markMessageRead = [
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const message = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      { read: req.body.read ?? true },
      { new: true }
    );
    if (!message) throw new ApiError(404, "Message not found");
    res.json({ success: true, data: message });
  }),
];

export const deleteMessage = [
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const message = await ContactMessage.findByIdAndDelete(req.params.id);
    if (!message) throw new ApiError(404, "Message not found");
    res.json({ success: true, message: "Message deleted" });
  }),
];
