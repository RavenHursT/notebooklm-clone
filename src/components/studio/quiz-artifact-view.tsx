"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { QuizArtifact } from "@/lib/schemas/studio";

type QuizArtifactViewProps = {
  artifact: QuizArtifact;
};

export const QuizArtifactView = ({ artifact }: QuizArtifactViewProps) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const question = artifact.questions[currentIndex];

  const handleNext = () => {
    setSelectedIndex(null);
    setCurrentIndex((index) => (index + 1) % artifact.questions.length);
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
          Question {currentIndex + 1} of {artifact.questions.length}
        </span>
      </div>
      <p className="font-medium">{question.question}</p>
      <div
        className="
          flex
          flex-col
          gap-2
        "
      >
        {question.options.map((option, index) => {
          const isSelected = selectedIndex === index;
          const isCorrect = index === question.answerIndex;
          const showResult = selectedIndex !== null;

          return (
            <button
              key={`${question.question}-${option}`}
              type="button"
              disabled={selectedIndex !== null}
              onClick={() => setSelectedIndex(index)}
              className={`
                rounded-lg
                border
                px-3
                py-2
                text-left
                text-sm
                ${showResult && isCorrect ? "border-emerald-500 bg-emerald-50" : ""}
                ${showResult && isSelected && !isCorrect ? "border-red-500 bg-red-50" : ""}
              `}
            >
              {option}
            </button>
          );
        })}
      </div>
      {selectedIndex !== null && question.explanation ? (
        <p className="text-muted-foreground text-sm">{question.explanation}</p>
      ) : null}
      <Button type="button" variant="outline" onClick={handleNext}>
        Next question
      </Button>
    </div>
  );
};
