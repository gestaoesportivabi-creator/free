import React, { useState } from 'react';

interface FilePickFieldProps {
  accept: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  id?: string;
}

export const FilePickField: React.FC<FilePickFieldProps> = ({ accept, onChange, id }) => {
  const [fileName, setFileName] = useState('');

  return (
    <label className="flex min-h-[44px] w-full min-w-0 cursor-pointer flex-wrap items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 focus-within:border-[#00f0ff]">
      <span className="shrink-0 rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-bold text-white">
        Escolher arquivo
      </span>
      <span className="min-w-0 flex-1 break-all text-xs leading-snug text-zinc-400">
        {fileName || 'Nenhum arquivo escolhido'}
      </span>
      <input
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(event) => {
          setFileName(event.target.files?.[0]?.name || '');
          onChange(event);
        }}
      />
    </label>
  );
};
