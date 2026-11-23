import { detectMediaType, isImageMediaType } from './mediaTypes';
import { getQuickLinkDocumentViewType } from '../utils/quickLinkDocument';

export function normalizeInfrastructureAttachments(attachments) {
  if (!Array.isArray(attachments)) return [];
  return attachments
    .map((entry) => {
      if (typeof entry === 'string') {
        const url = entry.trim();
        if (!url) return null;
        const mediaType = detectMediaType(url, { allowAllFiles: true });
        return { url, fileName: '', mediaType };
      }
      const url = entry?.url?.trim();
      if (!url) return null;
      const mediaType =
        entry?.mediaType || detectMediaType(url, { allowAllFiles: true });
      return {
        url,
        fileName: entry?.fileName?.trim() || '',
        mediaType,
      };
    })
    .filter(Boolean);
}

export function splitInfrastructurePhotosAndFiles(attachments) {
  const all = normalizeInfrastructureAttachments(attachments);
  const photos = all.filter((att) => isImageMediaType(att.mediaType, att.url));
  const files = all.filter((att) => !isImageMediaType(att.mediaType, att.url));
  return { photos, files };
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

export function getInfrastructureFileViewType(file) {
  const url = file?.url || '';
  const fileName = file?.fileName || '';
  const direct = getQuickLinkDocumentViewType(url, fileName);
  if (direct) return direct;
  if (url && !fileName) {
    return getQuickLinkDocumentViewType(url, fileDisplayName(file));
  }
  return null;
}

export function isInfrastructureFilePreviewable(file) {
  return Boolean(getInfrastructureFileViewType(file));
}

export function infrastructureFilePageUrl(facilityId, fileIndex) {
  return `/infrastructure/${facilityId}/file/${fileIndex}`;
}

export function infrastructureInlineFileUrl(facilityId, fileIndex) {
  return `/api/infrastructure-facilities/public/${facilityId}/file/${fileIndex}`;
}