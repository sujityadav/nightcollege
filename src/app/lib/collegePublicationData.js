import { detectMediaType, isImageMediaType } from './mediaTypes';
import { getQuickLinkDocumentViewType } from '../utils/quickLinkDocument';

export function normalizePublicationAttachments(data) {
  if (!data) return [];
  if (Array.isArray(data.attachments) && data.attachments.length) {
    return data.attachments
      .map((entry) => {
        if (typeof entry === 'string') {
          const url = entry.trim();
          if (!url) return null;
          const mediaType = detectMediaType(url, { allowAllFiles: true });
          return { url, fileName: '', mediaType };
        }
        const url = entry?.url?.trim();
        if (!url) return null;
        return {
          url,
          fileName: entry?.fileName?.trim() || '',
          mediaType: entry?.mediaType || detectMediaType(url, { allowAllFiles: true }),
        };
      })
      .filter(Boolean);
  }
  if (data.photo?.trim()) {
    const url = data.photo.trim();
    return [
      {
        url,
        fileName: '',
        mediaType: detectMediaType(url, { allowAllFiles: true }),
      },
    ];
  }
  return [];
}

export function splitPublicationPhotosAndFiles(data) {
  const all = normalizePublicationAttachments(data);
  const photos = all.filter((att) => isImageMediaType(att.mediaType, att.url));
  const files = all.filter((att) => !isImageMediaType(att.mediaType, att.url));
  return { photos, files };
}

export function validatePublicationData(data) {
  if (!data?.title?.trim() || !data?.description?.trim()) {
    return 'Title and description are required';
  }
  if (!data?.masterYearId) {
    return 'Year is required';
  }
  const sortOrder = Number(data.sortOrder);
  if (!Number.isFinite(sortOrder) || sortOrder < 0) {
    return 'A valid sort order is required';
  }
  if (!normalizePublicationAttachments(data).length) {
    return 'At least one file is required';
  }
  return null;
}

export function fileDisplayName(file) {
  if (file?.fileName) return file.fileName;
  try {
    const parts = file.url.split('/');
    return decodeURIComponent(parts[parts.length - 1] || 'Download file');
  } catch {
    return 'Download file';
  }
}

export function getPublicationFileViewType(file) {
  const url = file?.url || '';
  const fileName = file?.fileName || '';
  const direct = getQuickLinkDocumentViewType(url, fileName);
  if (direct) return direct;
  if (url && !fileName) {
    return getQuickLinkDocumentViewType(url, fileDisplayName(file));
  }
  return null;
}

export function isPublicationFilePreviewable(file) {
  return Boolean(getPublicationFileViewType(file));
}

export function publicationFilePageUrl(publicationId, fileIndex) {
  return `/college-publication/${publicationId}/file/${fileIndex}`;
}

export function publicationInlineFileUrl(publicationId, fileIndex) {
  return `/api/college-publication/public/${publicationId}/file/${fileIndex}`;
}