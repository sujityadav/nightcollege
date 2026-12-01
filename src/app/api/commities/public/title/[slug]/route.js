import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/mongodb';
import Commities from '../../../../../models/commities';
import { buildCommitteeGroups, findCommitteeGroupBySlug } from '../../../../../lib/committeeGroups';
import { listPublicYearEntriesForGroup } from '../../../../../lib/committeeYearsServer';

export async function GET(_req, { params }) {
  try {
    const { slug } = await params;
    const normalizedSlug = String(slug || '').toLowerCase();
    if (!normalizedSlug) {
      return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 });
    }

    await connectDB();
    const docs = await Commities.find({}).lean();
    const groups = buildCommitteeGroups(docs);
    const group = findCommitteeGroupBySlug(groups, normalizedSlug);

    if (!group) {
      return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 });
    }

    const years = await listPublicYearEntriesForGroup(group, docs);

    if (!years.length) {
      return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: {
        title: group.title,
        slug: normalizedSlug,
        parentId: group.parentId,
        years,
      },
    });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}