export function groupCvProfiles(sorted, matches, collapsed, showRelated) {
  const saved = sorted.filter((profile) => !profile.__isDraftEntry);
  const byId = new Map(saved.map((profile) => [profile.profile_id, profile]));
  const children = new Map();
  for (const profile of saved) {
    const parent = byId.get(profile.parent_profile_id);
    if (!parent || parent === profile) continue;
    if (!children.has(parent)) children.set(parent, []);
    children.get(parent).push(profile);
  }

  // The first sorted match determines the family's position, even if it's a copy.
  const visited = new Set();
  const families = [];
  const selectable = [];
  const matched = new Set(matches);
  let related = 0;
  for (const match of matches) {
    if (visited.has(match)) continue;
    let root = match;
    const path = new Set();
    while (!root.__isDraftEntry && byId.has(root.parent_profile_id) && !path.has(root)) {
      path.add(root);
      root = byId.get(root.parent_profile_id);
    }
    const stack = [{ profile: root, parent: null }];
    while (stack.length) {
      const { profile, parent } = stack.pop();
      if (visited.has(profile)) continue;
      visited.add(profile);
      const context = !matched.has(profile);
      if (context) related++;
      const node = {
        profile, context, copies: [],
        source: parent?.profile || (profile !== root ? byId.get(profile.parent_profile_id) : null),
        depth: parent ? parent.depth + 1 : 0,
        hidden: Boolean(parent && (parent.hidden || collapsed.has(parent.profile.profile_id)))
      };
      const included = !context || showRelated;
      if (included) {
        (parent ? parent.copies : families).push(node);
        if (!node.hidden && !context && !profile.__isDraftEntry) selectable.push(profile);
      }
      const copies = children.get(profile) || [];
      for (let i = copies.length - 1; i >= 0; i--) {
        stack.push({ profile: copies[i], parent: included ? node : null });
      }
    }
  }
  return { families, selectable, related };
}
