import 'dotenv/config';
import { ChatOllama } from '@langchain/ollama';

const llm = new ChatOllama({
  baseUrl: process.env.OLLAMA_BASE_URL,
  model: process.env.OLLAMA_MODEL,
  temperature: 0,
  numPredict: 512,
  numCtx: 4096,
});

export default llm;
