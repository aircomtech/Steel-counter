import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const ALLOWED_HOSTS = new Set([
  "res.cloudinary.com",
  "bbygizpvpbwutlhppukj.supabase.co",
  "www.contoursteel.co.in",
]);

export async function GET(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const imageUrl = req.nextUrl.searchParams.get("url");
  const filename =
    req.nextUrl.searchParams.get("filename") || "steel-facility.jpg";

  if (!imageUrl) {
    return NextResponse.json(
      { error: "Missing url parameter" },
      { status: 400 },
    );
  }

  const safeFilename = filename.replace(/[^a-zA-Z0-9._-]/g, "_");

  try {
    if (imageUrl.startsWith("/")) {
      const relative = imageUrl.replace(/^\/+/, "");
      const publicRoot = path.resolve(process.cwd(), "public");
      const resolved = path.resolve(publicRoot, relative);
      if (!resolved.startsWith(publicRoot + path.sep)) {
        return NextResponse.json({ error: "Invalid path" }, { status: 400 });
      }
      const buffer = await readFile(resolved);
      const ext = path.extname(resolved).replace(".", "").toLowerCase();
      const contentType =
        ext === "png"
          ? "image/png"
          : ext === "webp"
            ? "image/webp"
            : ext === "svg"
              ? "image/svg+xml"
              : "image/jpeg";

      return new NextResponse(buffer, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Content-Disposition": `attachment; filename="${safeFilename}"`,
          "Cache-Control": "public, max-age=3600",
        },
      });
    }

    const parsed = new URL(imageUrl);
    if (parsed.protocol !== "https:" || !ALLOWED_HOSTS.has(parsed.hostname)) {
      return NextResponse.json({ error: "Unauthorized host" }, { status: 403 });
    }

    const upstream = await fetch(parsed.toString());
    if (!upstream.ok) {
      return NextResponse.json(
        { error: "Failed to fetch image" },
        { status: 502 },
      );
    }

    const contentType = upstream.headers.get("content-type") || "image/jpeg";
    const buffer = await upstream.arrayBuffer();

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${safeFilename}"`,
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Download proxy error" },
      { status: 500 },
    );
  }
}
