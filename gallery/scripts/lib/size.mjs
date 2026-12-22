/** Picks the metric part of The Met's dimensions text, e.g. "18 x 16 in. (45.7 x 40.6 cm)" -> "45.7 × 40.6 cm". */
export function metricSize(dimensions) {
  const text = (dimensions ?? '').replace(/\s+/g, ' ');
  const inBrackets = text.match(/\(([\d.]+(?:\s*[x×]\s*[\d.]+)*)\s*(cm|m)\b[^)]*\)/);
  // Ancient works list the metric value first: "H. 13 cm (5 1/8 in.)".
  const match = inBrackets ?? text.match(/([\d.]+(?:\s*[x×]\s*[\d.]+)*)\s*(cm|m)\b/);
  if (!match) return '';
  const values = match[1].split(/\s*[x×]\s*/).map((value) => String(Number(value)));
  return `${values.join(' × ')} ${match[2]}`;
}
