import { NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/mongodb';
import InfrastructureFacilities from '../../../../models/infrastructureFacilities';
import { splitInfrastructurePhotosAndFiles } from '@/app/lib/infrastructureFacilityData';

function isActiveStatus(status) {
  if (status === undefined || status === null || status === '') return true;
  return Number(status) === 1;
}

export async function GET(_req, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    const entry = await InfrastructureFacilities.findById(id).lean();

    if (!entry?.InfrastructureFacilitiesData?.data) {
      return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 });
    }

    const item = entry.InfrastructureFacilitiesData.data;
    if (!isActiveStatus(item.status)) {
      return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 });
    }

    const { photos, files } = splitInfrastructurePhotosAndFiles(item.attachments);

    return NextResponse.json({
      success: true,
      data: {
        id: String(entry._id),
        title: item.title?.trim() || '',
        smallDescription: item.smallDescription?.trim() || '',
        largeDescription: item.largeDescription?.trim() || '',
        fromDate: item.fromDate || null,
        toDate: item.toDate || null,
        photos,
        files,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to fetch facility' },
      { status: 500 }
    );
  }
}
