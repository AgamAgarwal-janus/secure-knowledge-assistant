import {
  AutoTokenizer,
  AutoModelForSequenceClassification,
} from '@huggingface/transformers';

const MODEL_NAME = 'Xenova/ms-marco-MiniLM-L-6-v2';

let rerankerPromise;

async function getReranker() {
  if (!rerankerPromise) {
    rerankerPromise = Promise.all([
      AutoTokenizer.from_pretrained(MODEL_NAME),
      AutoModelForSequenceClassification.from_pretrained(MODEL_NAME),
    ]);
  }

  return rerankerPromise;
}

export async function rerankResults(question, candidates, topK = 5) {
  if (candidates.length === 0) {
    return [];
  }

  const [tokenizer, model] = await getReranker();

  const results = [];

  for (const candidate of candidates) {
    const document = [candidate.title, candidate.section, candidate.content]
      .filter(Boolean)
      .join('\n');

    const inputs = tokenizer(question, {
      text_pair: document,
      padding: true,
      truncation: true,
      max_length: 512,
    });

    const output = await model(inputs);

    const rerankScore = Number(output.logits.data[0]);

    results.push({
      ...candidate,
      rerankScore,
    });
  }

  return results.sort((a, b) => b.rerankScore - a.rerankScore).slice(0, topK);
}
