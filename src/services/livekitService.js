import {
    AccessToken,
    ConnectorClient,
    WebhookReceiver,
  } from "livekit-server-sdk";
  
  const {
    LIVEKIT_API_KEY,
    LIVEKIT_API_SECRET,
    LIVEKIT_URL,
    WHATSAPP_ACCESS_TOKEN,
    WHATSAPP_PHONE_NUMBER_ID,
    WHATSAPP_BIZ_OPAQUE_DATA,
    DESTINATION_COUNTRY,
  } = process.env;
  
  const livekitHost = LIVEKIT_URL.replace(/^wss?:\/\//, "https://");
  
  export const connectorClient = new ConnectorClient(
    livekitHost,
    LIVEKIT_API_KEY,
    LIVEKIT_API_SECRET
  );
  
  export const webhookReceiver = new WebhookReceiver(
    LIVEKIT_API_KEY,
    LIVEKIT_API_SECRET
  );
  
  /**
   * Step 1 — Call LiveKit acceptWhatsAppCall with the SDES SDP offer from Meta.
   * LiveKit handles the SDES→WebRTC translation and returns:
   *   - roomName: the LiveKit room the call is bridged into
   *   - (internally generates the SDP answer to send back to Meta)
   *
   * NOTE: LiveKit's connector contacts Meta directly using whatsappApiKey
   * to complete the pre_accept + accept flow. You do NOT need to call
   * Meta's /calls endpoint manually — LiveKit does it for you.
   */
  export async function acceptInboundCall(callId, sdp, roomName) {
    console.log("[LiveKit] Raw SDP from Meta:\n", sdp);
    console.log("[LiveKit] Calling acceptWhatsAppCall...", {
      callId,
      phoneNumberId: WHATSAPP_PHONE_NUMBER_ID,
      hasApiKey: !!WHATSAPP_ACCESS_TOKEN,
      sdpLength: sdp?.length,
      roomName,
      participantIdentity: `wa-call-${callId}`
    });
  
    const res = await connectorClient.acceptWhatsAppCall({
      whatsappPhoneNumberId:        WHATSAPP_PHONE_NUMBER_ID,
      whatsappApiKey:               WHATSAPP_ACCESS_TOKEN,
      whatsappCloudApiVersion:      "24.0",
      whatsappCallId:               callId,
      whatsappBizOpaqueCallbackData: WHATSAPP_BIZ_OPAQUE_DATA || "",
      sdp: {
        type: "offer",
        sdp,
      },
      roomName: `wa-call-${callId}`,
      participantIdentity: `wa-call-${callId}`,
      participantName:     "WhatsApp Caller",
      destinationCountry:  DESTINATION_COUNTRY || "US",
      agents: [{
        agentName: "Taylor-41d"
      }],
    });
  
    console.log("[LiveKit] acceptWhatsAppCall raw response:", JSON.stringify(res));
  
    const livekitRoomName = res?.roomName;
    console.log(`[LiveKit] Call accepted → room=${livekitRoomName}`);
    return livekitRoomName;
  }
  
  /**
   * Disconnect an active WhatsApp call.
   * SDK signature: disconnectWhatsAppCall(whatsappCallId, whatsappApiKey)
   */
  export async function disconnectCall(callId) {
    await connectorClient.disconnectWhatsAppCall(callId, WHATSAPP_ACCESS_TOKEN);
    console.log(`[LiveKit] Call disconnected: ${callId}`);
  }
  
  /**
   * Generate a LiveKit participant token for your agent or browser client.
   */
  export function generateToken(identity, roomName, isAgent = false) {
    const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
      identity,
      ttl: "2h",
    });
    at.addGrant({
      roomJoin:       true,
      room:           roomName,
      canPublish:     true,
      canSubscribe:   true,
      canPublishData: true,
      roomAdmin:      isAgent,
    });
    return at.toJwt();
  }