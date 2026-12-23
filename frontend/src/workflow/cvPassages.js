export function cvSource(value, path = "") {
  if (typeof value === "string") return value.trim() ? [`${path}: ${value}`] : [];
  if (Array.isArray(value)) return value.flatMap((item, index) => cvSource(item, `${path}[${index + 1}]`));
  if (value && typeof value === "object") {
    return Object.entries(value)
      .filter(([key]) => !["id", "profile_image", "icon", "icon_candidates"].includes(key))
      .flatMap(([key, item]) => cvSource(item, path ? `${path}.${key}` : key));
  }
  return [];
}

export function cvPassages(data, path = []) {
  if (typeof data === "string") {
    const key = path.at(-1);
    const section = path[0];
    const editable = section === "summary" || ["text", "notes", "description", "highlights", "items"].includes(key)
      || (typeof key === "number" && ["highlights", "items"].includes(path.at(-2)));
    if (!editable) return [];
    const sourcePath = path.map((part, index) => typeof part === "number" ? `[${part + 1}]` : `${index ? "." : ""}${part}`).join("");
    const sectionLabel = section.charAt(0).toUpperCase() + section.slice(1);
    const entry = typeof path[1] === "number" ? ` · Entry ${path[1] + 1}` : "";
    const bullet = path.includes("bullets") ? ` · Highlight ${path[path.indexOf("bullets") + 1] + 1}` : "";
    return [{ path, sourcePath, text: data, label: `${sectionLabel}${entry}${bullet}` }];
  }
  if (Array.isArray(data)) return data.flatMap((item, index) => cvPassages(item, [...path, index]));
  if (data && typeof data === "object") return Object.entries(data).flatMap(([key, item]) => cvPassages(item, [...path, key]));
  return [];
}

export function replaceCvPassage(data, path, text) {
  if (!path.length) return text;
  const [key, ...rest] = path;
  const copy = Array.isArray(data) ? [...data] : { ...data };
  copy[key] = replaceCvPassage(data[key], rest, text);
  return copy;
}

export function evidencePassage(result, item, passages) {
  if (!item.cv_quote || !Number.isInteger(item.cv_start) || !Number.isInteger(item.cv_end)) return null;
  const source = Array.from(result.cvText);
  if (source.slice(item.cv_start, item.cv_end).join("") !== item.cv_quote) return null;
  const matches = passages.filter((passage) => {
    const field = `${passage.sourcePath}: ${passage.text}`;
    const start = result.cvText.indexOf(field);
    if (start < 0 || result.cvText.lastIndexOf(field) !== start
      || (start > 0 && result.cvText[start - 1] !== "\n")) return false;
    const end = start + field.length;
    if (end < result.cvText.length && result.cvText[end] !== "\n") return false;
    const fieldStart = Array.from(result.cvText.slice(0, start)).length;
    return item.cv_start >= fieldStart + Array.from(`${passage.sourcePath}: `).length
      && item.cv_end <= fieldStart + Array.from(field).length;
  });
  return matches.length === 1 ? matches[0] : null;
}
