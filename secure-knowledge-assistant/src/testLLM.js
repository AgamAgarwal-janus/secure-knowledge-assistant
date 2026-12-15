import llm from './services/llm.js';

async function testLLM() {
  try {
    const startTime = Date.now();

    const response = await llm.invoke('Explain RAG in two simple sentences.');

    console.log('LLM Response:');
    console.log(response.content);

    console.log('Time taken:', (Date.now() - startTime) / 1000, 'seconds');
  } catch (error) {
    console.error('LLM Error:', error.message);
  }
}

testLLM();
