import { acceptInboundCall, disconnectCall, generateToken } from "../services/livekitService.js";
import { createSession, getSession, updateSession } from "../models/callSession.js";

const { WHATSAPP_VERIFY_TOKEN } = process.env;

/**
 * GET /webhook — Meta verification handshake
 */
export function verifyWebhook(req, res) {
  const mode      = req.query["hub.mode"];
  const token     = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === WHATSAPP_VERIFY_TOKEN) {
    console.log("[Webhook] Verified ✓");
    return res.status(200).send(challenge);
  }
  console.warn("[Webhook] Verification failed — token mismatch");
  res.sendStatus(403);
}

/**
 * POST /webhook — Inbound events from Meta
 */
export async function handleWebhookEvent(req, res) {
  // Always ACK immediately — Meta retries if no response within 20s
  res.sendStatus(200);

  const body = req.body;
  console.log("[Webhook] Received:", JSON.stringify(body, null, 2));

  try {
    const changes = body?.entry?.[0]?.changes?.[0];
    if (changes?.field !== "calls") {
      console.log(`[Webhook] Ignored field: ${changes?.field}`);
      return;
    }

    const calls = changes?.value?.calls ?? [];
    for (const call of calls) {
      await handleCallEvent(call);
    }
  } catch (err) {
    console.error("[Webhook] Handler error:", err);
  }
}

// ─── Per-call event handler ──────────────────────────────────────────────────

async function handleCallEvent(call) {
  const { id: callId, from, to, event, status, session } = call;
  console.log(`[Call] event=${event} id=${callId} from=${from}`);

  switch (event) {

    case "connect": {
      if (getSession(callId)) {
        console.log(`[Call] Duplicate connect for ${callId}, skipping`);
        return;
      }

      const sdp = session?.sdp;
      const sdpType = session?.sdp_type;

      if (!sdp) {
        console.error("[Call] connect event has no SDP — cannot accept call");
        return;
      }

      console.log(`[Call] Inbound call received (sdp_type=${sdpType}, ${sdp.length} bytes)`);
      console.log(`[Call] Passing SDP offer to LiveKit connector...`);

      // LiveKit's acceptWhatsAppCall:
      // 1. Takes the SDES SDP offer from Meta
      // 2. Handles SDES→WebRTC translation internally
      // 3. Calls Meta's pre_accept + accept endpoints itself using whatsappApiKey
      // 4. Returns the LiveKit room name once the call is bridged
      const roomName = await acceptInboundCall(callId, sdp);

      const agentToken = generateToken("agent-bot", roomName, true);

      createSession(callId, {
        callId,
        from,
        to,
        roomName,
        agentToken,
        status: "connected",
      });

      console.log(`[Call] Connected ✓ room=${roomName}`);
      console.log(`[Call] Agent token ready — join room to handle the call`);
      break;
    }

    case "terminate": {
      const s = getSession(callId);
      if (s) {
        updateSession(callId, { status: status ?? "COMPLETED" });
        console.log(`[Call] Terminated (${status}) room=${s.roomName}`);
      } else {
        console.log(`[Call] Terminate for unknown session ${callId}`);
      }
      break;
    }

    default:
      console.log(`[Call] Unhandled event: "${event}"`);
  }
}