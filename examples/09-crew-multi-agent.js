import { ChatOpenAI } from "@langchain/openai";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";

class Agent {
  constructor({ role, goal, backstory, model }) {
    this.role = role;
    this.goal = goal;
    this.backstory = backstory;
    this.model = model;
  }

  async executeTask(taskDescription, context = "") {
    const prompt = ChatPromptTemplate.fromMessages([
      [
        "system",
        `You are a {role}.\n{backstory}\nYour goal: {goal}${context ? "\n\nContext from previous tasks:\n{context}" : ""}`,
      ],
      ["human", "{task}"],
    ]);

    const chain = prompt.pipe(this.model).pipe(new StringOutputParser());
    return chain.invoke({
      role: this.role,
      backstory: this.backstory,
      goal: this.goal,
      task: taskDescription,
      context,
    });
  }
}

class Task {
  constructor({ description, agent }) {
    this.description = description;
    this.agent = agent;
  }
}

class Crew {
  constructor({ agents, tasks }) {
    this.agents = agents;
    this.tasks = tasks;
  }

  async kickoff() {
    const results = [];
    let context = "";

    for (const task of this.tasks) {
      const result = await task.agent.executeTask(task.description, context);
      results.push({ agent: task.agent.role, task: task.description, result });
      context += `\n\n[${task.agent.role}]:\n${result}`;
    }

    return results;
  }
}

export const meta = {
  id: "crew-multi-agent",
  title: "9. CrewAI – Multi-Agent",
  description:
    "A minimal CrewAI-style setup: two basic agents (Researcher + Writer) collaborate sequentially. The first agent's output feeds into the next as context.",
  category: "crewai",
  code: `import { ChatOpenAI } from "@langchain/openai";

const model = new ChatOpenAI({ model: "gpt-4o-mini" });

// Agent = role + goal + backstory
const researcher = new Agent({
  role: "Researcher",
  goal: "Gather key facts about the topic",
  backstory: "You are a research assistant who provides concise factual briefings.",
  model,
});

const writer = new Agent({
  role: "Writer",
  goal: "Turn research into a short readable summary",
  backstory: "You are a writer who creates clear, concise paragraphs from raw notes.",
  model,
});

// Each Task is assigned to one Agent
const crew = new Crew({
  agents: [researcher, writer],
  tasks: [
    new Task({ description: "List 5 key facts about: {topic}", agent: researcher }),
    new Task({ description: "Write a 3-sentence summary from the facts above", agent: writer }),
  ],
});

const results = await crew.kickoff();`,
  inputs: [
    {
      name: "topic",
      label: "Topic",
      type: "text",
      placeholder: "e.g. The James Webb Space Telescope",
    },
  ],
};

export async function run({ topic }) {
  const model = new ChatOpenAI({ model: "gpt-4o-mini" });

  const researcher = new Agent({
    role: "Researcher",
    goal: "Gather key facts about the given topic",
    backstory: "You are a research assistant who provides concise, factual briefings.",
    model,
  });

  const writer = new Agent({
    role: "Writer",
    goal: "Turn raw research into a short, readable summary",
    backstory: "You are a writer who creates clear, concise paragraphs from raw notes.",
    model,
  });

  const crew = new Crew({
    agents: [researcher, writer],
    tasks: [
      new Task({
        description: `List 5 key facts about: "${topic}"`,
        agent: researcher,
      }),
      new Task({
        description: "Using the research above, write a 3-sentence summary.",
        agent: writer,
      }),
    ],
  });

  const results = await crew.kickoff();
  return { output: results };
}
