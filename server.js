import express from "express";
import { config } from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

import * as simpleChat from "./examples/01-simple-chat.js";
import * as promptTemplates from "./examples/02-prompt-templates.js";
import * as lcelChains from "./examples/03-lcel-chains.js";
import * as conversationMemory from "./examples/04-conversation-memory.js";
import * as streaming from "./examples/05-streaming.js";
import * as structuredOutput from "./examples/06-structured-output.js";
import * as agentsTools from "./examples/07-agents-tools.js";
import * as rag from "./examples/08-rag.js";
import * as crewMultiAgent from "./examples/09-crew-multi-agent.js";

config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

if (!process.env.OPENAI_API_KEY) {
  console.warn(
    "\n⚠  OPENAI_API_KEY is not set.\n   Copy .env.example to .env and add your key:\n   cp .env.example .env\n"
  );
}

const examples = [
  simpleChat,
  promptTemplates,
  lcelChains,
  conversationMemory,
  streaming,
  structuredOutput,
  agentsTools,
  rag,
  crewMultiAgent,
];

const exampleMap = Object.fromEntries(examples.map((e) => [e.meta.id, e]));

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.static(join(__dirname, "public")));

app.get("/api/examples", (_req, res) => {
  res.json(examples.map((e) => e.meta));
});

app.post("/api/run/:id", async (req, res) => {
  const example = exampleMap[req.params.id];
  if (!example) return res.status(404).json({ error: "Example not found" });
  if (!example.run) return res.status(400).json({ error: "This example does not support run" });

  try {
    const result = await example.run(req.body);
    res.json({ success: true, ...result });
  } catch (err) {
    console.error(`[${req.params.id}]`, err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/stream/:id", async (req, res) => {
  const example = exampleMap[req.params.id];
  if (!example?.stream) {
    return res.status(400).json({ error: "This example does not support streaming" });
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    await example.stream(req.body.message, res);
  } catch (err) {
    console.error(`[stream/${req.params.id}]`, err);
    res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
    res.end();
  }
});

app.post("/api/reset-memory", (req, res) => {
  const { sessionId } = req.body;
  conversationMemory.resetSession(sessionId);
  res.json({ success: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🚀  LangChain & CrewAI Lab running at  http://localhost:${PORT}\n`);
});
