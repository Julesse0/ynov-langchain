import { ChatOpenAI } from "@langchain/openai";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { RunnableSequence } from "@langchain/core/runnables";

export const meta = {
  id: "lcel-chains",
  title: "3. LCEL Chains",
  description:
    "LangChain Expression Language (LCEL) lets you compose operations with .pipe(). Here we chain two LLM calls: first analyze a topic, then summarize the analysis.",
  category: "langchain",
  code: `import { ChatOpenAI } from "@langchain/openai";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { RunnableSequence } from "@langchain/core/runnables";

const model = new ChatOpenAI({ model: "gpt-4o-mini" });
const outputParser = new StringOutputParser();

// Step 1 – Analyze
const analysisPrompt = ChatPromptTemplate.fromTemplate(
  "List 5 key facts about: {topic}"
);

// Step 2 – Summarize the analysis
const summaryPrompt = ChatPromptTemplate.fromTemplate(
  "Given these facts:\\n{facts}\\nWrite a concise paragraph summarizing them."
);

const chain = RunnableSequence.from([
  analysisPrompt,
  model,
  outputParser,
  (facts) => ({ facts }),
  summaryPrompt,
  model,
  outputParser,
]);

const result = await chain.invoke({ topic: "The history of the Internet" });`,
  inputs: [
    {
      name: "topic",
      label: "Topic to analyze then summarize",
      type: "text",
      placeholder: "e.g. The history of the Internet",
    },
  ],
};

export async function run({ topic }) {
  const model = new ChatOpenAI({ model: "gpt-4o-mini" });
  const outputParser = new StringOutputParser();

  const analysisPrompt = ChatPromptTemplate.fromTemplate(
    "List 5 key facts about: {topic}"
  );

  const summaryPrompt = ChatPromptTemplate.fromTemplate(
    "Given these facts:\n{facts}\nWrite a concise paragraph summarizing them."
  );

  const analysisChain = analysisPrompt.pipe(model).pipe(outputParser);
  const analysis = await analysisChain.invoke({ topic });

  const summaryChain = summaryPrompt.pipe(model).pipe(outputParser);
  const summary = await summaryChain.invoke({ facts: analysis });

  return {
    output: `**Step 1 – Analysis:**\n${analysis}\n\n---\n\n**Step 2 – Summary:**\n${summary}`,
  };
}
