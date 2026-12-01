import {
  committeeTitleToSlug,
  getCommitteePayload,
  isCommitteeParentData,
  isCommitteeYearData,
  normalizeCommitteeId,
} from './committeeData';

export function buildCommitteeGroups(docs) {
  const groupsBySlug = new Map();
  const parentsById = new Map();

  for (const doc of docs) {
    const data = getCommitteePayload(doc);
    if (!isCommitteeParentData(data)) continue;

    const slug = committeeTitleToSlug(data.title);
    if (!slug) continue;

    const group = {
      parentId: String(doc._id),
      title: data.title?.trim() || '',
      slug,
      sortOrder: Number(data.sortOrder) || 0,
      yearDocIds: [],
    };

    parentsById.set(String(doc._id), group);
    const existing = groupsBySlug.get(slug);
    if (!existing || group.sortOrder < existing.sortOrder) {
      groupsBySlug.set(slug, group);
    }
  }

  for (const doc of docs) {
    const data = getCommitteePayload(doc);
    if (!isCommitteeYearData(data)) continue;

    const slug = committeeTitleToSlug(data.title);
    const committeeId = normalizeCommitteeId(data.committeeId);
    let group = null;

    if (committeeId && parentsById.has(committeeId)) {
      group = parentsById.get(committeeId);
    } else if (slug && groupsBySlug.has(slug)) {
      group = groupsBySlug.get(slug);
    } else if (slug) {
      group = {
        parentId: committeeId || String(doc._id),
        title: data.title?.trim() || '',
        slug,
        sortOrder: Number(data.sortOrder) || 0,
        yearDocIds: [],
        legacy: !committeeId,
      };
      groupsBySlug.set(slug, group);
    }

    if (group) {
      group.yearDocIds.push(String(doc._id));
      if (!group.title && data.title?.trim()) {
        group.title = data.title.trim();
      }
    }
  }

  return Array.from(groupsBySlug.values()).sort(
    (a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title)
  );
}

export function findCommitteeGroupBySlug(groups, slug) {
  const normalized = String(slug || '').toLowerCase();
  return groups.find((group) => group.slug === normalized) || null;
}