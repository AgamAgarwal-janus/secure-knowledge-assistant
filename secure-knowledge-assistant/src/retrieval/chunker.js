export function chunkDocument(document) {
  const { metadata, content, fileName } = document;

  const lines = content.split(/\r?\n/);

  const chunks = [];

  let parentSection = '';
  let currentSection = '';
  let currentContent = [];

  function saveChunk() {
    const text = currentContent.join('\n').trim();

    if (!text) {
      currentContent = [];
      return;
    }

    const section = currentSection || metadata.title;

    chunks.push({
      chunkId: `${metadata.doc_id}-v${metadata.version}-${chunks.length + 1}`,

      content: text,

      metadata: {
        ...metadata,
        fileName,
        section,
        parentSection,
      },
    });

    currentContent = [];
  }

  for (const line of lines) {
    if (line.startsWith('## ')) {
      saveChunk();

      parentSection = line.slice(3).trim();
      currentSection = parentSection;
    } else if (line.startsWith('### ')) {
      saveChunk();

      currentSection = line.slice(4).trim();
    } else if (line.startsWith('# ')) {
      // Document title is already present in metadata.
      continue;
    } else {
      currentContent.push(line);
    }
  }

  saveChunk();

  return chunks;
}
