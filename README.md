LiveKit × WhatsApp Connector — Inbound Calls
Quick Start
bash
npm install
cp .env .env.local # fill in your keys
npm run dev
Expose locally with ngrok:

bash
ngrok http 3000

# copy the https URL → set PUBLIC_URL in .env

Meta App Setup
Go to Meta for Developers → your app → WhatsApp → Configuration
Set Webhook URL: https://YOUR_NGROK_URL/webhook
Set Verify Token: same value as WHATSAPP_VERIFY_TOKEN in .env
Subscribe to the calls webhook field
LiveKit Dashboard Setup
SIP Trunk — Create an inbound SIP trunk in the LiveKit dashboard.
Copy the Trunk ID → set as LIVEKIT_SIP_TRUNK_ID in .env
WhatsApp Connector — In LiveKit dashboard under Telephony → WhatsApp:
Connect your Meta WhatsApp Business Account
Set the inbound webhook to: https://YOUR_NGROK_URL/webhook
Dispatch Rules — Create a SIP Dispatch Rule that maps inbound calls
to the room-naming pattern used in livekitService.js (wa-<number>-<ts>)
or set to "Individual" dispatch so each call gets its own room.
SDP Check Failures — Common Fixes
If you were seeing SDP negotiation failures, the usual culprits are:

1. Wrong LIVEKIT_URL format

# WRONG (http)

LIVEKIT_URL=https://your-project.livekit.cloud

# RIGHT (wss for SDK, https stripped in service for REST)

LIVEKIT_URL=wss://your-project.livekit.cloud
livekitService.js auto-strips wss:// → https:// for the REST client.

2. Token missing roomJoin: true grant
   The token must have roomJoin: true AND the exact room name.
   A wildcard room (\*) is not sufficient for SIP dispatch.

3. SIP Trunk not linked to the WhatsApp Phone Number
   In the LiveKit dashboard, the SIP Trunk must be explicitly associated
   with your WhatsApp Business Phone Number ID.

4. Mismatched codec in SDP offer
   LiveKit's WhatsApp connector requires OPUS for audio.
   Do not strip or re-order codecs if you're forwarding SDP manually.

5. ICE / STUN issues behind NAT
   If self-hosting LiveKit, ensure TURN is configured.
   For LiveKit Cloud this is handled automatically.

Endpoints
Method Path Description
GET /webhook Meta verification handshake
POST /webhook Inbound WhatsApp call events
POST /livekit-webhook LiveKit room lifecycle events
GET /sessions Active call sessions (debug)
GET /health Health check
Flow
Meta (WhatsApp) ──POST /webhook──► webhookController
│
createRoomForCaller()
│
dispatchInboundCall()
│
LiveKit SIP Trunk (WhatsApp Connector)
│
Participant joins Room
│
Agent bot / your app subscribes
