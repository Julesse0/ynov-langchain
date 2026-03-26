import { ChatOpenAI, OpenAIEmbeddings } from "@langchain/openai";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const DEFAULT_DOCUMENTS = `LangChain is a framework for developing applications powered by large language models (LLMs).
It provides tools for prompt management, chains, agents, memory, and retrieval-augmented generation.
LangChain was created by Harrison Chase and first released in October 2022.
The framework is available in Python and JavaScript/TypeScript.
LangChain Expression Language (LCEL) is a declarative way to compose chains using the .pipe() method.
Agents in LangChain can use tools like calculators, web search, and databases to answer questions.
RAG (Retrieval-Augmented Generation) combines a retriever with an LLM to answer questions from documents.
Vector stores like Pinecone, Chroma, and FAISS are used to store document embeddings for fast similarity search.
LangSmith is a platform by LangChain for debugging, testing, and monitoring LLM applications.
LangGraph is a library for building stateful, multi-actor applications with LLMs, built on top of LangChain.`;

function cosineSimilarity(a, b) {
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

export const meta = {
  id: "rag",
  title: "8. RAG (Retrieval-Augmented Generation)",
  description:
    "RAG grounds LLM answers in your own documents. We split text into chunks, create vector embeddings with OpenAI, find the most relevant chunks via cosine similarity, then generate an answer using only that context.",
  category: "langchain",
  code: `import { ChatOpenAI, OpenAIEmbeddings } from "@langchain/openai";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";

// 1. Split documents into chunks
const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 200,
  chunkOverlap: 30,
});
const chunks = await splitter.splitText(myText);

// 2. Embed all chunks + the question
const embeddings = new OpenAIEmbeddings();
const chunkVectors = await embeddings.embedDocuments(chunks);
const questionVector = await embeddings.embedQuery("What is LCEL?");

// 3. Find the top-k most similar chunks (cosine similarity)
const scored = chunks.map((chunk, i) => ({
  chunk,
  score: cosineSimilarity(questionVector, chunkVectors[i]),
}));
scored.sort((a, b) => b.score - a.score);
const topChunks = scored.slice(0, 3);

// 4. Generate an answer from the retrieved context
const prompt = ChatPromptTemplate.fromTemplate(
  "Answer from this context:\\n{context}\\n\\nQuestion: {question}"
);
const chain = prompt
  .pipe(new ChatOpenAI({ model: "gpt-4o-mini" }))
  .pipe(new StringOutputParser());

const answer = await chain.invoke({
  context: topChunks.map(c => c.chunk).join("\\n"),
  question: "What is LCEL?",
});`,
  inputs: [
    {
      name: "documents",
      label: "Documents (paste your text, or leave empty for sample data)",
      type: "textarea",
      placeholder:
        "Paste text here… or leave empty to use sample data about LangChain.",
      rows: 5,
    },
    {
      name: "question",
      label: "Question to ask about the documents",
      type: "text",
      placeholder: "e.g. What is LCEL?",
    },
  ],
};

export async function run({ documents, question }) {
  const text = documents?.trim() || DEFAULT_DOCUMENTS;

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 200,
    chunkOverlap: 30,
  });
  const chunks = await splitter.splitText(text);

  const embeddingsModel = new OpenAIEmbeddings();
  const chunkVectors = await embeddingsModel.embedDocuments(chunks);
  const questionVector = await embeddingsModel.embedQuery(question);

  const scored = chunks.map((chunk, i) => ({
    chunk,
    score: cosineSimilarity(questionVector, chunkVectors[i]),
  }));
  scored.sort((a, b) => b.score - a.score);
  const topChunks = scored.slice(0, 3);

  const context = topChunks.map((c) => c.chunk).join("\n\n");

  const prompt = ChatPromptTemplate.fromTemplate(
    `Answer the question based only on the following context. If the answer is not in the context, say so.

Context:
{context}

Question: {question}`
  );

  const chain = prompt
    .pipe(new ChatOpenAI({ model: "gpt-4o-mini" }))
    .pipe(new StringOutputParser());

  const answer = await chain.invoke({ context, question });

  return {
    output: answer,
    chunks: topChunks.map((c) => `[score: ${c.score.toFixed(3)}] ${c.chunk}`),
    totalChunks: chunks.length,
  };
}
