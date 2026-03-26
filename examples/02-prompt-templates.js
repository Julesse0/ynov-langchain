import { ChatOpenAI } from "@langchain/openai";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";

export const meta = {
  id: "prompt-templates",
  title: "2. Prompt Templates",
  description:
    "Prompt templates let you create reusable prompts with variables. Instead of hardcoding prompts, you define a template and fill in the blanks at runtime.",
  category: "langchain",
  code: `import { ChatOpenAI } from "@langchain/openai";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";

const model = new ChatOpenAI({ model: "gpt-4o-mini" });

const prompt = ChatPromptTemplate.fromMessages([
  ["system", "You are a {specialty} expert. Always respond in {language}."],
  ["human", "{question}"],
]);

const chain = prompt.pipe(model).pipe(new StringOutputParser());

const result = await chain.invoke({
  specialty: "JavaScript",
  language: "French",
  question: "What are closures?",
});`,
  inputs: [
    {
      name: "specialty",
      label: "Specialty / Role",
      type: "text",
      placeholder: "e.g. JavaScript, History, Biology…",
    },
    {
      name: "language",
      label: "Response language",
      type: "text",
      placeholder: "e.g. French, English, Spanish…",
    },
    {
      name: "question",
      label: "Question",
      type: "textarea",
      placeholder: "e.g. What are closures?",
      rows: 2,
    },
  ],
};

export async function run({ specialty, language, question }) {
  const model = new ChatOpenAI({ model: "gpt-4o-mini" });

  const prompt = ChatPromptTemplate.fromMessages([
    ["system", "You are a {specialty} expert. Always respond in {language}."],
    ["human", "{question}"],
  ]);

  const chain = prompt.pipe(model).pipe(new StringOutputParser());

  const result = await chain.invoke({ specialty, language, question });
  return { output: result };
}
