import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/mongodb';
import Commities from '../../../../../models/commities';
import {
  committeeTitleToSlug,
  formatMasterYearLabel,
  getCommitteeFile,
  getCommitteePayload,
  normalizeMasterYearId,
} from '../../../../../lib/committeeData';
import { resolveCommitteeTitle, resolveMasterYear } from '../../../../../lib/committeeYearsServer';

export async function GET(_req, { params }) {
  try {
    const { id } = await params;
    await connectDB();

    const docs = await Commities.find({}).lean();
    const doc = docs.find((entry) => String(entry._id) === String(id));
    if (!doc) {
      return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 });
    }

    const data = getCommitteePayload(doc);
    const masterYearId = normalizeMasterYearId(data.masterYearId);
    const yearDoc = masterYearId ? await resolveMasterYear(masterYearId) : null;
    const file = getCommitteeFile(data);
    const title = await resolveCommitteeTitle(doc, docs);

    return NextResponse.json({
      success: true,
      data: {
        id: String(doc._id),
        committeeId: data.committeeId ? String(data.committeeId) : '',
        slug: committeeTitleToSlug(title),
        title,
        smallDescription: data.smallDescription?.trim() || '',
        largeDescription: data.largeDescription || '',
        yearLabel: formatMasterYearLabel(yearDoc),
        masterYearId,
        sortOrder: Number(data.sortOrder) || 0,
        file,
      },
    });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}