"use client"

import { useState } from "react"

import { SegmentedControl } from "@/components/ui/segmented-control"

import { AddUrlForm } from "./add-url-form"
import { DiscoverSourcesForm } from "./discover-sources-form"
import { DocumentUploadForm } from "./document-upload-form"

type SourceInputMode = "upload" | "url" | "discover"

type SourcesInputSectionProps = {
  notebookId: string
  existingSourceUrls: string[]
}

export const SourcesInputSection = ({
  notebookId,
  existingSourceUrls,
}: SourcesInputSectionProps) => {
  const [mode, setMode] = useState<SourceInputMode>("discover")

  return (
    <div
      className="
        flex
        flex-col
        gap-4
      "
    >
      <SegmentedControl.Root
        value={[mode]}
        onValueChange={(values) => {
          const nextMode = values[0]
          if (nextMode === "upload" || nextMode === "url" || nextMode === "discover") {
            setMode(nextMode)
          }
        }}
      >
        <SegmentedControl.Item value="discover">Discover</SegmentedControl.Item>
        <SegmentedControl.Item value="upload">Upload</SegmentedControl.Item>
        <SegmentedControl.Item value="url">Paste URL</SegmentedControl.Item>
      </SegmentedControl.Root>
      {mode === "discover" ? (
        <DiscoverSourcesForm
          notebookId={notebookId}
          existingSourceUrls={existingSourceUrls}
        />
      ) : mode === "upload" ? (
        <DocumentUploadForm notebookId={notebookId} />
      ) : (
        <AddUrlForm notebookId={notebookId} />
      )}
    </div>
  )
}
