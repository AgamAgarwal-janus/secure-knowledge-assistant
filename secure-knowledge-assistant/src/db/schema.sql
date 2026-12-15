CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS document_chunks (
    chunk_id TEXT PRIMARY KEY,

    doc_id TEXT NOT NULL,
    title TEXT NOT NULL,
    file_name TEXT NOT NULL,

    section TEXT NOT NULL,
    parent_section TEXT,

    content TEXT NOT NULL,

    team TEXT NOT NULL
        CHECK (team IN ('all', 'hr', 'finance')),

    version TEXT NOT NULL,
    document_date DATE NOT NULL,

    status TEXT NOT NULL,
    is_current BOOLEAN NOT NULL,

    embedding VECTOR(384) NOT NULL,

    created_at TIMESTAMPTZ DEFAULT NOW()
);