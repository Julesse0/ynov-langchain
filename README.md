# LangChain & CrewAI Lab

Interactive JavaScript examples for learning LangChain.js and CrewAI concepts.

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Create your .env file with your OpenAI key
cp .env.example .env
# Edit .env and paste your key: OPENAI_API_KEY=sk-...

# 3. Run the server
npm start

# Or with auto-reload during development
npm run dev
```

Open **http://localhost:3000** in your browser.

## Examples

| # | Name | Concepts |
|---|------|----------|
| 1 | **Simple Chat** | `ChatOpenAI`, `.invoke()` |
| 2 | **Prompt Templates** | `ChatPromptTemplate`, system/human messages, variables |
| 3 | **LCEL Chains** | `.pipe()`, `RunnableSequence`, chaining two LLM calls |
| 4 | **Conversation Memory** | `MessagesPlaceholder`, `HumanMessage` / `AIMessage`, multi-turn |
| 5 | **Streaming** | `model.stream()`, Server-Sent Events (SSE) |
| 6 | **Structured Output** | Zod schemas, `.withStructuredOutput()` |
| 7 | **Agents & Tools** | `DynamicTool`, `AgentExecutor`, `createToolCallingAgent` |
| 8 | **RAG** | `RecursiveCharacterTextSplitter`, `OpenAIEmbeddings`, `MemoryVectorStore` |
| 9 | **CrewAI Multi-Agent** | Agent roles/goals/backstory, sequential task pipeline, shared context |

## Tech stack

- **Runtime**: Node.js (ESM)
- **Backend**: Express
- **AI**: LangChain.js + OpenAI (`gpt-4o-mini`)
- **Frontend**: Vanilla HTML / CSS / JS (no build step)

## Requirements

- Node.js 18+
- An OpenAI API key
