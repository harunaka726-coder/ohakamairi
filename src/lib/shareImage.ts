export type ShareResult = "shared" | "saved" | "cancelled";

export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  a.click();
}

/** Share an image via the Web Share API, falling back to a download. */
export async function shareDataUrl(
  dataUrl: string,
  filename: string,
  title: string,
  text: string
): Promise<ShareResult> {
  try {
    const blob = await (await fetch(dataUrl)).blob();
    const file = new File([blob], filename, { type: blob.type || "image/png" });
    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title, text });
      return "shared";
    }
  } catch (e) {
    if (e instanceof Error && e.name === "AbortError") return "cancelled";
    throw e;
  }
  downloadDataUrl(dataUrl, filename);
  return "saved";
}
