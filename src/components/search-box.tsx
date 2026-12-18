'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';

export function SearchBox({ placeholder, basePath }: { placeholder: string; basePath: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const current = params.get('q') || '';

  function submit(value: string) {
    const term = value.trim();
    router.push(term ? `${basePath}?q=${encodeURIComponent(term)}` : basePath);
  }

  return (
    <form
      className="search"
      onSubmit={(event) => {
        event.preventDefault();
        submit(String(new FormData(event.currentTarget).get('q') || ''));
      }}
    >
      <Search size={16} />
      <input
        name="q"
        defaultValue={current}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(event) => {
          if (!event.target.value) submit('');
        }}
      />
    </form>
  );
}
