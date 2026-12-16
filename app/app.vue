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
        featureList: ['주간 운항편 검색', '기체 배정', '페리 비행 연결', '운항 충돌 확인'],
        about: ['에어프레미아', '파라타항공'].map(name => ({ '@type': 'Airline', name })),
        operatingSystem: 'Web', isAccessibleForFree: true,
        description: '운항편에 기체를 배정하고 주간 운항 계획을 완성하는 퍼즐. 실제 운항 이력이나 실시간 정보는 제공하지 않습니다.',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' }, sameAs: 'https://github.com/yheun03/flight-scheduler',
    }) }],
});
</script>
