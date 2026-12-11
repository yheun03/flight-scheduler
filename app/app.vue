<template>
    <NuxtLayout><NuxtPage /></NuxtLayout>
</template>
<script setup lang="ts">
import latinFont from '~/assets/fonts/PretendardLatin.woff2?url';
const base = useRuntimeConfig().app.baseURL;
useHead({
    link: [
        { rel: 'preload', as: 'font', type: 'font/woff2', href: latinFont, crossorigin: 'anonymous' },
        { rel: 'icon', sizes: '16x16 32x32 48x48', href: `${base}favicon.ico` },
        { rel: 'apple-touch-icon', sizes: '180x180', href: `${base}apple-touch-icon.png` },
        { rel: 'icon', type: 'image/svg+xml', href: `${base}favicon.svg` },
        { rel: 'sitemap', type: 'application/xml', href: `${base}sitemap.xml` },
    ],
    script: [{ type: 'application/ld+json', innerHTML: JSON.stringify({
        '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Flight Scheduler',
        url: 'https://yheun03.github.io/flight-scheduler/', inLanguage: 'ko', applicationCategory: 'GameApplication',
        operatingSystem: 'Web', isAccessibleForFree: true,
        description: '2026년 11월 시간표 스냅샷으로 기체 배정을 연습하는 퍼즐. 실제 운항 이력이나 실시간 정보는 제공하지 않습니다.',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' }, sameAs: 'https://github.com/yheun03/flight-scheduler',
    }) }],
});
</script>
