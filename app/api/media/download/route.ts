import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const ALLOWED_REMOTE_HOSTS = new Set([
  "res.cloudinary.com",
  "bbygizpvpbwutlhppukj.supabase.co",
  "www.contoursteel.co.in",
]);

function sanitizeFilename(raw: string, fallbackExt = "jpg"): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!cleaned) return `contour-steel-image.${fallbackExt}`;
  return /\.[a-zA-Z0-9]{2,5}$/.test(cleaned)
    ? cleaned
    : `${cleaned}.${fallbackExt}`;
}

export async function GET(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const authUser = supabase ? (await supabase.auth.getUser()).data.user : null;
    if (!authUser) {
      return NextResponse.json(
        { error: "Unauthorized. Only signed-in administrators can download original media." },
        { status: 401 },
      );
    }

    const { searchParams } = new URL(request.url);
    const targetUrl = (searchParams.get("url") || "").trim();
    const requestedName = (searchParams.get("filename") || "").trim();

    if (!targetUrl) {
      return NextResponse.json(
        { error: "Image URL is required." },
        { status: 400 },
      );
    }

    // Case 1: Local public/ file path (e.g. /facilities.jpg)
    if (targetUrl.startsWith("/")) {
      const relativePath = targetUrl.replace(/^\/+/, "");
      const publicRoot = path.resolve(process.cwd(), "public");
      const resolved = path.resolve(publicRoot, relativePath);

      if (!resolved.startsWith(publicRoot + path.sep)) {
        return NextResponse.json({ error: "Invalid image path." }, { status: 400 });
      }

      const buffer = await readFile(resolved);
      const ext = path.extname(resolved).replace(".", "").toLowerCase() || "jpg";
      const contentType =
        ext === "png"
          ? "image/png"
          : ext === "webp"
            ? "image/webp"
            : ext === "avif"
              ? "image/avif"
              : ext === "svg"
                ? "image/svg+xml"
                : "image/jpeg";

      const filename = sanitizeFilename(
        requestedName || path.basename(resolved),
        ext,
      );

      return new NextResponse(buffer, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Cache-Control": "no-store",
        },
      });
    }

    // Case 2: Authorized remote HTTPS URL
    let parsed: URL;
    try {
      parsed = new URL(targetUrl);
    } catch {
      return NextResponse.json({ error: "Invalid image URL." }, { status: 400 });
    }

    if (
      parsed.protocol !== "https:" ||
      !ALLOWED_REMOTE_HOSTS.has(parsed.hostname)
    ) {
      return NextResponse.json(
        { error: "Image host is not authorized for download." },
        { status: 403 },
      );
    }

    const upstream = await fetch(parsed.toString(), { cache: "no-store" });
    if (!upstream.ok) {
      return NextResponse.json(
        { error: "Unable to fetch image from storage." },
        { status: 502 },
      );
    }

    const contentType =
      upstream.headers.get("content-type") || "application/octet-stream";
    const ext = contentType.includes("png")
      ? "png"
      : contentType.includes("webp")
        ? "webp"
        : contentType.includes("avif")
          ? "avif"
          : "jpg";

    const filename = sanitizeFilename(
      requestedName || path.basename(parsed.pathname) || "image",
      ext,
    );

    const arrayBuffer = await upstream.arrayBuffer();
    return new NextResponse(arrayBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to download image." },
      { status: 500 },
    );
  }
}
