import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import { validateMetadata } from './metadataValidator.js';

export async function loadDocuments(directoryPath) {
  const files = await fs.readdir(directoryPath);

  const markdownFiles = files.filter((file) => file.endsWith('.md'));

  const documents = await Promise.all(
    markdownFiles.map(async (file) => {
      const filePath = path.join(directoryPath, file);

      const rawContent = await fs.readFile(filePath, 'utf-8');

      const { data, content } = matter(rawContent);

      const metadata = validateMetadata(data, file);

      return {
        fileName: file,
        metadata,
        content: content.trim(),
      };
    }),
  );

  return documents;
}
