import { ChatOpenAI } from "@langchain/openai";

export const meta = {
  id: "streaming",
  title: "5. Streaming",
  description:
    "Instead of waiting for the full response, streaming gives you tokens as they are generated — just like ChatGPT's typing effect. Uses Server-Sent Events (SSE).",
  category: "langchain",
  isStreaming: true,
  code: `import { ChatOpenAI } from "@langchain/openai";

const model = new ChatOpenAI({ model: "gpt-4o-mini" });

const stream = await model.stream("Write a short poem about JavaScript.");

for await (const chunk of stream) {
  // Each chunk contains a small piece of the response
  process.stdout.write(chunk.content);
}`,
  inputs: [
    {
      name: "message",
      label: "Your message",
      type: "textarea",
      placeholder: "e.g. Write a short poem about JavaScript.",
      rows: 3,
    },
  ],
};

export async function stream(message, res) {
  const model = new ChatOpenAI({ model: "gpt-4o-mini" });
  const iter = await model.stream(message);

  for await (const chunk of iter) {
    if (chunk.content) {
      res.write(`data: ${JSON.stringify({ content: chunk.content })}\n\n`);
    }
  }
  res.write("data: [DONE]\n\n");
  res.end();
}
