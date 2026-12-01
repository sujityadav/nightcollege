import { NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/mongodb';
import Commities from '../../../../models/commities';
import { buildCommitteeGroups, findCommitteeGroupBySlug } from '../../../../lib/committeeGroups';
import { listPublicYearEntriesForGroup } from '../../../../lib/committeeYearsServer';

export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get('slug')?.trim().toLowerCase() || '';
    const committeeId = searchParams.get('committeeId')?.trim() || '';

    if (!slug && !committeeId) {
      return NextResponse.json(
        { success: false, message: 'slug or committeeId is required' },
        { status: 400 }
      );
    }

    const docs = await Commities.find({}).lean();
    const groups = buildCommitteeGroups(docs);
    const group =
      (committeeId && groups.find((item) => item.parentId === committeeId)) ||
      (slug && findCommitteeGroupBySlug(groups, slug)) ||
      null;

    if (!group) {
      return NextResponse.json({ success: true, data: [] });
    }

    const years = await listPublicYearEntriesForGroup(group, docs);
    return NextResponse.json({ success: true, data: years });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}