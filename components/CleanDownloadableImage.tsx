"use client";

import React from "react";

interface CleanDownloadableImageProps {
  src: string;
  alt: string;
  filename: string;
  className?: string;
  showDownloadButton?: boolean;
  loading?: "eager" | "lazy";
}

export function CleanDownloadableImage({
  src,
  alt,
  filename,
  className = "h-full w-full object-cover",
  showDownloadButton = true,
  loading,
}: CleanDownloadableImageProps) {
  const downloadHref = src.startsWith("http")
    ? `/api/download-image?url=${encodeURIComponent(src)}&filename=${encodeURIComponent(filename)}`
    : src;

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}>
      <img
        src={src}
        alt={alt}
        loading={loading}
        draggable={true}
        className={className}
        style={{ pointerEvents: "auto" }}
      />
      {showDownloadButton && (
        <a
          href={downloadHref}
          download={filename}
          style={{
            position: "absolute",
            bottom: 10,
            right: 10,
            zIndex: 20,
            background: "rgba(8, 17, 28, 0.84)",
            color: "#ffffff",
            border: "1px solid rgba(255, 255, 255, 0.28)",
            padding: "5px 10px",
            fontSize: 11,
            fontWeight: 700,
            textDecoration: "none",
            lineHeight: 1.2,
          }}
        >
          Download Photo
        </a>
      )}
    </div>
  );
}
