mkdir ynov-langchain
cd ynov-langchain
npm init -y

# 2. Set it to ESM (needed for LangChain.js)

npm pkg set type="module"

# 3. Install all dependencies

npm install express dotenv langchain @langchain/openai @langchain/core @langchain/textsplitters zod

# 4. Create the env file with your OpenAI key

echo "OPENAI_API_KEY=sk-your-key-here" > .env

# 5. Start the server

node server.js
