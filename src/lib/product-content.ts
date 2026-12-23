export interface DescriptionEntry {
  text: string;
  isListItem: boolean;
}

export type DescriptionBlock =
  | { type: "paragraph"; text: string }
  | { type: "list"; items: string[] };

export function descriptionText(description: string | null): string {
  return (description ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(?:[\w-]+\.)*chariow(?:\.com)?/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function descriptionEntries(
  description: string | null,
): DescriptionEntry[] {
  const elements =
    description?.match(/<(?:p|li)\b[^>]*>[\s\S]*?<\/(?:p|li)>/gi) ?? [];
  const entries = elements
    .map((element) => {
      const text = descriptionText(element);
      const bullet = text.match(/^[•·▪-]\s*(.+)$/u);

      return {
        text: bullet?.[1]?.trim() ?? text,
        isListItem: /^<li\b/i.test(element) || Boolean(bullet),
      };
    })
    .filter((entry) => entry.text);

  if (entries.length > 0) {
    return entries;
  }

  const text = descriptionText(description);
  return text ? [{ text, isListItem: false }] : [];
}

export function descriptionBlocks(
  description: string | null,
): DescriptionBlock[] {
  const blocks: DescriptionBlock[] = [];

  for (const entry of descriptionEntries(description)) {
    const previousBlock = blocks[blocks.length - 1];
    if (entry.isListItem && previousBlock?.type === "list") {
      previousBlock.items.push(entry.text);
    } else if (entry.isListItem) {
      blocks.push({ type: "list", items: [entry.text] });
    } else {
      blocks.push({ type: "paragraph", text: entry.text });
    }
  }

  return blocks;
}

export function publicBookName(name: string): string {
  return name.replace(/(?:[\w-]+\.)*chariow(?:\.com)?/gi, "").trim();
}

export function publicCategoryLabel(value: string, label: string): string {
  if (value === "education_and_learning") {
    return "Éducation et apprentissage";
  }
  return publicBookName(label);
}
