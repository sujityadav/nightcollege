import { NextResponse } from 'next/server';
import { connectDB } from '../../../lib/mongodb';
import Commities from '../../../models/commities';
import { buildCommitteeGroups } from '../../../lib/committeeGroups';
import { listPublicYearEntriesForGroup } from '../../../lib/committeeYearsServer';
import { pickDefaultCommitteeYearRecordId } from '../../../lib/committeeData';

export async function GET() {
  try {
    await connectDB();
    const docs = await Commities.find({}).lean();
    const groups = buildCommitteeGroups(docs);

    const list = [];
    for (const group of groups) {
      const years = await listPublicYearEntriesForGroup(group, docs);
      if (!years.length) continue;

      list.push({
        id: pickDefaultCommitteeYearRecordId(years),
        parentId: group.parentId,
        title: group.title,
        slug: group.slug,
        sortOrder: group.sortOrder,
      });
    }

    list.sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));

    return NextResponse.json({ success: true, data: list });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}