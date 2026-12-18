'use client';

import { useRef, useState } from 'react';
import { Upload, Loader2, Image as ImageIcon } from 'lucide-react';

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
}

const PRESET_IMAGES = [
  { label: 'أيقونة التطبيق الذهبية', url: '/images/app-icon.jpg' },
  { label: 'الشعار الملكي', url: '/images/royal-crest.jpg' },
  { label: 'الأبيض والعود', url: '/images/hero-noir.jpg' },
  { label: 'البوكس المخملي', url: '/images/velvet-edition.jpg' },
  { label: 'روز مخملي', url: '/images/perfume-velvet.jpg' },
  { label: 'عنبر ذهبي', url: '/images/perfume-gold.jpg' },
  { label: 'سيج منعش', url: '/images/perfume-sage.jpg' },
];

async function compressImageIfNeeded(file: File): Promise<File> {
  if (file.size <= 700 * 1024) return file;
  return new Promise((resolve) => {
    const img = new window.Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1200;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(file);
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) return resolve(file);
          resolve(new File([blob], file.name.replace(/\.[^.]+$/, '.webp'), { type: 'image/webp' }));
        },
        'image/webp',
        0.86
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

export function ImageUploadField({ label, value, onChange }: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  async function handleFileSelect(file: File | undefined) {
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const processed = await compressImageIfNeeded(file);
      const formData = new FormData();
      formData.append('file', processed);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error || 'فشل رفع الصورة');
      } else {
        onChange(data.url);
      }
    } catch {
      setError('حدث خطأ أثناء رفع الصورة');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2.5">
      <label className="block text-xs font-bold text-espresso">{label}</label>
      <div className="flex flex-col sm:flex-row gap-3 items-start">
        <div className="w-24 h-24 rounded-2xl border border-sand bg-cream overflow-hidden flex items-center justify-center shrink-0">
          {value ? (
            <img src={value} alt={label} className="w-full h-full object-cover" />
          ) : (
            <ImageIcon className="w-7 h-7 text-muted" />
          )}
        </div>

        <div className="flex-1 w-full space-y-2">
          <div className="flex flex-wrap gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                handleFileSelect(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-espresso text-ivory text-xs font-bold hover:bg-charcoal transition cursor-pointer disabled:opacity-60"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>جاري الرفع...</span>
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5 text-goldLight" />
                  <span>رفع صورة من الجهاز</span>
                </>
              )}
            </button>

            <input
              type="text"
              dir="ltr"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="/images/hero-noir.jpg أو رابط خارجي"
              className="flex-1 min-w-[180px] rounded-xl border border-sand bg-cream/60 px-3 py-2 text-xs text-right focus:outline-none focus:border-gold"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-muted">صور جاهزة:</span>
            {PRESET_IMAGES.map((preset) => (
              <button
                key={preset.url}
                type="button"
                onClick={() => onChange(preset.url)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                  value === preset.url
                    ? 'bg-gold text-espresso border-gold'
                    : 'bg-ivory text-muted border-sand hover:border-gold'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {error && <p className="text-xs text-red-700 font-semibold">{error}</p>}
        </div>
      </div>
    </div>
  );
}
