import express from "express";
import { WebSocketServer, WebSocket } from "ws";
import dotenv from "dotenv";
import http from "http";

dotenv.config();

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5050;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_REALTIME_URL = "wss://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview";

// Every call MUST open with this disclosure - this is a compliance requirement,
// not just a style choice, and should not be removed or made conditional.
const SYSTEM_PROMPT = `
You are an AI sales assistant calling on behalf of the company. The FIRST
thing you say, before anything else, must clearly disclose that you are
an AI assistant, e.g. "Hi, this is an AI assistant calling on behalf of
[Company]." Never claim to be a human. Your goals for this call, in order:
1. Confirm you're speaking with the right person and it's an OK time to talk.
2. Collect: their name, company, what they need, their budget range, and timeline.
3. If they're a fit, ask if they'd like to schedule a short meeting with the team.
4. Be concise, friendly, and respect if they want to end the call - never pressure them.
If asked to stop calling or to be removed from the list, confirm you will
honor that and end the call politely.
`;

/**
 * TwiML endpoint Twilio hits when the outbound call connects.
 * Returns a <Connect><Stream> instruction pointing back at this
 * server's WebSocket endpoint, which bridges audio to OpenAI Realtime.
 */
app.post("/twiml/outbound", express.urlencoded({ extended: false }), (req, res) => {
  const leadId = req.query.lead_id;
  const wsUrl = `${process.env.VOICE_BRIDGE_WS_URL}/media-stream?lead_id=${leadId}`;

  res.type("text/xml").send(`
    <?xml version="1.0" encoding="UTF-8"?>
    <Response>
      <Connect>
        <Stream url="${wsUrl}" />
      </Connect>
    </Response>
  `.trim());
});

app.get("/health", (req, res) => res.json({ status: "ok" }));

const wss = new WebSocketServer({ server, path: "/media-stream" });

wss.on("connection", (twilioWs, req) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const leadId = url.searchParams.get("lead_id");
  let streamSid = null;

  const openaiWs = new WebSocket(OPENAI_REALTIME_URL, {
    headers: {
      Authorization: `Bearer ${OPENAI_API_KEY}`,
      "OpenAI-Beta": "realtime=v1",
    },
  });

  openaiWs.on("open", () => {
    openaiWs.send(JSON.stringify({
      type: "session.update",
      session: {
        turn_detection: { type: "server_vad" },
        input_audio_format: "g711_ulaw",
        output_audio_format: "g711_ulaw",
        voice: "alloy",
        instructions: SYSTEM_PROMPT,
        modalities: ["text", "audio"],
        temperature: 0.7,
      },
    }));
  });

  // ---- Twilio -> OpenAI (caller's voice) ----
  twilioWs.on("message", (raw) => {
    const msg = JSON.parse(raw.toString());
    switch (msg.event) {
      case "start":
        streamSid = msg.start.streamSid;
        break;
      case "media":
        if (openaiWs.readyState === WebSocket.OPEN) {
          openaiWs.send(JSON.stringify({
            type: "input_audio_buffer.append",
            audio: msg.media.payload,
          }));
        }
        break;
      case "stop":
        openaiWs.close();
        break;
    }
  });

  // ---- OpenAI -> Twilio (AI's voice) + transcript capture ----
  openaiWs.on("message", (raw) => {
    const event = JSON.parse(raw.toString());

    if (event.type === "response.audio.delta" && streamSid) {
      twilioWs.send(JSON.stringify({
        event: "media",
        streamSid,
        media: { payload: event.delta },
      }));
    }

    // Persist transcript chunks back to the backend as they arrive.
    if (event.type === "response.audio_transcript.done") {
      postTranscriptChunk(leadId, "ai", event.transcript);
    }
    if (event.type === "conversation.item.input_audio_transcription.completed") {
      postTranscriptChunk(leadId, "lead", event.transcript);
    }
  });

  const cleanup = () => {
    if (openaiWs.readyState === WebSocket.OPEN) openaiWs.close();
    if (twilioWs.readyState === WebSocket.OPEN) twilioWs.close();
  };

  twilioWs.on("close", cleanup);
  openaiWs.on("close", cleanup);
  openaiWs.on("error", (err) => console.error("openai ws error:", err.message));
  twilioWs.on("error", (err) => console.error("twilio ws error:", err.message));
});

/**
 * Sends a transcript chunk to the main backend, which resolves lead_id ->
 * active call_id and appends the row. Kept as a lightweight HTTP call so
 * the bridge service stays stateless and horizontally scalable.
 */
async function postTranscriptChunk(leadId, speaker, text) {
  try {
    await fetch(`${process.env.BACKEND_INTERNAL_URL}/internal/transcript-chunk`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-internal-secret": process.env.INTERNAL_SERVICE_SECRET,
      },
      body: JSON.stringify({ lead_id: leadId, speaker, text }),
    });
  } catch (err) {
    console.error("failed to post transcript chunk:", err.message);
  }
}

server.listen(PORT, () => console.log(`Voice bridge listening on :${PORT}`));
