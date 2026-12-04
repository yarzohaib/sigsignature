"use client";

import { useRef, useState } from "react";
import { errorMessage, uploadAdminImage } from "@/lib/admin/api";
import { IconImage, IconTrash } from "./icons";
import { Button, cx, Spinner, TextInput } from "./ui";

/**
 * Image field: upload to S3 via a presigned URL, or paste an https:// URL / site path.
 */
export default function ImageUpload({
  value,
  onChange,
  kind,
  label,
  aspect = "aspect-[16/9]",
  id,
}: {
  value: string;
  onChange: (url: string) => void;
  kind: "blog" | "template" | "page";
  label: string;
  aspect?: string;
  id?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [broken, setBroken] = useState(false);

  async function handleFile(file?: File | null) {
    if (!file) return;
    setUploading(true);
    setErr(null);
    try {
      const url = await uploadAdminImage(file, kind);
      setBroken(false);
      onChange(url);
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const urlInvalid = Boolean(value) && !(value.startsWith("/") || /^https:\/\/\S+$/i.test(value));

  return (
    <div className="flex flex-col gap-2">
      <div
        className={cx(
          "relative flex w-full items-center justify-center overflow-hidden rounded-xl border border-dashed bg-[#F8FAFD]",
          aspect,
          value && !broken ? "border-[#E4E9F2]" : "border-[#C1C1C1]"
        )}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFile(e.dataTransfer.files?.[0]);
        }}
      >
        {value && !urlInvalid && !broken ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt={label} className="h-full w-full object-cover" onError={() => setBroken(true)} />
        ) : (
          <div className="flex flex-col items-center gap-1 px-4 text-center">
            <IconImage size={22} className="text-[#94A3B8]" />
            <p className="font-body text-xs text-[#64748B]">{broken ? "This image couldn't be loaded" : "Drop an image here or upload one"}</p>
            <p className="font-body text-[11px] text-[#94A3B8]">JPEG, PNG or WebP up to 5MB</p>
          </div>
        )}
        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70">
            <Spinner size={22} />
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
        <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()} disabled={uploading}>
          {value ? "Replace image" : "Upload image"}
        </Button>
        {value && (
          <Button variant="ghost" size="sm" icon={<IconTrash size={14} />} onClick={() => onChange("")} disabled={uploading}>
            Remove
          </Button>
        )}
      </div>
      <TextInput
        id={id}
        aria-label={`${label} URL`}
        value={value}
        onChange={(e) => {
          setBroken(false);
          onChange(e.target.value.trim());
        }}
        placeholder="…or paste an https:// image URL"
        invalid={urlInvalid}
      />
      {urlInvalid && <p className="font-body text-xs text-[#DC2626]">Use an https:// URL or a site path starting with /</p>}
      {err && (
        <p className="font-body text-xs text-[#DC2626]" role="alert">
          {err}
        </p>
      )}
    </div>
  );
}
