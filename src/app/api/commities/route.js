import { NextResponse } from "next/server";
import { connectDB } from "../../lib/mongodb";
import Commities from "../../models/commities";
import {
  RECORD_TYPE_COMMITTEE,
  RECORD_TYPE_YEAR,
  validateCommitteeParentData,
  validateCommitteeYearData,
} from "../../lib/committeeData";
import { buildCommitteeGroups } from "../../lib/committeeGroups";
import { findCommitteeDuplicateYear } from "../../lib/committeeYearDuplicate";

export async function POST(req) {
  try {
    await connectDB();

    const body = await req.json();

    if (!body?.data) {
      return NextResponse.json(
        { success: false, message: "Missing 'data' in body" },
        { status: 400 }
      );
    }

    const isYearEntry =
      body.data.recordType === RECORD_TYPE_YEAR || Boolean(body.data.committeeId);

    if (isYearEntry) {
      const validationError = validateCommitteeYearData(body.data);
      if (validationError) {
        return NextResponse.json({ success: false, message: validationError }, { status: 400 });
      }

      const duplicate = await findCommitteeDuplicateYear({
        committeeId: body.data.committeeId,
        masterYearId: body.data.masterYearId,
        title: body.data.title || '',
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

      const created = await Commities.create({
        CommitiesData: {
          data: {
            ...body.data,
            recordType: RECORD_TYPE_YEAR,
          },
        },
      });
      return NextResponse.json(
        { success: true, message: "Year data saved", entry: created },
        { status: 201 }
      );
    }

    const validationError = validateCommitteeParentData(body.data);
    if (validationError) {
      return NextResponse.json({ success: false, message: validationError }, { status: 400 });
    }

    const created = await Commities.create({
      CommitiesData: {
        data: {
          title: body.data.title.trim(),
          sortOrder: Number(body.data.sortOrder),
          recordType: RECORD_TYPE_COMMITTEE,
          hasActivities: true,
        },
      },
    });
    return NextResponse.json(
      { success: true, message: "Committee created", entry: created },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Error storing data", error: error.message },
      { status: 500 }
    );
  }
}

export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const grouped = searchParams.get("grouped") === "1";
    const search = searchParams.get("search") || "";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "10", 10);
    const sortField = searchParams.get("sortField") || "CommitiesData.data.sortOrder";
    const sortOrder = parseInt(searchParams.get("sortOrder") || "1", 10);

    if (grouped) {
      const docs = await Commities.find({}).lean();
      let groups = buildCommitteeGroups(docs);

      if (search.trim()) {
        const q = search.trim().toLowerCase();
        groups = groups.filter((group) => group.title.toLowerCase().includes(q));
      }

      groups.sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));

      const totalRecords = groups.length;
      const skip = (page - 1) * limit;
      const data = groups.slice(skip, skip + limit).map((group) => {
        const parentDoc = docs.find((doc) => String(doc._id) === group.parentId);
        return {
          _id: group.parentId,
          createdAt: parentDoc?.createdAt,
          CommitiesData: {
            data: {
              title: group.title,
              sortOrder: group.sortOrder,
              hasActivities: true,
              yearCount: group.yearDocIds.length,
              isVirtualParent: Boolean(group.legacy),
            },
          },
        };
      });

      return NextResponse.json({ success: true, data, totalRecords }, { status: 200 });
    }

    let query = {};
    if (search) {
      query = {
        $or: [
          { "CommitiesData.data.title": { $regex: search, $options: "i" } },
          { "CommitiesData.data.smallDescription": { $regex: search, $options: "i" } },
        ],
      };
    }

    const skip = (page - 1) * limit;
    const totalRecords = await Commities.countDocuments(query);
    const data = await Commities.find(query)
      .sort({ [sortField]: sortOrder })
      .skip(skip)
      .limit(limit);

    return NextResponse.json({ success: true, data, totalRecords }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch data", error: error.message },
      { status: 500 }
    );
  }
}