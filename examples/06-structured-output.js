import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";

export const meta = {
  id: "structured-output",
  title: "6. Structured Output",
  description:
    "Force the LLM to return valid JSON that matches a Zod schema. Great for building APIs where you need predictable, typed responses.",
  category: "langchain",
  code: `import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";

const model = new ChatOpenAI({ model: "gpt-4o-mini" });

const schema = z.object({
  title: z.string().describe("A short title"),
  summary: z.string().describe("A 2-sentence summary"),
  keyPoints: z.array(z.string()).describe("3-5 bullet points"),
  sentiment: z.enum(["positive", "negative", "neutral"]),
  confidence: z.number().min(0).max(1).describe("Confidence score"),
});

const structured = model.withStructuredOutput(schema);

const result = await structured.invoke("Analyze: The impact of AI on education");
console.log(result);
// { title: "...", summary: "...", keyPoints: [...], sentiment: "...", confidence: 0.9 }`,
  inputs: [
    {
      name: "topic",
      label: "Topic to analyze",
      type: "text",
      placeholder: "e.g. The impact of AI on education",
    },
  ],
};

export async function run({ topic }) {
  const model = new ChatOpenAI({ model: "gpt-4o-mini" });

  const schema = z.object({
    title: z.string().describe("A short title for the analysis"),
    summary: z.string().describe("A 2-sentence summary"),
    keyPoints: z
      .array(z.string())
      .describe("3 to 5 key bullet points about the topic"),
    sentiment: z.enum(["positive", "negative", "neutral"]),
    confidence: z
      .number()
      .min(0)
      .max(1)
      .describe("Confidence score between 0 and 1"),
  });

  const structured = model.withStructuredOutput(schema);
  const result = await structured.invoke(`Analyze the following topic: ${topic}`);
  return { output: result };
}
