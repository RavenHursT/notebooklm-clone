"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { registerUploadedDocument } from "@/app/notebooks/[notebookId]/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingEllipsis } from "@/components/ui/loading-ellipsis";
import {
  isSupportedDocument,
  MAX_DOCUMENT_BYTES,
  resolveMimeType,
  STORAGE_BUCKET,
} from "@/lib/rag/constants";
import { createClient } from "@/lib/supabase/client";

type DocumentUploadFormProps = {
  notebookId: string;
};

export const DocumentUploadForm = ({ notebookId }: DocumentUploadFormProps) => {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(false);
    setIsUploading(true);

    const formData = new FormData(event.currentTarget);
    const file = formData.get("file");

    if (!(file instanceof File)) {
      setError("Please choose a file to upload.");
      setIsUploading(false);
      return;
    }

    if (file.size === 0) {
      setError("The selected file is empty.");
      setIsUploading(false);
      return;
    }

    if (file.size > MAX_DOCUMENT_BYTES) {
      setError("Files must be 20 MB or smaller.");
      setIsUploading(false);
      return;
    }

    const resolvedMimeType = resolveMimeType(file.name, file.type);

    if (!isSupportedDocument(file.name, resolvedMimeType)) {
      setError("Supported formats: .txt, .md, .pdf, and .docx.");
      setIsUploading(false);
      return;
    }

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("You must be logged in to upload documents.");
      setIsUploading(false);
      return;
    }

    const documentId = crypto.randomUUID();
    const storagePath = `${user.id}/${notebookId}/${documentId}/${file.name}`;
    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(storagePath, file, {
        contentType: resolvedMimeType,
        upsert: false,
      });

    if (uploadError) {
      setError(uploadError.message);
      setIsUploading(false);
      return;
    }

    const registration = await registerUploadedDocument({
      notebookId,
      documentId,
      fileName: file.name,
      mimeType: resolvedMimeType,
      storagePath,
      fileSize: file.size,
    });

    if (registration.error) {
      await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
      setError(registration.error);
      setIsUploading(false);
      return;
    }

    formRef.current?.reset();
    setSuccess(true);
    setIsUploading(false);
    router.refresh();
  };

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="
        flex
        flex-col
        gap-3
      "
    >
      <Input
        name="file"
        type="file"
        accept=".txt,.md,.pdf,.docx,text/plain,text/markdown,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        required
        disabled={isUploading}
      />
      <div
        className="
          flex
          items-center
          justify-between
          gap-3
        "
      >
        <p className="text-muted-foreground text-xs">
          Supported: .txt, .md, .pdf, .docx — max 20 MB
        </p>
        <Button type="submit" disabled={isUploading}>
          {isUploading ? (
            <>
              Uploading
              <LoadingEllipsis />
            </>
          ) : (
            "Upload source"
          )}
        </Button>
      </div>
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
      {success ? (
        <p className="text-sm text-emerald-600">Upload started. Processing will begin shortly.</p>
      ) : null}
    </form>
  );
};
