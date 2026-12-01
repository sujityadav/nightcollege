import { NextResponse } from "next/server";
import { connectDB } from "../../../lib/mongodb";
import Commities from "../../../models/commities";
import {
  RECORD_TYPE_YEAR,
  getCommitteePayload,
  isCommitteeParentData,
  isCommitteeYearData,
  validateCommitteeParentData,
  validateCommitteeYearData,
} from "../../../lib/committeeData";
import { findCommitteeDuplicateYear } from "../../../lib/committeeYearDuplicate";

export async function PUT(req, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    const body = await req.json();

    const existing = await Commities.findById(id).lean();
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 });
    }

    const existingData = getCommitteePayload(existing);
    const updatingYear =
      body.data?.recordType === RECORD_TYPE_YEAR ||
      isCommitteeYearData(body.data) ||
      isCommitteeYearData(existingData);

    if (updatingYear) {
      const validationError = validateCommitteeYearData(body.data);
      if (validationError) {
        return NextResponse.json({ success: false, message: validationError }, { status: 400 });
      }

      const duplicate = await findCommitteeDuplicateYear({
        committeeId: body.data.committeeId,
        masterYearId: body.data.masterYearId,
        title: body.data.title || '',
        excludeId: id,
      });
      if (duplicate) {
        return NextResponse.json(
          {
            success: false,
            message: 'This committee already has data for the selected year.',
          },
          { status: 409 }
        );
      }

      const updated = await Commities.findByIdAndUpdate(
        id,
        {
          'CommitiesData.data': {
            ...body.data,
            recordType: RECORD_TYPE_YEAR,
          },
        },
        { new: true, runValidators: true }
      );

      return NextResponse.json({ success: true, message: 'Year data updated', data: updated });
    }

    const validationError = validateCommitteeParentData(body.data);
    if (validationError) {
      return NextResponse.json({ success: false, message: validationError }, { status: 400 });
    }

    const updated = await Commities.findByIdAndUpdate(
      id,
      {
        'CommitiesData.data': {
          title: body.data.title.trim(),
          sortOrder: Number(body.data.sortOrder),
          recordType: 'committee',
          hasActivities: true,
        },
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Committee updated', data: updated });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Error updating', error: error.message }, { status: 500 });
  }
}

export async function DELETE(req, { params }) {
  try {
    await connectDB();
    const { id } = await params;

    const existing = await Commities.findById(id).lean();
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 });
    }

    const existingData = getCommitteePayload(existing);
    if (isCommitteeParentData(existingData)) {
      await Commities.deleteMany({ 'CommitiesData.data.committeeId': String(id) });
    }

    const deleted = await Commities.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Deleted', data: deleted });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Error deleting', error: error.message }, { status: 500 });
  }
}