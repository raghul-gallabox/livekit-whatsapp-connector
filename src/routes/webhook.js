import { Router } from "express";
import { verifyWebhook, handleWebhookEvent } from "../controllers/webhookController.js";
import { listSessions } from "../models/callSession.js";

const router = Router();

// Meta webhook verification (GET)
router.get("/webhooks/meta/whatsapp", verifyWebhook);

// Inbound events from Meta (POST)
router.post("/webhooks/meta/whatsapp", handleWebhookEvent);

// ── Debug / dev endpoints ─────────────────────────────────────────────────

// List all active call sessions
router.get("/sessions", (req, res) => {
  res.json({ sessions: listSessions() });
});

// Health check
router.get("/health", (req, res) => {
  res.json({ status: "ok", ts: new Date().toISOString() });
});

export default router;