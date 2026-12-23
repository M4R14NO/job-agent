const normalize = (text) => text.normalize("NFKC").replace(/\s+/gu, " ").trim();

export async function findPdfPassage(pdf, text) {
  const needle = normalize(text);
  if (!needle) return null;
  let match = null;
  for (let number = 1; number <= pdf.numPages; number++) {
    const page = await pdf.getPage(number);
    const { items } = await page.getTextContent();
    const runs = [];
    let line = "";
    for (const item of items) {
      if (!item.str) continue;
      const start = line.length;
      const fragment = item.str.normalize("NFKC").replace(/\s+/gu, " ");
      line += line.endsWith(" ") ? fragment.trimStart() : fragment;
      runs.push({ item, start, end: line.length });
      if (item.hasEOL && !line.endsWith(" ")) line += " ";
    }
    const start = line.indexOf(needle);
    if (start < 0) continue;
    if (match || start !== line.lastIndexOf(needle)) return null;
    const end = start + needle.length;
    if (/[\p{L}\p{N}]/u.test(line[start - 1] || "") || /[\p{L}\p{N}]/u.test(line[end] || "")) return null;
    const viewport = page.getViewport({ scale: 1 });
    const boxes = [];
    for (const run of runs) {
      const { item } = run;
      if (run.end <= start || run.start >= end || !item.width || !item.height || !item.str.trim()) continue;
      const [x, y] = viewport.convertToViewportPoint(item.transform[4], item.transform[5]);
      boxes.push({
        left: `${100 * x / viewport.width}%`, top: `${100 * (y - item.height) / viewport.height}%`,
        width: `${100 * item.width / viewport.width}%`, height: `${115 * item.height / viewport.height}%`
      });
    }
    match = { number, boxes };
  }
  return match?.boxes.length ? match : null;
}
