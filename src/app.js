import "dotenv/config";
import express from "express";
import webhookRouter from "./routes/webhook.js";

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ──────────────────────────────────────────────────────────────

// Raw body needed for LiveKit webhook signature verification
app.use("/livekit-webhook", express.raw({ type: "application/webhook+json" }));

// JSON body for all other routes (Meta sends JSON)
app.use(express.json());

// ── Routes ──────────────────────────────────────────────────────────────────

app.use("/", webhookRouter);

// LiveKit server-side webhook (optional — for room lifecycle events)
app.post("/livekit-webhook", async (req, res) => {
  try {
    const { webhookReceiver } = await import("./services/livekitService.js");
    const authHeader = req.headers["authorization"];
    const event = await webhookReceiver.receive(req.body, authHeader);
    console.log("[LiveKit Webhook]", event.event, event.room?.name);
    res.sendStatus(200);
  } catch (err) {
    console.error("[LiveKit Webhook] Error:", err.message);
    res.sendStatus(400);
  }
});

// ── Start ───────────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════╗
║   LiveKit × WhatsApp Connector                       ║
╠══════════════════════════════════════════════════════╣
║   Server:    http://localhost:${PORT}                   ║
║   Webhook:   POST /webhook  (Meta → here)            ║
║   Verify:    GET  /webhook  (Meta handshake)         ║
║   Sessions:  GET  /sessions (debug)                  ║
║   Health:    GET  /health                            ║
╚══════════════════════════════════════════════════════╝
  `);
  console.log("Public URL:", process.env.PUBLIC_URL || "(set PUBLIC_URL in .env)");
});

export default app;