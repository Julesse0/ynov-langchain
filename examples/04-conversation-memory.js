import { ChatOpenAI } from "@langchain/openai";
import { ChatPromptTemplate, MessagesPlaceholder } from "@langchain/core/prompts";
import { HumanMessage, AIMessage } from "@langchain/core/messages";

const sessions = new Map();

export const meta = {
  id: "conversation-memory",
  title: "4. Conversation Memory",
  description:
    "LLMs are stateless — they don't remember previous messages. Here we manually maintain a message history and pass it to the model on every call, giving it 'memory'.",
  category: "langchain",
  code: `import { ChatOpenAI } from "@langchain/openai";
import { ChatPromptTemplate, MessagesPlaceholder } from "@langchain/core/prompts";
import { HumanMessage, AIMessage } from "@langchain/core/messages";

const model = new ChatOpenAI({ model: "gpt-4o-mini" });
const history = [];

const prompt = ChatPromptTemplate.fromMessages([
  ["system", "You are a friendly assistant. Remember the full conversation."],
  new MessagesPlaceholder("history"),
  ["human", "{input}"],
]);

const chain = prompt.pipe(model);

// Turn 1
let res = await chain.invoke({ input: "My name is Alice.", history });
history.push(new HumanMessage("My name is Alice."));
history.push(new AIMessage(res.content));

// Turn 2 — the model remembers!
res = await chain.invoke({ input: "What is my name?", history });
console.log(res.content); // "Your name is Alice!"`,
  inputs: [
    {
      name: "message",
      label: "Message (conversation continues across calls)",
      type: "text",
      placeholder: "e.g. My name is Alice.",
    },
    {
      name: "sessionId",
      label: "Session ID (change to start a new conversation)",
      type: "text",
      placeholder: "default",
    },
  ],
};

export async function run({ message, sessionId = "default" }) {
  if (!sessions.has(sessionId)) {
    sessions.set(sessionId, []);
  }
  const history = sessions.get(sessionId);

  const model = new ChatOpenAI({ model: "gpt-4o-mini" });
  const prompt = ChatPromptTemplate.fromMessages([
    ["system", "You are a friendly assistant. Remember the full conversation."],
    new MessagesPlaceholder("history"),
    ["human", "{input}"],
  ]);

  const chain = prompt.pipe(model);
  const response = await chain.invoke({ input: message, history });

  history.push(new HumanMessage(message));
  history.push(new AIMessage(response.content));

  const turns = [];
  for (let i = 0; i < history.length; i += 2) {
    turns.push({
      user: history[i].content,
      assistant: history[i + 1].content,
    });
  }

  return { output: response.content, turns, totalTurns: turns.length };
}

export function resetSession(sessionId = "default") {
  sessions.delete(sessionId);
}
