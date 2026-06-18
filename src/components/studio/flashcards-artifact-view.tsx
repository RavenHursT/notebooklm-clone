"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { FlashcardsArtifact } from "@/lib/schemas/studio";

type FlashcardsArtifactViewProps = {
  artifact: FlashcardsArtifact;
};

export const FlashcardsArtifactView = ({ artifact }: FlashcardsArtifactViewProps) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const card = artifact.cards[currentIndex];

  const handleNext = () => {
    setIsFlipped(false);
    setCurrentIndex((index) => (index + 1) % artifact.cards.length);
  };

  return (
    <div
      className="
        flex
        flex-col
        gap-4
      "
    >
      <div
        className="
          flex
          items-center
          justify-between
          gap-3
        "
      >
        <h3 className="text-lg font-semibold">{artifact.title}</h3>
        <span className="text-muted-foreground text-sm">
          Card {currentIndex + 1} of {artifact.cards.length}
        </span>
      </div>
      <button
        type="button"
        onClick={() => setIsFlipped((value) => !value)}
        className="
          bg-muted
          min-h-40
          rounded-xl
          border
          px-6
          py-8
          text-center
          text-sm
        "
      >
        {isFlipped ? card.back : card.front}
      </button>
      <div
        className="
          flex
          gap-2
        "
      >
        <Button type="button" variant="outline" onClick={() => setIsFlipped((value) => !value)}>
          Flip
        </Button>
        <Button type="button" onClick={handleNext}>
          Next card
        </Button>
      </div>
    </div>
  );
};
