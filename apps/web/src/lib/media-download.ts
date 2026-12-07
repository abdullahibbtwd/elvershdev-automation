import { api } from '@/lib/api';

export async function fetchMediaDownloadUrl(id: string): Promise<string> {
  const res = await api.get(`/media/${id}/download-url`);
  const url = res.data?.data?.url as string | undefined;
  if (!url) {
    throw new Error('Download URL missing');
  }
  return url;
}

/** Force a file save when possible; fall back to opening the signed URL. */
export async function downloadMediaAsset(id: string, filename?: string): Promise<void> {
  const url = await fetchMediaDownloadUrl(id);
  const safeName = (filename || 'media').replace(/[^\w.\-()+ ]+/g, '_');

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Download failed (${response.status})`);
    }
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = safeName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(objectUrl);
    return;
  } catch {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}
