"use client";

import { Maximize2, Minus, Plus, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { sanitizeMermaidForRender } from "@/lib/studio/sanitize-mermaid";

type MindMapArtifactViewProps = {
  mermaid: string;
};

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.15;

const clampZoom = (value: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));

type MermaidCanvasProps = {
  svgMarkup: string;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  interactive?: boolean;
};

const MermaidCanvas = ({
  svgMarkup,
  zoom,
  onZoomChange,
  interactive = false,
}: MermaidCanvasProps) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const panStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const panOffsetRef = useRef(panOffset);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    panOffsetRef.current = panOffset;
  }, [panOffset]);

  useEffect(() => {
    const content = contentRef.current;

    if (!content) {
      return;
    }

    content.innerHTML = svgMarkup;
  }, [svgMarkup]);

  useEffect(() => {
    const content = contentRef.current;

    if (!content) {
      return;
    }

    const svgElement = content.querySelector("svg");

    if (!svgElement) {
      return;
    }

    const viewBox = svgElement.getAttribute("viewBox");
    let baseWidth = Number.parseFloat(svgElement.getAttribute("width") ?? "");
    let baseHeight = Number.parseFloat(svgElement.getAttribute("height") ?? "");

    if (viewBox) {
      const [, , width, height] = viewBox.split(/\s+/).map(Number);

      if (width > 0 && height > 0) {
        baseWidth = width;
        baseHeight = height;
      }
    }

    if (!Number.isFinite(baseWidth) || baseWidth <= 0) {
      baseWidth = svgElement.getBoundingClientRect().width || 1200;
    }

    if (!Number.isFinite(baseHeight) || baseHeight <= 0) {
      baseHeight = svgElement.getBoundingClientRect().height || 800;
    }

    svgElement.style.display = "block";
    svgElement.style.maxWidth = "none";
    svgElement.style.width = `${baseWidth * zoom}px`;
    svgElement.style.height = `${baseHeight * zoom}px`;
  }, [svgMarkup, zoom]);

  const handleWheel = useCallback(
    (event: WheelEvent) => {
      if (!interactive) {
        return;
      }

      event.preventDefault();

      const delta = event.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP;

      onZoomChange(clampZoom(zoom + delta));
    },
    [interactive, onZoomChange, zoom],
  );

  useEffect(() => {
    const viewport = viewportRef.current;

    if (!viewport || !interactive) {
      return;
    }

    viewport.addEventListener("wheel", handleWheel, { passive: false });

    return () => {
      viewport.removeEventListener("wheel", handleWheel);
    };
  }, [handleWheel, interactive]);

  const handlePointerDown = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) {
      return;
    }

    panStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: panOffsetRef.current.x,
      originY: panOffsetRef.current.y,
    };
    setIsDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
  }, []);

  const handlePointerMove = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const panState = panStateRef.current;

    if (!panState || panState.pointerId !== event.pointerId) {
      return;
    }

    const deltaX = event.clientX - panState.startX;
    const deltaY = event.clientY - panState.startY;

    setPanOffset({
      x: panState.originX + deltaX,
      y: panState.originY + deltaY,
    });
  }, []);

  const handlePointerUp = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const panState = panStateRef.current;

    if (!panState || panState.pointerId !== event.pointerId) {
      return;
    }

    panStateRef.current = null;
    setIsDragging(false);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }, []);

  const handleDragStart = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  }, []);

  return (
    <div
      ref={viewportRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDragStart={handleDragStart}
      className={`
        h-full
        w-full
        overflow-hidden
        touch-none
        select-none
        ${isDragging ? "cursor-grabbing" : "cursor-grab"}
      `}
    >
      <div
        style={{
          transform: `translate(${panOffset.x}px, ${panOffset.y}px)`,
        }}
      >
        <div
          ref={contentRef}
          className="inline-block p-6"
        />
      </div>
    </div>
  );
};

export const MindMapArtifactView = ({ mermaid }: MindMapArtifactViewProps) => {
  const [svgMarkup, setSvgMarkup] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [previewZoom, setPreviewZoom] = useState(1);
  const [overlayZoom, setOverlayZoom] = useState(1);
  const [overlayViewKey, setOverlayViewKey] = useState(0);
  const sanitizedMermaid = sanitizeMermaidForRender(mermaid);

  useEffect(() => {
    let cancelled = false;

    const renderDiagram = async () => {
      try {
        const mermaidModule = await import("mermaid");
        mermaidModule.default.initialize({
          startOnLoad: false,
          theme: "neutral",
          securityLevel: "loose",
        });
        const { svg } = await mermaidModule.default.render(
          `mindmap-${Date.now()}`,
          sanitizedMermaid,
        );

        if (!cancelled) {
          setSvgMarkup(svg);
          setError(null);
        }
      } catch (renderError) {
        if (!cancelled) {
          const message =
            renderError instanceof Error ? renderError.message : "Unknown render error.";

          setSvgMarkup(null);
          setError(message);
        }
      }
    };

    void renderDiagram();

    return () => {
      cancelled = true;
    };
  }, [sanitizedMermaid]);

  const handleExpandedChange = (open: boolean) => {
    setExpanded(open);

    if (open) {
      setOverlayZoom(1);
      setOverlayViewKey((current) => current + 1);
    }
  };

  const handleResetView = () => {
    setOverlayZoom(1);
    setOverlayViewKey((current) => current + 1);
  };

  const handleDownload = () => {
    const blob = new Blob([mermaid], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "mindmap.mmd";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="
        flex
        flex-col
        gap-3
      "
    >
      {svgMarkup ? (
        <div
          className="
            relative
            min-h-[240px]
            rounded-lg
            border
          "
        >
          <div
            className="
              h-[280px]
              overflow-hidden
            "
          >
            <MermaidCanvas
              key={svgMarkup}
              svgMarkup={svgMarkup}
              zoom={previewZoom}
              onZoomChange={setPreviewZoom}
            />
          </div>
          <div
            className="
              pointer-events-none
              absolute
              inset-x-0
              bottom-0
              h-16
              bg-linear-to-t
              from-background
              to-transparent
            "
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="
              absolute
              top-3
              right-3
            "
            onClick={() => setExpanded(true)}
          >
            <Maximize2 className="size-4" />
            Expand
          </Button>
        </div>
      ) : (
        <div
          className="
            bg-muted/30
            min-h-[240px]
            rounded-lg
            border
          "
        />
      )}
      {error ? (
        <div
          className="
            flex
            flex-col
            gap-2
          "
        >
          <p className="text-destructive text-sm">
            Could not render the mind map diagram.
          </p>
          <pre
            className="
              bg-muted
              max-h-48
              overflow-auto
              rounded-lg
              p-3
              text-xs
            "
          >
            {error}
          </pre>
        </div>
      ) : null}
      <button
        type="button"
        onClick={handleDownload}
        className="
          text-primary
          w-fit
          text-sm
          underline
        "
      >
        Download Mermaid source
      </button>
      <Dialog open={expanded} onOpenChange={handleExpandedChange}>
        <DialogContent
          showCloseButton={false}
          className="
            !fixed
            !inset-3
            !top-3
            !right-3
            !bottom-3
            !left-3
            !z-50
            flex
            !h-[calc(100dvh-1.5rem)]
            !w-[calc(100dvw-1.5rem)]
            !max-w-none
            !translate-x-0
            !translate-y-0
            flex-col
            gap-0
            overflow-hidden
            p-0
          "
        >
          <DialogTitle className="sr-only">Mind map</DialogTitle>
          <div
            className="
              border-border
              flex
              shrink-0
              items-center
              justify-between
              gap-3
              border-b
              px-4
              py-3
            "
          >
            <p className="text-sm font-medium">Mind map</p>
            <div
              className="
                flex
                items-center
                gap-2
              "
            >
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Zoom out"
                onClick={() => setOverlayZoom((current) => clampZoom(current - ZOOM_STEP))}
              >
                <Minus className="size-4" />
              </Button>
              <span className="text-muted-foreground w-12 text-center text-xs tabular-nums">
                {Math.round(overlayZoom * 100)}%
              </span>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Zoom in"
                onClick={() => setOverlayZoom((current) => clampZoom(current + ZOOM_STEP))}
              >
                <Plus className="size-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetView}
              >
                <RotateCcw className="size-4" />
                Reset
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Close mind map"
                onClick={() => setExpanded(false)}
              >
                <X className="size-4" />
              </Button>
            </div>
          </div>
          <div
            className="
              bg-muted/20
              min-h-0
              flex-1
            "
          >
            {svgMarkup ? (
              <MermaidCanvas
                key={overlayViewKey}
                svgMarkup={svgMarkup}
                zoom={overlayZoom}
                onZoomChange={setOverlayZoom}
                interactive
              />
            ) : null}
          </div>
          <p className="text-muted-foreground shrink-0 px-4 py-2 text-xs">
            Click and drag or scroll to pan. Use the zoom buttons or scroll wheel to zoom.
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
};
