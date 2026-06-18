const needsQuotedLabel = (label: string) =>
  /[()'"*#&;<>[\]{}|\\/]/.test(label) || /[^\x00-\x7F]/.test(label);

const quoteMermaidLabel = (label: string) =>
  label.replace(/"/g, "#quot;").replace(/\]/g, "#93;");

export const sanitizeMermaidForRender = (source: string) =>
  source.replace(
    /(\b[A-Za-z0-9_]+)\[([^\]\n]+)\]/g,
    (match, nodeId: string, label: string) => {
      const trimmed = label.trim();

      if (!trimmed || (trimmed.startsWith('"') && trimmed.endsWith('"'))) {
        return match;
      }

      return needsQuotedLabel(trimmed)
        ? `${nodeId}["${quoteMermaidLabel(trimmed)}"]`
        : match;
    },
  );
