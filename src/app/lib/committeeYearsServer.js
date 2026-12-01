import mongoose from 'mongoose';
import MasterYear from '../models/masterYear';
import {
  committeeTitleToSlug,
  formatMasterYearLabel,
  getCommitteePayload,
  isCommitteeYearData,
  normalizeCommitteeId,
  normalizeMasterYearId,
} from './committeeData';

export async function resolveMasterYear(masterYearId) {
  const yearId = normalizeMasterYearId(masterYearId);
  if (!yearId) return null;

  let yearDoc = await MasterYear.findById(yearId).lean();
  if (!yearDoc && mongoose.Types.ObjectId.isValid(yearId)) {
    yearDoc = await MasterYear.findById(new mongoose.Types.ObjectId(yearId)).lean();
  }
  return yearDoc;
}

export async function mapYearDocToPublicEntry(doc, parentTitle = '') {
  const data = getCommitteePayload(doc);
  const yearDoc = await resolveMasterYear(data.masterYearId);
  if (!yearDoc) return null;

  const title = data.title?.trim() || parentTitle || '';

  return {
    id: String(doc._id),
    masterYearId: normalizeMasterYearId(data.masterYearId),
    yearLabel: formatMasterYearLabel(yearDoc),
    fromYear: yearDoc.fromYear ?? 0,
    toYear: yearDoc.toYear ?? 0,
    sortOrder: Number(data.sortOrder) || 0,
    title,
    slug: committeeTitleToSlug(title),
  };
}

export function filterYearDocsForGroup(group, docs) {
  const parentId = normalizeCommitteeId(group.parentId);
  const slug = group.slug;
  const yearIdSet = new Set(group.yearDocIds || []);

  return docs.filter((doc) => {
    const docId = String(doc._id);
    const data = getCommitteePayload(doc);
    if (!isCommitteeYearData(data)) return false;

    if (yearIdSet.has(docId)) return true;

    const committeeId = normalizeCommitteeId(data.committeeId);
    if (committeeId && committeeId === parentId) return true;

    return committeeTitleToSlug(data.title) === slug;
  });
}

export async function listPublicYearEntriesForGroup(group, docs) {
  const matched = filterYearDocsForGroup(group, docs);
  const entries = [];

  for (const doc of matched) {
    const entry = await mapYearDocToPublicEntry(doc, group.title);
    if (entry) entries.push(entry);
  }

  return entries.sort(
    (a, b) => b.fromYear - a.fromYear || a.sortOrder - b.sortOrder
  );
}

export async function resolveCommitteeTitle(doc, allDocs) {
  const data = getCommitteePayload(doc);
  if (data.title?.trim()) return data.title.trim();

  const committeeId = normalizeCommitteeId(data.committeeId);
  if (committeeId) {
    const parent = allDocs.find((entry) => String(entry._id) === committeeId);
    const parentData = parent ? getCommitteePayload(parent) : null;
    if (parentData?.title?.trim()) return parentData.title.trim();
  }
  return '';
}