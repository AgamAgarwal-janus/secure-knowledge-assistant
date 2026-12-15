export function cosineSimilarity(vectorA, vectorB) {
  if (vectorA.length !== vectorB.length) {
    throw new Error('Vector dimensions must match');
  }

  return vectorA.reduce((sum, value, index) => {
    return sum + value * vectorB[index];
  }, 0);
}
