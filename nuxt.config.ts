import process from 'node:process';

export default defineNuxtConfig({
    compatibilityDate: '2026-12-11',
    modules: ['@nuxt/eslint'],
    components: [{ path: '~/components', pathPrefix: false }],
    imports: { dirs: ['composables/feature'] },
    css: ['~/assets/styles/main.scss'],
    typescript: { strict: true },
    app: {
        head: {
            htmlAttrs: { lang: 'ko' },
            title: 'Flight Scheduler | 항공사 운항 배정 퍼즐',
            viewport: 'width=device-width, initial-scale=1.0, viewport-fit=cover',
            meta: [
                {
                    name: 'description',
                    content:
                        '에어프레미아와 파라타항공의 주간 운항표로 기체 배정과 페리 비행 연결을 연습하세요. 운항 충돌과 비용을 확인하는 무료 시뮬레이터입니다.',
                },
                { name: 'color-scheme', content: 'light dark' },
                { name: 'twitter:card', content: 'summary' },
                { property: 'og:type', content: 'website' },
                { property: 'og:locale', content: 'ko_KR' },
                { property: 'og:site_name', content: 'Flight Scheduler' },
                { property: 'og:title', content: 'Flight Scheduler | 항공사 운항 배정 퍼즐' },
                {
                    property: 'og:description',
                    content:
                        '운항편에 기체를 배정하고 운항 충돌, 준비 시간, 비용과 점수를 확인하는 브라우저 퍼즐입니다. 실제 운항 계획이나 여행 예약용 정보가 아닙니다.',
                },
                { property: 'og:url', content: 'https://yheun03.github.io/flight-scheduler/' },
            ],
            link: [
                { rel: 'canonical', href: 'https://yheun03.github.io/flight-scheduler/' },
                { rel: 'alternate', hreflang: 'ko', href: 'https://yheun03.github.io/flight-scheduler/' },
                { rel: 'alternate', hreflang: 'x-default', href: 'https://yheun03.github.io/flight-scheduler/' },
            ],
            script: [{ src: `${process.env.NUXT_APP_BASE_URL || '/'}theme.js` }],
        },
    },
});
