export const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024;

export const ALLOWED_MIME_TYPES = new Set([
  "text/plain",
  "text/markdown",
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export const ALLOWED_EXTENSIONS = new Set([".txt", ".md", ".pdf", ".docx"]);

export const CHUNK_SIZE = 800;
export const CHUNK_OVERLAP = 150;
export const EMBEDDING_BATCH_SIZE = 16;
export const STORAGE_BUCKET = "nlm-documents";

export const getExtension = (fileName: string) => {
  const dotIndex = fileName.lastIndexOf(".");

  return dotIndex === -1 ? "" : fileName.slice(dotIndex).toLowerCase();
};

export const resolveMimeType = (fileName: string, mimeType: string) => {
  if (ALLOWED_MIME_TYPES.has(mimeType)) {
    return mimeType;
  }

  const extension = getExtension(fileName);

  if (extension === ".txt") {
    return "text/plain";
  }

  if (extension === ".md") {
    return "text/markdown";
  }

  if (extension === ".pdf") {
    return "application/pdf";
  }

  if (extension === ".docx") {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }

  return mimeType;
};

export const isSupportedDocument = (fileName: string, mimeType: string) => {
  const resolvedMimeType = resolveMimeType(fileName, mimeType);

  return (
    ALLOWED_MIME_TYPES.has(resolvedMimeType) &&
    ALLOWED_EXTENSIONS.has(getExtension(fileName))
  );
};
