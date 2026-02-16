export interface WhoisData {
  [key: string]: string | string[];
}

/**
 * Parses WHOIS text into an array of sections (objects).
 * This preserves the relationship between fields in a specific block.
 */
export function parseWhois(rawText: string): WhoisData[] {
  const sections: WhoisData[] = [];
  let currentSection: WhoisData = {};
  let hasData = false;
  let lastKey: string | null = null;

  const lines = rawText.split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();

    // 1. IDENTIFY SECTION BREAKS
    if (!trimmed || trimmed.startsWith('%') || trimmed.startsWith('#')) {
      if (hasData) {
        sections.push(currentSection);
        currentSection = {};
        hasData = false;
        lastKey = null;
      }
      continue;
    }

    // 2. HANDLE CONTINUATION LINES
    if (line.startsWith(' ') || line.startsWith('\t')) {
      if (lastKey && currentSection[lastKey]) {
        const value = trimmed;
        if (Array.isArray(currentSection[lastKey])) {
          (currentSection[lastKey] as string[])[(currentSection[lastKey] as string[]).length - 1] += ` ${value}`;
        } else {
          currentSection[lastKey] += ` ${value}`;
        }
      }
      continue;
    }

    // 3. PARSE KEY-VALUE PAIRS
    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) continue;

    const rawKey = line.slice(0, colonIndex).trim();
    const value = line.slice(colonIndex + 1).trim();
    
    if (!rawKey) continue;

    const key = rawKey.toLowerCase().replace(/[-_\s]/g, '');
    lastKey = key;
    hasData = true;

    if (currentSection[key]) {
      if (Array.isArray(currentSection[key])) {
        (currentSection[key] as string[]).push(value);
      } else {
        currentSection[key] = [currentSection[key] as string, value];
      }
    } else {
      currentSection[key] = value;
    }
  }

  if (hasData) {
    sections.push(currentSection);
  }

  return sections;
}


export function getWhoisField(section: WhoisData, key: string): string | null {
  const normalizedKey = key.toLowerCase().replace(/[-_\s]/g, '');
  const val = section[normalizedKey];
  if (!val) return null;
  return Array.isArray(val) ? val.join(', ') : val;
}