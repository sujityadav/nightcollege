import { NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/mongodb';
import Commities from '../../../../models/commities';
import { buildCommitteeGroups, findCommitteeGroupBySlug } from '../../../../lib/committeeGroups';
import {
  formatMasterYearLabel,
  getCommitteePayload,
  normalizeCommitteeId,
  normalizeMasterYearId,
} from '../../../../lib/committeeData';
import {
  filterYearDocsForGroup,
  resolveMasterYear,
} from '../../../../lib/committeeYearsServer';

export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const committeeId = searchParams.get('committeeId')?.trim() || '';
    const slug = searchParams.get('slug')?.trim().toLowerCase() || '';

    if (!committeeId && !slug) {
      return NextResponse.json({ success: false, message: 'committeeId is required' }, { status: 400 });
    }

    const docs = await Commities.find({}).lean();
    const groups = buildCommitteeGroups(docs);
    const group =
      (committeeId && groups.find((item) => item.parentId === committeeId)) ||
      (slug && findCommitteeGroupBySlug(groups, slug)) ||
      null;

    if (!group) {
      return NextResponse.json({ success: true, data: { committeeId, title: '', years: [] } });
    }

    const yearDocs = filterYearDocsForGroup(group, docs);
    const years = [];

    for (const doc of yearDocs) {
      const data = getCommitteePayload(doc);
      const yearDoc = await resolveMasterYear(data.masterYearId);
      years.push({
        id: String(doc._id),
        masterYearId: normalizeMasterYearId(data.masterYearId),
        yearLabel: formatMasterYearLabel(yearDoc),
        smallDescription: data.smallDescription?.trim() || '',
        committeeId: normalizeCommitteeId(data.committeeId) || group.parentId,
        createdAt: doc.createdAt,
      });
    }

    years.sort((a, b) => (b.yearLabel || '').localeCompare(a.yearLabel || ''));

    return NextResponse.json({
      success: true,
      data: {
        committeeId: group.parentId,
        title: group.title,
        slug: group.slug,
        years,
      },
    });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}