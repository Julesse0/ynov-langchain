import { ChatOpenAI } from "@langchain/openai";

export const meta = {
  id: "simple-chat",
  title: "1. Simple Chat",
  description:
    "The most basic LangChain usage: send a message to an LLM and get a response. This uses ChatOpenAI, the wrapper around OpenAI's chat models.",
  category: "langchain",
  code: `import { ChatOpenAI } from "@langchain/openai";

const model = new ChatOpenAI({
  model: "gpt-4o-mini",
  temperature: 0.7,
});

const response = await model.invoke("Explain quantum computing in 3 sentences.");
console.log(response.content);`,
  inputs: [
    {
      name: "message",
      label: "Your message",
      type: "textarea",
      placeholder: "e.g. Explain quantum computing in 3 sentences.",
      rows: 3,
    },
  ],
};

export async function run({ message }) {
  const model = new ChatOpenAI({
    model: "gpt-4o-mini",
    temperature: 0.7,
  });

  const response = await model.invoke(message);
  return { output: response.content };
}
