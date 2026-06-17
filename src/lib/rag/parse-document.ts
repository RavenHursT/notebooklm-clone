import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";
import { getData } from "pdf-parse/worker";

type ParsedDocument = {
  text: string;
  metadata: Record<string, unknown>;
};

let pdfWorkerConfigured = false;

const ensurePdfWorker = () => {
  if (pdfWorkerConfigured) {
    return;
  }

  PDFParse.setWorker(getData());
  pdfWorkerConfigured = true;
};

export const parseDocument = async (
  buffer: Buffer,
  mimeType: string,
): Promise<ParsedDocument> => {
  if (mimeType === "text/plain" || mimeType === "text/markdown") {
    return {
      text: buffer.toString("utf-8"),
      metadata: {},
    };
  }

  if (mimeType === "application/pdf") {
    ensurePdfWorker();
    const parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    await parser.destroy();

    return {
      text: result.text,
      metadata: { pages: result.total },
    };
  }

  if (
    mimeType ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const { value } = await mammoth.extractRawText({ buffer });

    return {
      text: value,
      metadata: {},
    };
  }

  throw new Error("Unsupported document type.");
};
