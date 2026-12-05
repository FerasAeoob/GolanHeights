'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { canGoBackToExplore } from './ExploreHistory';

interface BackToExploreProps {
    label: string;
    lang: 'en' | 'ar' | 'he';
    href: string;
}

export default function BackToExplore({
    label,
    lang,
    href,
}: BackToExploreProps) {
    const router = useRouter();
    const isRtl = lang === 'ar' || lang === 'he';

    return (
        <Link
            href={href}
            onNavigate={(event) => {
                if (canGoBackToExplore(href)) {
                    event.preventDefault();
                    router.back();
                }
            }}
            className="flex cursor-pointer items-center gap-3 text-lg font-bold transition-colors duration-300 hover:text-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow focus-visible:ring-offset-2"
        >
            <ArrowLeft
                aria-hidden="true"
                className={`mt-1 ${isRtl ? 'rotate-180' : ''}`}
            />
            {label}
        </Link>
    );
}
