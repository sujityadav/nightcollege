import mongoose from 'mongoose';
import Commities from '../models/commities';
import {
  committeeTitleToSlug,
  getCommitteePayload,
  isCommitteeYearData,
  normalizeCommitteeId,
  normalizeMasterYearId,
} from './committeeData';

function yearIdsForQuery(masterYearId) {
  const yearId = normalizeMasterYearId(masterYearId);
  if (!yearId) return [];

  const values = [yearId];
  if (mongoose.Types.ObjectId.isValid(yearId)) {
    values.push(new mongoose.Types.ObjectId(yearId));
  }
  return values;
}

/** Same committee when committeeId matches, or legacy rows share the committee title slug. */
export function yearEntryBelongsToCommittee(data, { committeeId, parentTitle }) {
  if (!isCommitteeYearData(data)) return false;

  const targetCommitteeId = normalizeCommitteeId(committeeId);
  const docCommitteeId = normalizeCommitteeId(data.committeeId);

  if (targetCommitteeId && docCommitteeId && docCommitteeId === targetCommitteeId) {
    return true;
  }

  const parentSlug = committeeTitleToSlug(parentTitle || '');
  const docSlug = committeeTitleToSlug(data.title || '');

  if (parentSlug && docSlug && parentSlug === docSlug) {
    return true;
  }

  return false;
}

export async function findCommitteeDuplicateYear({
  committeeId,
  masterYearId,
  title,
  excludeId = null,
}) {
  const yearValues = yearIdsForQuery(masterYearId);
  if (!yearValues.length) return null;

  const filter = {
    'CommitiesData.data.masterYearId': { $in: yearValues },
  };

  if (excludeId) {
    filter._id = { $ne: excludeId };
  }

  const normalizedCommitteeId = normalizeCommitteeId(committeeId);
  let parentTitle = title?.trim() || '';

  if (normalizedCommitteeId) {
    const parent = await Commities.findById(normalizedCommitteeId).lean();
    const parentData = parent ? getCommitteePayload(parent) : null;
    if (parentData?.title?.trim()) {
      parentTitle = parentData.title.trim();
    }
  }

  const docs = await Commities.find(filter).lean();

  return (
    docs.find((doc) =>
      yearEntryBelongsToCommittee(getCommitteePayload(doc), {
        committeeId: normalizedCommitteeId,
        parentTitle,
      })
    ) || null
  );
}

/** @deprecated */
export async function findCommitteeDuplicateYearLegacy(masterYearId, excludeId = null) {
  return findCommitteeDuplicateYear({ masterYearId, excludeId });
}