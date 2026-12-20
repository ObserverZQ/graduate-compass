'use client';

import { useState } from 'react';
import { uploadResume, ApiError } from '@/lib/api';
import type { ExtractedProfile } from '@/lib/types';

interface FileUploadProps {
  onSuccess: (sessionId: string, profile: ExtractedProfile) => void;
}

export default function FileUpload({ onSuccess }: FileUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string>();
  const [dragOver, setDragOver] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file || uploading) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('That file is not a PDF. Export your résumé as a PDF and try again.');
      return;
    }
    setError(undefined);
    setUploading(true);
    try {
      // Reusing a stored session updates the same profile on re-upload.
      const result = await uploadResume(
        file,
        localStorage.getItem('gradcompass_session_id'),
      );
      onSuccess(result.session_id, result.extracted_profile);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? `Upload failed (${err.status}): ${err.message}`
          : 'The upload did not go through. Check your connection and try again.',
      );
      setUploading(false);
    }
  }

  return (
    <div>
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          void handleFile(e.dataTransfer.files[0]);
        }}
        className={`block rounded-sm border border-dashed px-6 py-16 text-center transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent ${
          uploading
            ? 'border-rule'
            : `cursor-pointer hover:border-accent ${dragOver ? 'border-accent bg-surface' : 'border-field'}`
        }`}
      >
        <input
          type='file'
          accept='.pdf'
          disabled={uploading}
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            e.target.value = ''; // lets the same file be chosen again after an error
          }}
          className='sr-only'
        />
        <span className='block font-serif text-2xl' role='status'>
          {uploading ? 'Reading your résumé…' : 'Choose a PDF, or drop it here'}
        </span>
        <span className='mt-2 block text-sm text-muted'>
          {uploading ? 'This usually takes a few seconds.' : 'PDF only, with selectable text'}
        </span>
      </label>
      {error && (
        <p role='alert' className='mt-4 text-sm text-gap'>
          {error}
        </p>
      )}
      <p className='mt-4 text-sm leading-relaxed text-muted'>
        Your résumé is stored in our database and processed by DeepSeek and
        Alibaba Cloud, two outside AI services.
      </p>
    </div>
  );
}
