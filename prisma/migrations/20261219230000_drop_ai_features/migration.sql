-- Remove all AI features (RAG documents, embeddings, chat logs, feedback).
-- Child tables first so FK constraints drop with them.
DROP TABLE IF EXISTS "AiFeedback";
DROP TABLE IF EXISTS "AiChatMessage";
DROP TABLE IF EXISTS "AiChunk";
DROP TABLE IF EXISTS "AiDocument";

DROP TYPE IF EXISTS "ChatRole";
DROP TYPE IF EXISTS "AiDocumentSourceType";

-- pgvector is no longer used by any column.
DROP EXTENSION IF EXISTS "vector";
