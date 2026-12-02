'use client'

import posthog from 'posthog-js'
import { PostHogProvider as PHProvider } from 'posthog-js/react'
import { isPublicAnalyticsLocation } from '@/lib/analytics-tracking'

if (typeof window !== 'undefined' && process.env.NEXT_PUBLIC_POSTHOG_KEY) {
  posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY!, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
    person_profiles: 'identified_only',
    capture_pageview: false, // We capture pageviews manually
    capture_pageleave: true,
    before_send: (event) => {
      if (!event) return null;
      const location = event.properties?.$current_url;
      return isPublicAnalyticsLocation(typeof location === 'string' ? location : window.location.href) ? event : null;
    },
  })
}

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  return <PHProvider client={posthog}>{children}</PHProvider>
}

