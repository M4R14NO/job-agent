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

export function cvPassages(data, path = [], root = data) {
  if (typeof data === "string") {
    const key = path.at(-1);
    const section = path[0];
    const editable = section === "summary" || ["text", "notes", "description", "highlights", "items"].includes(key)
      || (typeof key === "number" && ["highlights", "items"].includes(path.at(-2)));
    if (!editable) return [];
    const sourcePath = path.map((part, index) => typeof part === "number" ? `[${part + 1}]` : `${index ? "." : ""}${part}`).join("");
    const sectionLabel = section.charAt(0).toUpperCase() + section.slice(1);
    const entry = typeof path[1] === "number" ? ` · ${entryName(root[section], path[1])}` : "";
    const bullet = path.includes("bullets") ? ` · Bullet ${path[path.indexOf("bullets") + 1] + 1}` : "";
    const skill = path.at(-2) === "items" ? ` · Skill ${key + 1}` : "";
    return [{ path, sourcePath, text: data, label: `${sectionLabel}${entry}${bullet}${skill}` }];
  }
  if (Array.isArray(data)) return data.flatMap((item, index) => cvPassages(item, [...path, index], root));
  if (data && typeof data === "object") return Object.entries(data).flatMap(([key, item]) => cvPassages(item, [...path, key], root));
  return [];
}

function entryName(entries, index) {
  const entry = entries[index];
  const name = [entry.organization, entry.title, entry.category, entry.name, entry.period].filter(Boolean).join(" · ");
  return [name, entries.length > 1 && `${index + 1} of ${entries.length}`].filter(Boolean).join(" · ") || "Entry 1";
}

export function cvPlacements(data) {
  const additions = [];
  for (const [section, field, kind] of [["experience", "bullets", "bullet"], ["skills", "items", "skill"]]) {
    if (!Array.isArray(data[section])) continue;
    data[section].forEach((entry, index) => {
      if (!Array.isArray(entry?.[field])) return;
      additions.push({
        kind, path: [section, index, field], sourcePath: `${section}[${index + 1}].${field}+`,
        label: `New ${kind} · ${entryName(data[section], index)}`, text: "", organization: entry.organization
      });
    });
  }
  return [...additions, ...cvPassages(data)];
}

export function invalidSkillText(placement, text) {
  return placement?.path[0] === "skills" && /[,\r\n]/.test(text);
}

export function guidedPlacements(data, result, item, experience) {
  const placements = cvPlacements(data);
  const bullets = placements.filter((entry) => entry.kind === "bullet");
  const suggested = item.cv_quote
    ? evidencePassage(result, item, placements.filter((entry) => !entry.kind))
    : matchingRole(data, bullets, experience, item.requirement);
  return { suggested, placements: suggested ? [suggested, ...placements.filter((entry) => entry !== suggested)] : placements };
}

function matchingRole(data, bullets, experience, requirement) {
  const words = (text) => ` ${text.toLowerCase().replace(/[^\p{L}\p{N}+#]+/gu, " ").trim()} `;
  const notes = words(experience);
  const named = bullets.filter(({ organization }) => organization && notes.includes(words(organization)));
  const roles = named.length ? named.filter((entry) => !named.some((other) =>
    words(other.organization) !== words(entry.organization) && words(other.organization).includes(words(entry.organization)))) : bullets;
  if (roles.length === 1 && named.length) return roles[0];
  const terms = new Set(words(`${experience} ${requirement}`).split(" ").filter((word) => word.length >= 3));
  const ranked = roles.map((entry) => {
    const role = data.experience[entry.path[1]];
    const tokens = new Set(words([role.title, ...role.bullets.map((bullet) => bullet.text)].join(" ")).split(" "));
    return { entry, score: [...terms].filter((term) => tokens.has(term)).length };
  }).sort((a, b) => b.score - a.score);
  return ranked[0]?.score >= 2 && ranked[0].score > (ranked[1]?.score || 0) ? ranked[0].entry : null;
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
