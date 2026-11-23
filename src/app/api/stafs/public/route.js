import { NextResponse } from 'next/server';
import { connectDB } from '../../../lib/mongodb';
import Staff from '../../../models/stafs';

const ALLOWED_STAFF_TYPES = new Set(['Teaching', 'Non Teaching']);

function mapStaffRow(entry) {
  const data = entry?.StaffData?.data || {};
  const rawSort = data.sortNumber;
  let sortNumber;
  if (rawSort !== undefined && rawSort !== null && rawSort !== '') {
    const n = Number(rawSort);
    sortNumber = Number.isNaN(n) ? undefined : n;
  }

  return {
    id: String(entry._id),
    name: data.name?.trim() || '',
    designation: data.designation?.trim() || '',
    photo: data.photo?.trim() || '',
    bio: data.details?.trim() || '',
    resume: data.resume?.trim() || '',
    resumeFileName: data.resumeFileName?.trim() || 'Resume',
    staffType: data.staffType?.trim() || '',
    ...(sortNumber !== undefined ? { sortNumber } : {}),
  };
}

export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const staffType = searchParams.get('staffType')?.trim() || '';

    const filter = {};
    if (staffType) {
      if (!ALLOWED_STAFF_TYPES.has(staffType)) {
        return NextResponse.json(
          { success: false, message: 'Invalid staff type' },
          { status: 400 }
        );
      }
      filter['StaffData.data.staffType'] = staffType;
    }

    const entries = await Staff.find(filter).limit(500).lean();

    const mapped = entries.map(mapStaffRow).filter((item) => item.name || item.designation || item.bio || item.photo);

    const data = mapped.sort((a, b) => {
      const na = typeof a.sortNumber === 'number' && !Number.isNaN(a.sortNumber) ? a.sortNumber : Infinity;
      const nb = typeof b.sortNumber === 'number' && !Number.isNaN(b.sortNumber) ? b.sortNumber : Infinity;
      if (na !== nb) return na - nb;
      return 0;
    });

    return NextResponse.json({ success: true, data });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to fetch staff' },
      { status: 500 }
    );
  }
}
