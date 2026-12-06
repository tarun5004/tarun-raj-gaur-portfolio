'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';

type Props = {
  name: 'photo' | 'cover';
  label: string;
  currentSrc?: string;
};

function encode(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', quality));
}

async function compress(file: File, profile: boolean) {
  const source = URL.createObjectURL(file);
  const image = new Image();

  try {
    image.src = source;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight) throw new Error('Empty image');

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas unavailable');
    const budget = profile ? 450 * 1024 : 1200 * 1024;
    let longestEdge = profile ? 720 : 1800;

    for (let attempt = 0; attempt < 5; attempt++) {
      const scale = Math.min(1, longestEdge / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.imageSmoothingQuality = 'high';
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      for (const quality of [0.88, 0.73, 0.58]) {
        const blob = await encode(canvas, quality);
        if (!blob || blob.size > budget) continue;
        const extension = blob.type === 'image/png' ? 'png' : 'webp';
        return new File([blob], `community-photo.${extension}`, { type: blob.type });
      }

      longestEdge = Math.floor(longestEdge * 0.72);
    }

    throw new Error('Unable to fit image');
  } finally {
    URL.revokeObjectURL(source);
  }
}

function readableSize(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function PhotoPicker({ name, label, currentSrc }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const selection = useRef(0);
  const [preview, setPreview] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  useEffect(() => () => { selection.current++; }, []);

  async function change(event: ChangeEvent<HTMLInputElement>) {
    const picker = event.currentTarget;
    const file = picker.files?.[0];
    const request = ++selection.current;
    picker.setCustomValidity('');
    setPreview('');
    setStatus('');
    if (!file) return;

    picker.setCustomValidity('Please wait until the photo is ready.');
    setStatus('Preparing photo…');

    try {
      const compressed = await compress(file, name === 'photo');
      if (request !== selection.current) return;

      const transfer = new DataTransfer();
      transfer.items.add(compressed);
      picker.files = transfer.files;
      picker.setCustomValidity('');
      setPreview(URL.createObjectURL(compressed));
      setStatus(compressed.size < file.size
        ? `${readableSize(file.size)} → ${readableSize(compressed.size)}. Ready to upload.`
        : `${readableSize(compressed.size)}. Ready to upload.`);
    } catch {
      if (request !== selection.current) return;
      picker.value = '';
      const message = 'This photo could not be prepared. Try a JPEG, PNG, or WebP image.';
      picker.setCustomValidity(message);
      setStatus(message);
    }
  }

  function clear() {
    selection.current++;
    if (input.current) {
      input.current.value = '';
      input.current.setCustomValidity('');
      input.current.focus();
    }
    setPreview('');
    setStatus('');
  }

  const source = preview || currentSrc;
  return (
    <div className={`studio-photo studio-photo-${name}`}>
      <div className="studio-photo-frame" aria-hidden="true">
        {source ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={source} alt="" />
        ) : <span className="studio-photo-plus">+</span>}
      </div>
      <div className="studio-photo-controls">
        <label htmlFor={id}>{label} <small>Optional</small></label>
        <input ref={input} id={id} name={name} type="file" accept="image/*" onChange={change} aria-describedby={`${id}-hint ${id}-status`} />
        <small id={`${id}-hint`}>Photos are resized and compressed before uploading.</small>
        {status ? <button className="studio-clear-photo" type="button" onClick={clear}>Clear selection</button> : null}
        <p id={`${id}-status`} className="studio-photo-status" role="status">{status}</p>
      </div>
    </div>
  );
}
