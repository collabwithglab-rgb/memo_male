'use client';

import React from 'react';
import { Globe } from 'lucide-react';
import { AUTHOR, REPO_URL } from '@/config/appConfig';

export interface AuthorSocialLinksProps {
  className?: string;
  tone?: 'default' | 'emerald';
}

interface SocialItem {
  id: string;
  href: string;
  label: string;
  tooltip: string;
  hoverClass: string;
  icon: React.ReactNode;
}

export function AuthorSocialLinks({
  className = '',
  tone = 'default',
}: AuthorSocialLinksProps) {
  const accentHover =
    tone === 'emerald'
      ? 'hover:text-emerald-600 dark:hover:text-emerald-400 hover:border-emerald-300 dark:hover:border-emerald-700/70'
      : 'hover:text-accent hover:border-accent/40';

  const items: SocialItem[] = [
    {
      id: 'portfolio',
      href: AUTHOR.website,
      label: `Portfolio di ${AUTHOR.name} (${AUTHOR.websiteLabel})`,
      tooltip: `Portfolio — ${AUTHOR.websiteLabel}`,
      hoverClass: accentHover,
      icon: <Globe className="w-[18px] h-[18px]" aria-hidden="true" />,
    },
    {
      id: 'github',
      href: REPO_URL,
      label: 'Repository GitHub di Memo Male',
      tooltip: 'GitHub',
      hoverClass:
        'hover:text-gray-950 dark:hover:text-white hover:border-gray-400 dark:hover:border-neutral-500',
      icon: (
        <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="currentColor" aria-hidden="true">
          <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a10.97 10.97 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.58.23 2.75.11 3.04.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.39-5.26 5.67.41.36.78 1.06.78 2.13 0 1.54-.01 2.78-.01 3.16 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
        </svg>
      ),
    },
    {
      id: 'x',
      href: AUTHOR.x,
      label: `Profilo X di ${AUTHOR.name}`,
      tooltip: 'X',
      hoverClass:
        'hover:text-gray-950 dark:hover:text-white hover:border-gray-400 dark:hover:border-neutral-500',
      icon: (
        <svg viewBox="0 0 24 24" className="w-[16px] h-[16px]" fill="currentColor" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
        </svg>
      ),
    },
    {
      id: 'youtube',
      href: AUTHOR.youtube,
      label: `Canale YouTube di ${AUTHOR.name}`,
      tooltip: 'YouTube',
      hoverClass:
        'hover:text-red-600 dark:hover:text-red-400 hover:border-red-300 dark:hover:border-red-800/70',
      icon: (
        <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="currentColor" aria-hidden="true">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814ZM9.545 15.568V8.432L15.818 12l-6.273 3.568Z" />
        </svg>
      ),
    },
    {
      id: 'instagram',
      href: AUTHOR.instagram,
      label: `Profilo Instagram di ${AUTHOR.name}`,
      tooltip: 'Instagram',
      hoverClass:
        'hover:text-pink-600 dark:hover:text-pink-400 hover:border-pink-300 dark:hover:border-pink-800/70',
      icon: (
        <svg
          viewBox="0 0 24 24"
          className="w-[18px] h-[18px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      ),
    },
  ];

  return (
    <div
      className={`flex flex-wrap items-center justify-center gap-2.5 ${className}`.trim()}
      aria-label="Link ufficiali dell'autore"
    >
      {items.map((item) => (
        <a
          key={item.id}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={item.label}
          title={item.tooltip}
          className={`relative group w-10 h-10 rounded-full inline-flex items-center justify-center bg-gray-100/80 dark:bg-neutral-800/80 border border-gray-200/80 dark:border-neutral-700/80 text-gray-600 dark:text-neutral-300 hover:-translate-y-0.5 hover:shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${item.hoverClass}`}
        >
          {item.icon}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 rounded-lg bg-gray-900/95 dark:bg-neutral-100 text-white dark:text-neutral-900 text-[11px] font-medium whitespace-nowrap shadow-md opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-150 z-30 hidden sm:block"
          >
            {item.tooltip}
            <span className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-gray-900/95 dark:border-t-neutral-100" />
          </span>
        </a>
      ))}
    </div>
  );
}
