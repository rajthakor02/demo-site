"use client";
import { useState } from "react";

export default function CatalogImage({ src, alt, className = "", loading = "lazy" }: { src: string; alt: string; className?: string; loading?: "eager" | "lazy" }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return <img className={className} src={src} alt={alt} loading={loading} onError={() => setFailed(true)} />;
}
