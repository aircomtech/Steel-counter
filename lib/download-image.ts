export function buildDownloadFilename(
  label: string,
  sourceUrl: string,
  index = 1,
): string {
  const base = label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "contour-steel-project";
  const cleanUrl = sourceUrl.split("?")[0] || "";
  const extMatch = cleanUrl.match(/\.([a-zA-Z0-9]{2,5})$/);
  const ext = extMatch ? extMatch[1].toLowerCase() : "jpg";
  return `${base}-image-${String(index).padStart(2, "0")}.${ext}`;
}

export async function downloadAuthorizedImage(
  imageUrl: string,
  filename: string,
): Promise<void> {
  const endpoint = `/api/media/download?url=${encodeURIComponent(imageUrl)}&filename=${encodeURIComponent(filename)}`;
  const response = await fetch(endpoint, { method: "GET" });
  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody.error || "Unable to download image.");
  }

  const blob = await response.blob();
  if (!blob || blob.size === 0) {
    throw new Error("Downloaded image was empty.");
  }

  const objectUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
}
