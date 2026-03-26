import { ChatOpenAI } from "@langchain/openai";
import { tool } from "@langchain/core/tools";
import { HumanMessage, ToolMessage, SystemMessage } from "@langchain/core/messages";
import { z } from "zod";

export const meta = {
  id: "agents-tools",
  title: "7. Agents & Tools",
  description:
    "Agents let the LLM decide which tools to call and when. We bind tools to the model, then run a loop: the model reasons, picks tools, reads results, and repeats until it has a final answer.",
  category: "langchain",
  code: `import { ChatOpenAI } from "@langchain/openai";
import { tool } from "@langchain/core/tools";
import { HumanMessage, ToolMessage } from "@langchain/core/messages";
import { z } from "zod";

// 1. Define tools with the tool() helper
const calculator = tool(
  async ({ expression }) => String(eval(expression)),
  {
    name: "calculator",
    description: "Evaluates a math expression",
    schema: z.object({ expression: z.string() }),
  }
);

const currentDate = tool(
  async () => new Date().toLocaleString(),
  {
    name: "currentDate",
    description: "Returns the current date and time",
    schema: z.object({}),
  }
);

// 2. Bind tools to the model
const model = new ChatOpenAI({ model: "gpt-4o-mini" });
const tools = [calculator, currentDate];
const modelWithTools = model.bindTools(tools);
const toolsByName = Object.fromEntries(tools.map(t => [t.name, t]));

// 3. Agent loop
const messages = [new HumanMessage("What is 42 * 58? And what time is it?")];

let response = await modelWithTools.invoke(messages);
messages.push(response);

while (response.tool_calls?.length) {
  for (const call of response.tool_calls) {
    const result = await toolsByName[call.name].invoke(call.args);
    messages.push(new ToolMessage({ content: result, tool_call_id: call.id }));
  }
  response = await modelWithTools.invoke(messages);
  messages.push(response);
}

console.log(response.content);`,
  inputs: [
    {
      name: "question",
      label: "Question (the agent will pick the right tools)",
      type: "textarea",
      placeholder: "e.g. What is 1234 * 5678, and what day is it today?",
      rows: 2,
    },
  ],
};

const calculatorTool = tool(
  async ({ expression }) => {
    try {
      const result = Function('"use strict"; return (' + expression + ")")();
      return String(result);
    } catch (e) {
      return "Error: " + e.message;
    }
  },
  {
    name: "calculator",
    description:
      "Evaluates a mathematical expression. Input must be a valid JavaScript math expression like '2 + 2' or 'Math.sqrt(144)'.",
    schema: z.object({
      expression: z.string().describe("The math expression to evaluate"),
    }),
  }
);

const currentDateTool = tool(
  async () => new Date().toLocaleString(),
  {
    name: "currentDate",
    description: "Returns the current date and time. No input needed.",
    schema: z.object({}),
  }
);

const wordCounterTool = tool(
  async ({ text }) => {
    const count = text.trim().split(/\s+/).length;
    return `${count} words`;
  },
  {
    name: "wordCounter",
    description: "Counts the number of words in a given text.",
    schema: z.object({
      text: z.string().describe("The text to count words in"),
    }),
  }
);

export async function run({ question }) {
  const model = new ChatOpenAI({ model: "gpt-4o-mini" });
  const tools = [calculatorTool, currentDateTool, wordCounterTool];
  const modelWithTools = model.bindTools(tools);
  const toolsByName = Object.fromEntries(tools.map((t) => [t.name, t]));

  const messages = [
    new SystemMessage("You are a helpful assistant. Use your tools to answer accurately."),
    new HumanMessage(question),
  ];

  const steps = [];
  let response = await modelWithTools.invoke(messages);
  messages.push(response);

  let iterations = 0;
  while (response.tool_calls?.length && iterations < 10) {
    for (const call of response.tool_calls) {
      const selectedTool = toolsByName[call.name];
      if (!selectedTool) {
        messages.push(
          new ToolMessage({ content: "Tool not found", tool_call_id: call.id })
        );
        continue;
      }
      const result = await selectedTool.invoke(call.args);
      steps.push({ tool: call.name, input: call.args, output: result });
      messages.push(new ToolMessage({ content: result, tool_call_id: call.id }));
    }
    response = await modelWithTools.invoke(messages);
    messages.push(response);
    iterations++;
  }

  return { output: response.content, steps };
}
