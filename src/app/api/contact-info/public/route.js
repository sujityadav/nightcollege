import { NextResponse } from 'next/server';
import { connectDB } from '../../../lib/mongodb';
import ContactInfo from '../../../models/contactInfo';
import {
  getPublicContactInfoPayload,
  normalizeGoogleMapsUrl,
  resolveGoogleMapsEmbedUrl,
} from '../../../lib/contactInfoPublic';

export async function GET() {
  try {
    await connectDB();
    const entry = await ContactInfo.findOne().sort({ updatedAt: -1 }).lean();

    if (!entry) {
      return NextResponse.json({
        success: true,
        data: {
          googleLocation: '',
          googleEmbedUrl: '',
          contactInfo: '',
        },
      });
    }

    const payload = getPublicContactInfoPayload(entry);
    let googleEmbedUrl = '';

    if (payload.hasGoogleLocation) {
      googleEmbedUrl = await resolveGoogleMapsEmbedUrl(payload.googleLocation);
    }

    return NextResponse.json({
      success: true,
      data: {
        contactInfo: payload.contactInfo,
        googleLocation: payload.hasGoogleLocation
          ? normalizeGoogleMapsUrl(payload.googleLocation)
          : '',
        googleEmbedUrl,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to fetch contact info' },
      { status: 500 }
    );
  }
}