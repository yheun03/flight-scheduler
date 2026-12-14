# Nuxt 4 개인 프로젝트 생성 및 개발 지침

이 문서 하나를 새 프로젝트의 `CLAUDE.md` 또는 `AGENTS.md`로 복사하고, 개발 도구에 이 문서를 읽어 프로젝트를 생성하거나 작업하도록 요청합니다. 다른 문서 없이 구조, 데이터 흐름, 공통 디자인과 빨간 점 로고 콘셉트를 적용합니다. 파일 배치만으로 프로젝트가 실행되거나 자동 생성되지는 않습니다.

## 1. 기술과 적용 범위

- 모든 신규 개인 프로젝트는 **Nuxt 4, Vue 3, TypeScript, Node.js 26 이상, SCSS**를 기준으로 만듭니다. Nuxt 4의 호환되는 4.x 버전을 사용하고 별도 요청 없이 메이저 버전을 바꾸지 않습니다. Vite는 Nuxt 내부 빌더로 사용합니다.
- `.nvmrc`와 개발 환경, CI 및 Node 런타임 컨테이너의 Node 버전을 맞춥니다. `package.json`의 `engines.node`는 `>=26.0.0`, `.npmrc`는 `engine-strict=true`로 설정하고 실제 검증한 26 이상 패치 버전을 `.nvmrc`에 고정합니다. 버전값은 설치 시 확인하고 기존 문서의 예시 버전을 추측해 사용하지 않습니다.
- Vue 파일은 `<script setup lang="ts">`, 앱 로직과 설정, 서버 코드는 `.ts`를 사용합니다. 신규 앱의 TypeScript strict 검사를 유지하고 근거 없는 `any`, `@ts-ignore`나 타입 검사 생략으로 오류를 숨기지 않습니다.
- 아래 `client/`를 Nuxt 앱 루트로 사용합니다. 이미 앱 루트에서 작업 중이면 `client/client/`를 중복 생성하지 않습니다. 기존 프로젝트의 구조 전환은 요청된 범위에서만 수행합니다. 현재 포트폴리오처럼 Nuxt 소스 위치를 따로 설정한 앱은 확인 없이 옮기지 않습니다.
- 여러 화면의 공유 상태는 Pinia와 `@pinia/nuxt`, 외부 서버 통신은 아래 API 계층과 Axios를 사용합니다. 화면 전용 상태까지 store로 옮기지 않습니다. 라우팅과 앱 시작은 Nuxt에 맡깁니다.
- 회사 전용 이름, API 주소와 인증값은 가져오지 않습니다. 각 서비스의 이름과 콘텐츠를 사용하되 공통 디자인 시스템과 워드마크 끝의 빨간 점은 모든 개인 프로젝트에서 유지합니다.

## 2. Nuxt 4 기준 폴더 구조

Nuxt 4 기본 `app/` 구조에 기존 계층의 역할을 배치합니다. `{영역}`, `{업무}`는 역할 설명이므로 중괄호 이름과 나열된 모든 업무 파일을 그대로 만들지 않습니다.

```text
client/
├─ CLAUDE.md                         단일 생성 및 개발 지침
├─ .nvmrc                            검증한 Node.js 26 이상 패치 버전
├─ .npmrc                            Node 엔진 검사
├─ nuxt.config.ts                    모듈, 빌드, 경로와 runtimeConfig
├─ tsconfig.json                     Nuxt 생성 타입 설정의 프로젝트 참조
├─ eslint.config.mjs                 Nuxt ESLint 설정, 도구 요구 시에만 mjs
├─ playwright.config.ts              브라우저 테스트 설정
├─ package.json                      Nuxt 실행, 검사와 테스트 명령
├─ Dockerfile                        Nuxt 서버 또는 정적 배포 빌드
├─ nginx.conf                        필요한 경우의 정적 제공 또는 프록시
├─ docker-compose-*.yml              필요한 환경의 실행 설정
├─ public/                           파비콘과 가공 없이 제공하는 정적 파일
├─ server/                           필요한 경우에만 Nitro API와 서버 처리
├─ shared/                           필요한 경우 앱과 서버가 공유하는 타입
├─ deploy/                           배포 스크립트와 환경별 설정
├─ docs/                             필요한 설계와 결정 기록
├─ scripts/                          반복 작업용 개발 도구
├─ tests/
│  ├─ unit/                          실제 데이터 처리와 공통 기능 검사
│  └─ e2e/                           브라우저의 주요 화면 흐름 검사
└─ app/
   ├─ app.vue                        NuxtLayout과 NuxtPage, 전역 UI 배치
   ├─ pages/                         파일 기반 URL과 화면
   ├─ layouts/                       default.vue 등 화면을 감싸는 틀
   ├─ middleware/                    필요한 라우트 이동 검사
   ├─ plugins/                       앱 단위 플러그인과 HTTP client 초기화
   ├─ api/
   │  ├─ client/
   │  │  ├─ http.ts                   외부 API용 Axios client 생성과 공통 처리
   │  │  └─ sse.ts                    기능이 있을 때만 연결과 해제 구현
   │  ├─ {영역}.ts                   해당 영역의 외부 서버 API
   │  ├─ {영역}/{하위}.ts             영역이 커질 때만 분리
   │  └─ types/                      API 요청과 응답 타입
   ├─ store/
   │  ├─ {업무}.ts                   여러 화면이 공유하는 Pinia 상태
   │  └─ ui/                         테마, 알림과 모달의 공유 상태
   ├─ composables/
   │  ├─ core/                       공통 기능
   │  ├─ list/                       목록 조회와 편집 기능
   │  └─ feature/                    화면의 업무 조회와 저장 흐름
   ├─ components/
   │  ├─ common/                     AppLogo, AppButton 등 공통 UI
   │  ├─ layout/                     헤더, 내비게이션, 탭과 하단 영역
   │  ├─ modal/                      재사용하는 모달 틀
   │  ├─ project/                    현재 프로젝트 여러 화면의 공통 UI
   │  └─ pages/                      app/pages와 같은 경로의 화면 조각
   ├─ i18n/                          지원하는 언어의 문구와 처리
   ├─ constants/                     고정 코드와 선택 목록
   ├─ utils/                         화면 상태에 의존하지 않는 순수 함수
   ├─ types/                         앱의 공통 타입
   ├─ assets/                        SCSS, 로고와 이미지 및 글꼴 원본
   └─ data/
      └─ temp/                       API 미연동 기능별 예제 JSON
```

필요한 코드는 위 위치에 만들고 사용하지 않는 업무 파일과 빈 기능은 만들지 않습니다. 빈 폴더 보존이 필요할 때만 `.gitkeep`을 사용합니다. 폴더마다 README를 추가하지 않습니다. 독립 Vite 앱의 `index.html`, `main.ts`, `vite.config.ts`, `views/`와 수동 `router/`를 함께 생성하지 않습니다.

## 3. Nuxt 초기 설정과 완료 조건

- 신규 실행 명령은 `dev: nuxt dev`, `build: nuxt build`, `generate: nuxt generate`, `preview: nuxt preview`, `typecheck: nuxt typecheck`, `postinstall: nuxt prepare`를 기본으로 합니다. lint와 unit, e2e는 실제 도구에 연결하고 `check`는 타입 검사, lint와 빌드를 실행합니다. 필요한 `typescript`와 `vue-tsc`를 개발 의존성으로 설치합니다.
- `tsconfig.json`은 Nuxt 4가 생성하는 `.nuxt/tsconfig.app.json`, `tsconfig.server.json`, `tsconfig.shared.json`, `tsconfig.node.json`을 프로젝트 참조로 사용합니다. 생성된 `.nuxt/` 파일을 직접 수정하거나 커밋하지 않습니다. 경로와 타입 설정은 `nuxt.config.ts`를 통해 확장합니다.
- `@`와 `~`는 앱 소스 `app/`를 가리키는 Nuxt 기본 별칭을 사용합니다. 컴포넌트 검색은 `components: [{ path: '~/components', pathPrefix: false }]`로 설정해 하위 폴더에 있어도 `AppButton`처럼 파일 이름으로 사용합니다. 이름 충돌은 역할이 드러나는 App 이름으로 해결합니다.
- Vue와 Nuxt 기본 API는 공식 자동 import를 사용합니다. 중첩 composable은 `imports.dirs`에 `~/composables/core`, `~/composables/list`, `~/composables/feature`를 등록하거나 명시적으로 import합니다. `app/store/`는 명시적으로 import하고 기본 `stores/` 폴더를 중복 생성하지 않습니다.
- 전역 SCSS는 `nuxt.config.ts`의 `css`에서 한 번 등록합니다. 플러그인은 `app/plugins/`에서 초기화하며 직접 `createApp()`이나 `app.mount()`를 호출하지 않습니다. 페이지는 `app/pages/`, 이동 검사는 `app/middleware/`, 공유 메타는 Nuxt의 head와 SEO API를 사용합니다.
- 기본 렌더링은 SSR입니다. GitHub Pages처럼 정적 호스팅을 요청받으면 `nuxt generate`와 `.output/public/`을 사용하고 필요한 상세 경로를 prerender합니다. Node 서버 배포는 `nuxt build`와 `node .output/server/index.mjs`를 사용합니다. nginx 정적 제공과 Nuxt 서버 실행을 혼동하지 않습니다.
- 기본 주소와 공개 설정은 `runtimeConfig.public`, 비밀값은 서버 전용 runtimeConfig에 둡니다. 비밀값을 public이나 앱 번들에 넣지 않습니다. 브라우저의 저장소와 window, document는 서버에서 직접 접근하지 않도록 client 시점과 SSR 경계를 구분합니다.
- 의존성 설치, 개발 서버의 초기 화면과 라우트 진입, 타입 검사와 운영 빌드가 실제로 가능해야 합니다. unit은 실제 데이터 처리 대상에, e2e는 초기 화면과 주요 탐색에 작성합니다. 빈 파일이나 항상 성공하는 검사 스크립트로 완료 처리하지 않습니다.
- 신규 생성은 npm을 기본으로 하고 기존 앱은 현재 잠금 파일과 패키지 매니저를 유지합니다. Nuxt 4와 Node 26 이상에서 호환되는 버전으로 설치하고 잠금 파일을 포함합니다. Compose는 필요한 환경 하나부터 구성하고 서버 주소나 프록시 대상을 추측하지 않습니다.
- 서버 API, 로그인과 권한, SSE는 기능 요구가 있을 때만 구현합니다. 단지 폴더가 있다는 이유로 가짜 기능이나 여러 언어를 추가하지 않습니다. Nuxt의 `server/api/`는 실제 Nitro 서버 처리이며 `app/api/`의 외부 API 모듈과 다른 역할입니다.


## 4. 데이터 흐름과 계층의 역할

기본 흐름은 `화면 → 기능 composable 또는 store action → API 모듈 → HTTP client → 서버`입니다. 아래 계층이 화면을 import하거나 UI 동작을 직접 실행하지 않도록 합니다.

- `app/pages/`와 화면 조각: 마크업, 화면 전용 상태와 사용자 동작, 권한에 따른 표시, 확인창과 오류 안내를 담당합니다. API나 임시 데이터를 직접 읽지 않습니다. 공통 UI는 props와 emit을 기본으로 합니다.
- `composables/feature/`: 요청 조건, 조회 결과와 로딩, 편집과 저장 흐름을 담당합니다. 기능 단위로 구성하고 토스트, 모달, 라우터와 표시 문구를 넣지 않습니다.
- `store/`: 여러 화면이 같은 상태를 공유해야 할 때만 사용합니다. 상태 변경은 action으로 모으고, 반응형 상태는 `storeToRefs`, action은 store에서 사용합니다. 화면 전용 열림 상태나 선택값까지 모두 전역으로 옮기지 않습니다.
- `api/`: 명세의 경로와 메서드, 요청과 응답 전달만 담당합니다. 응답 필드를 임의로 바꾸거나 상태, 표시용 가공, 토스트와 라우터를 넣지 않습니다. 타입은 `api/types/`에 둡니다.
- `api/client/http.ts`: 기본 주소, 공통 통신과 필요한 인증 처리를 담당합니다. Axios 인스턴스 생성은 이곳의 함수로 모으고 Nuxt 플러그인에서 앱 또는 요청 단위로 초기화해 개별 API에 전달합니다. 인증을 쓰는 경우 토큰과 재발급, 인증 오류 처리를 화면마다 구현하지 않습니다.
- Nuxt의 최초 조회는 기능 composable 안에서 `useAsyncData` 또는 적절한 Nuxt 데이터 조회 기능으로 처리하고 SSR 결과를 hydration에서 재사용합니다. 같은 API를 서버와 마운트 시점에 다시 요청하지 않습니다. SSR에서 사용자별 상태와 Axios 인증 헤더를 모듈 전역 객체로 공유하지 않고 Nuxt 앱 또는 요청 단위로 만듭니다.
- 한 사용자 동작의 요청과 상태 갱신 주체는 하나로 둡니다. 같은 데이터를 composable과 store, 부모와 자식에서 각각 요청하지 않습니다. 조회 훅, watch와 생명주기의 중복 실행도 확인합니다.
- 사용자별 상태와 캐시는 로그인과 로그아웃 흐름에서 초기화합니다. 권한에 따른 버튼 표시와 서버의 접근 제어는 구분합니다.
- 실패를 정상 결과나 빈 목록으로 숨기지 않습니다. API와 기능 계층에서 오류를 전달하고 화면 또는 기존 공통 오류 처리로 안내합니다. 필요한 경우 이전 요청을 취소하거나 진행 중 요청을 재사용합니다.

상태나 업무 흐름 없이 API 하나를 전달하기만 하는 composable, 불필요한 store와 중간 계층은 추가하지 않습니다. 정적 콘텐츠에 HTTP client와 API 모듈을 억지로 만들지 않습니다.

## 5. Swagger와 예제 JSON

- 실제 서버 연동 전 Swagger UI 또는 OpenAPI JSON에서 메서드, 경로, 요청과 응답, 오류 형식을 확인합니다. Swagger UI가 없어도 명세 JSON이 있으면 사용합니다. 다른 공식 API 명세가 제공되면 해당 명세를 따릅니다.
- 명세가 없거나 접근할 수 없으면 실제 서버 연동을 보류하고 화면 퍼블리싱을 계속합니다. 기존 JSON을 먼저 찾고 필요한 데이터가 없을 때 `app/data/temp/{기능}.json`을 추가합니다.
- 예제 JSON은 목록, 상세와 필요한 상태를 표현할 만큼만 작성합니다. 기존 JSON의 키, 타입, 코드와 날짜 형식을 따릅니다. 명세가 있으면 응답 구조와 맞추고, 없으면 미확정 예제임을 읽는 코드에 짧게 기록합니다.
- JSON에 주석을 넣지 않습니다. 가짜 API 주소와 실제 개인정보, 필요하지 않은 대량 데이터도 넣지 않습니다. 화면 안에 큰 예제 상수를 직접 작성하지 않습니다.
- 기본 임시 데이터 흐름은 `화면 → 기능 composable 또는 store action → 예제 JSON`입니다. API와 같은 호출 형태가 필요할 때만 `data/temp/`에 얇은 임시 모듈을 두고 JSON을 반환합니다. 임시 모듈은 서버나 HTTP client를 호출하지 않습니다.
- 실제 API 실패 시 예제 JSON으로 자동 대체하지 않습니다. 실제 서버 데이터와 임시 데이터를 명확히 구분합니다. 예제나 과거 코드로 서버 계약을 확정하지 않습니다.
- 명세가 확보되면 필드와 타입의 차이를 확인한 뒤 기능 계층의 연결을 실제 API로 교체합니다. 사용하지 않게 된 임시 모듈과 JSON만 정리하고 다른 화면이 쓰는 데이터는 유지합니다.
- POST 전용, 대문자 응답 키, 특정 페이지와 날짜 형식은 공통 규칙으로 고정하지 않습니다. 현재 API 명세를 따릅니다.
- 예제 JSON을 읽는 것만으로 서버 저장과 삭제가 구현된 것으로 처리하지 않습니다. 미연동 액션은 동작 화면과 결과 보고에서 식별하고 성공 알림을 띄우지 않습니다. 브라우저에서 실제로 처리하는 정렬, 탭과 파일 생성은 서버 미연동으로 오인하지 않습니다.

## 6. 컴포넌트와 퍼블리싱

- 자체 Vue 컴포넌트 파일명과 이름은 `App` 접두사의 PascalCase로 통일합니다. `AppButton`, `AppProjectCard`처럼 역할이 드러나도록 작성합니다. 외부 라이브러리와 Vue 제공 컴포넌트의 이름은 유지합니다.
- `app/pages/`와 `app/layouts/`, `app/app.vue`는 Nuxt의 파일 명명 규칙을 따릅니다. `App` 접두사는 `app/components/`의 자체 UI 컴포넌트에 적용합니다. 루트를 `App.vue`로 바꾸거나 기본 레이아웃을 `AppDefaultLayout.vue`로 바꾸지 않습니다.
- `app/layouts/`는 전체 화면 틀, `app/components/layout/`은 그 틀의 부품입니다. `components/project/`는 여러 화면의 공통 UI, `components/pages/`는 대응하는 `app/pages/` 화면의 조각입니다. 자체 UI는 모두 `App` 접두사를 사용합니다.
- 작업 전에 유사한 화면과 컴포넌트, SCSS를 확인합니다. 기존 부품과 토큰을 재사용하고, 단순한 퍼블리싱에 불필요한 helper나 컴포넌트 분리를 추가하지 않습니다.
- 신규 클래스는 BEM으로 작성하고 상태는 `.is-*`로 구분합니다. HTML과 클래스명으로 UI의 역할과 구조를 알 수 있어야 합니다.
- SCSS는 `app/assets/` 안에서 토큰과 mixin, 공통 스타일과 화면 스타일을 구분합니다. 화면마다 같은 값을 반복하지 않고 불필요하게 깊은 nesting과 임의의 반응형 구간을 피합니다. 기존 앱에서는 명확한 스타일 규칙을 우선합니다.
- 대표 제목과 본문 영역, 제목 위계, 입력과 버튼의 접근 가능한 이름을 유지합니다. 버튼과 링크의 역할을 구분하고 키보드 조작과 포커스 표시를 확인합니다.
- 이미지는 크기와 비율을 유지하고 정보 이미지에는 설명을, 장식 이미지에는 빈 대체 텍스트를 제공합니다. 첫 화면 리소스만 우선하고 선택적 모션과 폰트가 본문 접근을 막지 않도록 합니다.
- 번역을 지원하는 프로젝트는 문구를 `i18n/`에서 관리하고 선택 언어 변경이 화면에 반영되도록 합니다. 서버 데이터의 키나 원본을 번역 문구로 바꾸지 않습니다.

## 7. 메인 포트폴리오 기반 디자인 명세

모든 신규 개인 프로젝트는 아래 명세를 기본값으로 구현합니다. 이 절만 복사해도 토큰을 재현할 수 있도록 값을 포함했습니다. 실제 화면은 컴포넌트 규격과 페이지별 재정의까지 적용해야 하며 루트 토큰만으로 동일해졌다고 보고하지 않습니다.

- **원본 일치**: 현재 메인 포트폴리오의 라이트 SCSS에서 가져온 값과 규칙입니다. 원본은 `assets/style/abstracts/_tokens.scss`, `_theme.scss`, `_mixins.scss`, `base/`, `layout/`, `home/`입니다. 이 경로들은 출처 설명이며 다른 프로젝트에서 해당 저장소가 있어야 하는 것은 아닙니다.
- **테마 확장**: 원본에 없는 입력, 모달, 의미색과 다크모드의 고정 규격입니다. 기존 구현에서 추출한 값으로 오인하지 않습니다. 현재 메인 사이트에는 다크모드가 없습니다.
- 신규 Nuxt 4 앱은 `app/assets/styles/abstracts/_tokens.scss`, `_theme.scss`, `_mixins.scss`와 `main.scss`로 구현합니다. 토큰과 테마는 진입점에서 한 번만 출력하고 mixin 파일은 CSS를 출력하지 않습니다. 기존 Nuxt 포트폴리오는 실제 `assets/style/` 경로를 유지합니다.
- 현재 프로젝트 전체를 이 명세로 바꾸라는 요청이 없으면 기존 화면과 런타임은 임의로 변경하지 않습니다. 기본 디자인을 변경할 때도 사용자의 명시적 요청을 기준으로 합니다.

### 7-1. 라이트 색상: 원본 일치

프라이머리는 `#2354D8`, 본문과 제목은 `#191919`, 포인트는 `#FF4500`, 바탕은 `#F5F5F5`입니다. 원본에는 secondary라는 이름의 토큰이 없으므로 아래 확장 alias를 사용합니다. primary 색상과 primary 버튼의 기본 배경은 서로 다른 역할입니다.

```css
:root {
    color-scheme: light;
    --primary-600: #2354d8;
    --color-text: #191919;
    --color-text-strong: #191919;
    --color-text-heading: #191919;
    --color-text-muted: #626262;
    --color-bg: #f5f5f5;
    --color-border: #d1d6db;
    --color-control-border: #858585;
    --color-primary: var(--primary-600);
    --color-action: #2354d8;
    --color-surface: #fff;
    --color-surface-strong: #e5e8eb;
    --color-surface-inverse: #262626;
    --color-bg-inverse: #252624;
    --color-text-inverse: #f3f3ef;
    --color-text-inverse-muted: #bdc6d1;
    --color-border-inverse: #ffffff30;
    --color-accent: #ff4500;
    --color-divider: #bfc7d1;
    --color-divider-subtle: #23355426;
    --gallery-accent: var(--color-primary);
    --gallery-bg-elevated: #e8ecf1;
    --gallery-body: var(--color-text);
    --gallery-ink: var(--color-text-heading);
    --gallery-muted: var(--color-text-muted);
    --shell-skip-bg: var(--color-surface-strong);
    --shell-skip-border: var(--color-border);
    --shell-skip-fg: var(--color-text);
    --shell-skip-outline: var(--color-primary);
}
```

### 7-2. 타이포, 간격과 반응형: 원본 일치

다음은 원본 SCSS를 CSS로 변환한 전체 공통 토큰과 반응형 재정의입니다. `--space-2`는 8px이 아니라 6px이며, `--font-weight-bold`는 700이 아니라 760입니다. 이름을 보고 임의의 일반적인 값으로 바꾸지 않습니다.

```css
:root {
    --font-body: 'Pretendard Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Malgun Gothic', sans-serif;
    --font-display: var(--font-body);
    --font-editorial: var(--font-body);
    --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    --font-size-hero: clamp(4rem, 16.5vw, 16rem);
    --page-title-size: clamp(2.625rem, 5.1vw, 5rem);
    --line-height-page-title: 1.12;
    --line-height-section: 1.3;
    --tracking-page-title: -0.055em;
    --tracking-section: -0.045em;
    --tracking-body: -0.025em;
    --font-size-body-1: clamp(1rem, 0.95rem + 0.25vw, 1.125rem);
    --font-size-display-3: clamp(2.5rem, 5vw, 5.25rem);
    --font-size-display-4: clamp(1.9rem, 3.2vw, 3.05rem);
    --font-size-display-5: clamp(1.55rem, 2.8vw, 2.35rem);
    --font-size-display-6: clamp(1.35rem, 2.4vw, 2rem);
    --font-size-label: 0.94rem;
    --font-size-sm: 1rem;
    --font-size-title-1: clamp(1.12rem, 1rem + 0.8vw, 1.42rem);
    --font-size-title-2: clamp(1rem, 0.96rem + 0.32vw, 1.16rem);
    --font-size-xs: 0.94rem;
    --font-weight-black: 900;
    --font-weight-bold: 760;
    --font-weight-medium: 650;
    --font-weight-regular: 400;
    --font-weight-semibold: 720;
    --line-height-body: 1.8;
    --line-height-display: 1.16;
    --line-height-heading: 1.2;
    --line-height-title: 1.46;
    --line-height-ui: 1.3;
    --tracking-heading: -0.02em;
    --tracking-label: 0.09em;
    --tracking-tight: -0.03em;
    --tracking-ui: 0;
    --dur-fast: 0.18s;
    --radius-2xl: 36px;
    --radius-lg: 18px;
    --radius-md: 14px;
    --space-1: 4px;
    --space-2: 6px;
    --space-3: 8px;
    --space-4: 10px;
    --space-5: 13px;
    --space-6: 16px;
    --space-7: 19px;
    --space-fluid-3xl: clamp(96px, 14vw, 192px);
    --space-fluid-md: clamp(16px, 2.4vw, 30px);
    --space-fluid-xl: clamp(38px, 6vw, 80px);
    --page-pad-x: clamp(32px, 5vw, 96px);
    --section-pad-y: var(--space-fluid-3xl);
    --section-gap: clamp(44px, 6vw, 88px);
    --block-gap: clamp(26px, 3.4vw, 46px);
    --card-padding: clamp(28px, 3.5vw, 46px);
    --card-padding-lg: clamp(34px, 4.5vw, 60px);
    --size-touch: 44px;
    --layout-header-height: 82px;
}
@media (min-width: 768px) and (max-width: 1023px) {
    :root {
        --page-pad-x: clamp(40px, 5vw, 56px);
        --section-pad-y: clamp(88px, 11vw, 120px);
        --section-gap: clamp(40px, 5vw, 56px);
        --block-gap: clamp(24px, 3vw, 34px);
        --font-size-display-3: clamp(2.25rem, 5.5vw, 3.5rem);
        --font-size-display-4: clamp(1.85rem, 3.6vw, 2.75rem);
        --font-size-display-5: clamp(1.45rem, 2.8vw, 2.1rem);
        --font-size-display-6: clamp(1.25rem, 2.2vw, 1.7rem);
        --card-padding: clamp(26px, 3.2vw, 34px);
        --card-padding-lg: clamp(30px, 3.8vw, 42px);
    }
}
@media (min-width: 1024px) and (max-width: 1279px) {
    :root {
        --page-pad-x: clamp(40px, 4vw, 56px);
        --section-pad-y: clamp(84px, 10vw, 128px);
        --section-gap: clamp(40px, 4.5vw, 64px);
        --block-gap: clamp(24px, 2.8vw, 37px);
        --font-size-display-3: clamp(2.75rem, 4.8vw, 4.1rem);
        --font-size-display-4: clamp(2rem, 3.3vw, 2.85rem);
        --font-size-display-5: clamp(1.55rem, 2.4vw, 2.15rem);
        --font-size-display-6: clamp(1.3rem, 2vw, 1.75rem);
    }
}
@media (min-width: 1920px) {
    :root {
        --page-pad-x: clamp(80px, 5vw, 120px);
        --section-gap: clamp(32px, 3vw, 60px);
        --block-gap: clamp(22px, 1.4vw, 32px);
        --font-size-xs: 1rem;
        --font-size-sm: 1.125rem;
        --font-size-body-1: 1.25rem;
        --font-size-title-1: 1.75rem;
        --font-size-title-2: 1.5rem;
        --font-size-display-3: clamp(5rem, 3.75vw, 6.5rem);
        --font-size-display-4: clamp(3.25rem, 2.55vw, 4rem);
        --font-size-display-5: clamp(2.25rem, 1.85vw, 3rem);
        --font-size-display-6: clamp(1.9rem, 1.45vw, 2.5rem);
        --font-size-label: 1rem;
    }
}
@media (min-width: 2560px) {
    :root {
        --card-padding: clamp(26px, 1.4vw, 39px);
        --card-padding-lg: clamp(32px, 2vw, 56px);
    }
}
@media (max-width: 767px) {
    :root {
        --font-size-hero: 16.3vw;
        --page-pad-x: clamp(20px, 6vw, 28px);
        --section-pad-y: clamp(72px, 20vw, 96px);
        --section-gap: clamp(32px, 9vw, 44px);
        --block-gap: clamp(20px, 6vw, 28px);
        --font-size-display-3: clamp(1.8rem, 7.8vw, 2.8rem);
        --font-size-display-4: clamp(1.5rem, 6.4vw, 2.1rem);
        --font-size-display-5: clamp(1.25rem, 5.2vw, 1.7rem);
        --font-size-display-6: clamp(1.1rem, 4.4vw, 1.35rem);
        --font-size-sm: 1rem;
        --font-size-xs: 0.875rem;
        --font-size-title-1: clamp(1.05rem, 4vw, 1.22rem);
        --font-size-title-2: clamp(0.98rem, 3.6vw, 1.08rem);
        --font-size-body-1: 1rem;
        --font-size-label: 0.875rem;
        --line-height-body: 1.72;
        --line-height-title: 1.38;
        --line-height-heading: 1.24;
        --card-padding: clamp(20px, 6vw, 26px);
        --card-padding-lg: clamp(24px, 7vw, 30px);
    }
}
:root[data-system-fonts] {
    --font-body: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Malgun Gothic', sans-serif;
}
```

- 서체는 자체 호스팅한 Pretendard Variable이며 서브셋과 `font-display: optional`을 사용합니다. 기본 문자 서브셋만 사전 요청하고 데이터 절약과 느린 연결에서는 `data-system-fonts`의 폴백을 사용합니다. 모션 감소만으로 폰트를 생략하지 않습니다.
- `font()` mixin의 프리셋은 `display-4` = display 글꼴/display-4 크기/black 굵기/heading 행간/tight 자간, `display-5` = display/display-5/black/heading/heading 자간, `display-6` = display/display-6/bold/title/heading 자간, `body-1` = body/body-1/regular/body/자간 0, `label` = mono/label/semibold/ui/label 자간입니다. 이 순서대로 family, size, weight, line-height와 letter-spacing을 적용합니다.
- reset의 h1과 h2는 display-4, h3는 display-6을 기본으로 하지만 실제 페이지 안의 제목 굵기는 regular 400으로 재정의합니다. 토큰의 black, bold를 모든 제목에 일괄 적용하지 않습니다.
- 페이지 제목은 `--page-title-size`, 굵기 400, 행간 1.12, 자간 -0.055em입니다. 홈 Hero는 `--font-size-hero`, 굵기 500, 행간 0.88, 자간 -0.085em이며 WEB은 heading, PUBLISHER는 primary, 마침표는 accent 색입니다. 이 대형 Hero는 일반 폼과 관리 화면에 강제하지 않습니다.
- 본문은 body-1 프리셋이며 실제 페이지의 자간은 -0.025em입니다. 페이지 본문의 p, li와 dd는 `font-size: max(1em, var(--font-size-sm))`와 body 행간을 사용합니다. UI 보조 문구는 xs이며 모바일에서 14px, 1920px 이상에서 16px입니다. 원본의 `label`은 모노스페이스 분류용으로, 모든 폼 라벨에 강제하지 않습니다.
- 루트는 `font-size: 100%`, 모든 요소는 `box-sizing: border-box`, body의 margin과 padding은 0입니다. 본문은 keep-all 줄바꿈, 페이지는 `overflow-wrap: anywhere`를 사용합니다. 페이지 전체 overflow를 감춰 내부 잘림을 숨기는 방식으로 검증하지 않습니다.

### 7-3. 실제 페이지 레이아웃: 원본 일치

- `.portfolio-page`는 `--page-pad-x: 5%`, `--section-pad-y: clamp(60px, 7vw, 120px)`로 루트 값을 덮습니다. 공통 섹션은 max-width 제한 없이 이 여백을 적용합니다. 고정 1200px 컨테이너와 일괄 3열 카드로 바꾸지 않습니다.
- 홈은 `--section-pad-y: clamp(64px, 7vw, 120px)`이며, 640px 이하 `.home-section`은 `padding: 60px 5%`를 사용합니다. 홈 Hero padding은 기본 `clamp(48px, 6vw, 88px) 5% var(--section-pad-y)`, 640px 이하 위 36px, 아래 48px입니다.
- 페이지 머리는 `1.3fr 1fr`, gap 48px, padding `clamp(64px, 8vw, 130px) 0 64px`입니다. 1000px 이하 gap 32px, 640px 이하 1열/gap 28px/padding `56px 0 40px`로 전환합니다.
- 대표 작업은 PC에서 12열 중 7:5와 5:7을 번갈아 배치하고 gap `88px 32px`, 좁은 카드의 위 여백은 100px입니다. 1000px 이하 균등 2열/gap `48px 24px`, 640px 이하 1열/gap 40px입니다. 모바일에서는 기존처럼 앞의 4개와 전체 목록 이동을 유지합니다.
- 홈 Hero의 통계/아트/대표 작업은 기본 `0.8fr 0.9fr 1.6fr`, gap 24px입니다. 1000px 이하 2열이며 대표 작업은 전체 열, 640px 이하 gap `24px 16px`입니다. 별도 홈 요구사항 없이 이 콘텐츠 구성 자체를 다른 서비스에 복제하지 않습니다.
- 헤더는 높이 고정 64px이 아니라 min-height 82px, padding `16px 5%`, gap 28px입니다. 900px 이하 padding-block 12px, 내비게이션을 다음 줄로 배치하며 640px 이하 좌우 여백은 `clamp(24px, 6vw, 32px)`입니다. 실제 헤더 높이를 측정해 앵커에 반영하고 높이 500px 이하에서는 sticky를 해제합니다.
- 공통 토큰은 767/768/1024px, 홈 레이아웃은 640/1000px, 헤더는 900px, 넓은 화면 보정은 1920/2560px 기준입니다. 서로 다른 목적의 전환점을 하나로 합치지 않습니다.

### 7-4. 기존 App 컴포넌트: 원본 일치

- `AppButton`은 `variant="primary" | "ghost"`입니다. 현재 없는 secondary, sm/md/lg props를 기존 API처럼 사용하지 않습니다. 실제 클래스명 `.base-button`은 유지하며 App 접두사는 컴포넌트 이름에 적용합니다.
- 버튼은 최소 너비와 높이 44px, gap 8px, padding `13px clamp(20px, 2.4vw, 28px)`, 1px 투명 border, **모서리 0**, font-size xs, weight 500, line-height 1.4, 자간 -0.02em입니다. 고정 높이 48px로 바꾸지 않습니다. 조건 `(min-width: 1024px) and (max-height: 1080px)` 또는 `(min-width: 1920px) and (max-height: 1440px)`에서는 좌우 padding `clamp(18px, 2vw, 24px)`를 적용합니다.
- primary 기본 배경은 **surface-inverse `#262626`**, 글자는 흰색입니다. hover에서만 action `#2354D8`로 바뀝니다. ghost는 투명 배경, text-strong 글자, control-border 테두리이며 hover는 surface 배경과 text-muted 테두리입니다. `aria-pressed=true`는 surface-inverse 배경/테두리와 surface 글자를 사용합니다.
- disabled는 opacity 0.62와 not-allowed cursor입니다. 색상, 배경과 테두리 전환은 `--dur-fast` 0.18s ease입니다. 원본에 없는 active 색상을 임의로 추가하지 않습니다. focus는 2px primary outline이며 버튼 자체 offset 3px, AppLayout 문맥의 최종 offset은 4px입니다.
- `AppLink`의 `.base-text-link`는 최소 44px, gap 8px, padding `8px 0`, 기본 border 없음, text 색과 xs 크기, ui 행간입니다. hover와 focus에서 primary와 밑줄, 밑줄 offset 0.25em, outline offset 4px을 적용합니다. 기본부터 파란 외곽선 버튼으로 만들지 않습니다.
- `AppChipList`는 gap 8px입니다. 칩은 min-height 34px, padding `7px 10px`, border 1px/border색, **모서리 0**, 투명 배경과 text-strong, 14px/weight 400/ui 행간/자간 -0.02em입니다. 조작 가능한 필터는 별도로 최소 44px을 확보합니다.
- `.base-card`는 surface, border 1px, `--radius-lg` **18px**, 기본 `--card-padding-lg`, 1023px 이하 `--card-padding`입니다. 기본 그림자는 없습니다. 반면 홈 프로젝트 카드는 이 둥근 카드 틀을 사용하지 않는 편집형 레이아웃이므로 배경과 모서리를 일괄 씌우지 않습니다.
- `AppIndexLabel`은 mono/label 크기/bold 760/ui 행간/label 자간과 text-muted 색입니다. 일반 폼 라벨과 구분합니다. 소형 정보가 있다고 12px 캡션을 새 기본값으로 만들지 않습니다.

### 7-5. 다크모드: 동일 토큰의 신규 대응 명세

아래는 원본에서 추출한 다크 테마가 아니라 새로 정한 다크 대응값입니다. 라이트 색상 토큰의 이름과 개수를 1:1로 맞추며, 간격과 글자 크기, 레이아웃과 컴포넌트 형태는 바꾸지 않습니다. inverse 영역도 반전 면과 글자색을 함께 전환합니다.

```css
:root[data-theme='dark'] {
    color-scheme: dark;
    --primary-600: #8aa8ff;
    --color-text: #f3f3ef;
    --color-text-strong: #f3f3ef;
    --color-text-heading: #f3f3ef;
    --color-text-muted: #b4bcc8;
    --color-bg: #15171b;
    --color-border: #47515f;
    --color-control-border: #89929f;
    --color-primary: var(--primary-600);
    --color-action: #8aa8ff;
    --color-surface: #1d2127;
    --color-surface-strong: #2b323c;
    --color-surface-inverse: #e5e8eb;
    --color-bg-inverse: #e5e8eb;
    --color-text-inverse: #191919;
    --color-text-inverse-muted: #48515d;
    --color-border-inverse: #19191940;
    --color-accent: #ff8a61;
    --color-divider: #566171;
    --color-divider-subtle: #d1d6db30;
    --gallery-accent: var(--color-primary);
    --gallery-bg-elevated: #252e3b;
    --gallery-body: var(--color-text);
    --gallery-ink: var(--color-text-heading);
    --gallery-muted: var(--color-text-muted);
    --shell-skip-bg: var(--color-surface-strong);
    --shell-skip-border: var(--color-border);
    --shell-skip-fg: var(--color-text);
    --shell-skip-outline: var(--color-primary);
}
```

### 7-6. 기존 상수의 토큰화와 미구현 UI의 테마 확장

아래 alias와 의미색, 모달 토큰은 **신규 확장**입니다. 미디어의 라이트 값은 기존 갤러리와 상세의 하드코딩 값을 그대로 옮긴 것이고 다크 값만 새로 정의합니다. 기존 라이트 CSS를 토큰으로 바꿀 때 표시값은 유지합니다.

```css
:root {
    --color-secondary: var(--color-text-strong);
  --brand-wordmark-color: var(--color-text-strong);
  --brand-dot-color: #ff4500;
    --button-on-primary: #ffffff;
    --color-primary-soft: #ebf0fc;
    --color-success: #15803d;
    --color-success-soft: #f0fdf4;
    --color-warning: #b45309;
    --color-warning-soft: #fffbeb;
    --color-danger: #b91c1c;
    --color-danger-soft: #fef2f2;
    --color-info: var(--color-primary);
    --color-info-soft: var(--color-primary-soft);
    --media-stage-a-start: #f5f7fa;
    --media-stage-a-end: #c5cfdb;
    --media-stage-b-start: #e3eaf0;
    --media-stage-b-end: #a4b5c6;
    --media-stage-c-start: #f2f2f2;
    --media-stage-c-end: #cccccc;
    --media-detail-start: #dfe5ed;
    --media-detail-end: #bcc9dc;
    --media-empty-bg: #ebebeb;
    --media-empty-border: #d0d0d0;
    --media-viewer-bg: #e1e6ed;
    --media-logo-surface: #ffffff;
    --control-hover-bg: #e5e5e5;
    --color-overlay: #19191966;
    --shadow-overlay: 0 12px 36px #1919191f;
}
:root[data-theme='dark'] {
    --color-secondary: var(--color-text-strong);
  --brand-wordmark-color: var(--color-text-strong);
  --brand-dot-color: #ff4500;
    --button-on-primary: #191919;
    --color-primary-soft: #243457;
    --color-success: #79d99d;
    --color-success-soft: #173526;
    --color-warning: #f3c96a;
    --color-warning-soft: #3a2e18;
    --color-danger: #ff9b9b;
    --color-danger-soft: #3a2125;
    --color-info: var(--color-primary);
    --color-info-soft: var(--color-primary-soft);
    --media-stage-a-start: #2b333d;
    --media-stage-a-end: #161b22;
    --media-stage-b-start: #303b48;
    --media-stage-b-end: #192430;
    --media-stage-c-start: #2a2d31;
    --media-stage-c-end: #17191c;
    --media-detail-start: #303b48;
    --media-detail-end: #1a2634;
    --media-empty-bg: #252a31;
    --media-empty-border: #56606b;
    --media-viewer-bg: #202833;
    --media-logo-surface: #ffffff;
    --control-hover-bg: #30363f;
    --color-overlay: #00000099;
    --shadow-overlay: 0 12px 36px #00000066;
}
```

- secondary는 본문 강조색의 alias이며 별도 채움 버튼을 뜻하지 않습니다. primary 버튼의 흰 글자 상수는 `--button-on-primary`로 바꾸면 라이트의 흰색과 다크의 짙은 글자가 대응됩니다. 다크 hover의 밝은 action 배경에도 이 글자색을 사용합니다.
- 갤러리는 `radial-gradient(ellipse at 50% 20%, start, end)`에 순서대로 stage-a/b/c의 start/end를, 상세는 `linear-gradient(135deg, start, end)`에 detail-start/end를 사용합니다. 빈 캡처와 viewer는 해당 토큰으로 연결합니다. 이미지와 기기 프레임, 스크린샷 자체는 반전하지 않습니다. 기업 로고의 multiply 처리와 검은 로고는 다크에서 읽히도록 logo-surface의 흰 면을 유지하거나 승인된 반전 자산을 사용합니다.
- 새 `AppInput`, `AppSelect`는 갤러리 컨트롤을 따라 min-height 44px, padding `8px 12px`, 1px control-border, 모서리 0, surface 배경, text 색과 xs 크기입니다. 편집 입력과 textarea는 확대를 유발하지 않도록 최소 1rem을 사용합니다. 라벨은 body 글꼴/xs/weight 500, 간격 8px, 도움말과 오류는 xs/body 행간과 아래 간격 8px입니다.
- 새 `AppTextarea`는 min-height 120px, padding 12px, 입력과 같은 외형이며 세로 조절을 허용합니다. checkbox와 radio는 20px 표시/최소 44px 조작 영역, 선택 시 primary 색과 실제 체크 표시를 사용합니다. 입력 오류는 danger 테두리와 문구를 함께 제공합니다.
- 새 `AppIconButton`은 44px 정사각형, 20px 아이콘, 모서리 0입니다. 확장 아이콘은 선형 SVG, stroke 1.75를 기준으로 하며 새 라이브러리가 필요할 때는 `lucide-vue-next`의 필요한 아이콘만 사용합니다. 이를 현재 설치된 라이브러리로 간주하지 않습니다.
- 새 `AppTabs`는 최소 44px, padding `8px 12px`, 기본 text-muted, 선택 primary 글자와 2px 밑줄입니다. 별도 필터 버튼은 기존 갤러리처럼 투명 바탕과 control-border, 선택 시 text 배경과 bg 글자를 사용합니다. 토큰을 통해 다크에서도 같은 역할을 유지합니다.
- 새 `AppDataTable`은 헤더 최소 44px/행 최소 48px/cell padding `12px 16px`, header는 surface-strong, 행은 surface, 글자는 text, 구획은 border입니다. 모서리 0과 기본 그림자 없음을 유지하며 좁은 화면에서는 표 내부 스크롤을 제공합니다.
- 새 `AppModal`은 너비 560px, 최대 `calc(100vw - 32px)`, 최대 높이 `calc(100dvh - 32px)`, padding 24px/640px 이하 16px, 모서리는 카드와 같은 radius-lg 18px입니다. surface 배경, overlay와 shadow-overlay 토큰을 사용하고 제목은 display-6 크기/regular 400, 내용 간격 16px, 행동 간격 8px입니다. 포커스 진입과 복귀, 제목 연결과 내부 스크롤을 구현합니다.
- 추가 버튼이 필요한 경우 `danger`는 danger 배경과 surface 색 글자를 조합하지 않고 danger-soft 배경/danger 글자와 border로 제공합니다. focus-visible은 기존 2px primary/offset 4px, loading은 라벨과 크기를 유지한 16px 스피너/aria-busy/중복 실행 방지를 사용합니다. 이 확장은 실제 컴포넌트 props와 동작을 구현한 뒤 사용합니다.
- 색상은 토큰으로만 테마를 전환하고 `.dark .component`를 화면마다 반복하거나 흰색과 검은색을 하드코딩하지 않습니다. 원본에 없는 의미색은 글자와 soft 배경을 짝지어 사용하며 오렌지는 장식 포인트로 제한합니다.

### 7-7. 테마 선택과 검증

- 새 프로젝트의 테마 설정은 `light`, `dark`, `system`이며 기본은 system입니다. 실제 표시 상태는 `<html data-theme="light|dark">`에 반영하고 위 다크 selector를 사용합니다. 최초 그리기 전에 설정을 해석해 밝은 화면이 먼저 번쩍이지 않게 합니다.
- 명시적 선택은 테마 전용 키 `ui:theme`로 저장하되 기존 앱에 공통 저장소 규칙이 있으면 이를 따릅니다. 저장소 접근 실패 시 system으로 동작하며, OS 설정 변경은 선택이 system일 때만 반영합니다. 전환 컨트롤은 접근 가능한 이름과 현재 선택을 제공합니다.
- CSS와 head의 `color-scheme` 선언을 실제 모드와 맞춥니다. 원본 포트폴리오의 강제 light 선언을 그대로 둔 채 다크가 구현됐다고 보고하지 않습니다. 이 절은 명세이며 현재 사이트에 토글이 이미 있다는 의미가 아닙니다.
- 고대비 설정은 라이트 text-muted `#3d4654`, 다크 text-muted `#dce3ed`로 보강합니다. 모션 감소 시 장식 전환을 없애고 forced-colors에서는 시스템색과 focus를 유지합니다. 기본 색상 전환은 원본처럼 0.35s ease, UI 전환은 0.18s ease입니다. 다크의 밝은 inverse 면에서 focus 테두리가 묻히면 text-inverse 색을 사용합니다.
- 등장 모션이 필요한 경우 원본처럼 모바일 8px/PC 12px, 0.45s, cubic-bezier(0.22, 1, 0.36, 1)을 사용합니다. 첫 화면과 키보드 포커스가 있는 콘텐츠는 기다리게 하지 않습니다. 테마 전환은 배치와 글꼴 크기를 바꾸지 않습니다.
- 360, 640, 768, 900, 1024, 1280, 1920px의 주요 경계에서 라이트와 다크를 확인합니다. 기본, hover, focus, selected, disabled, loading, 빈 결과와 오류 상태를 양쪽 모드에서 대조하고 실제 이미지와 로고의 가독성을 확인합니다.
- 일반 본문, 주요 행동의 글자와 의미색 안내는 각 배경과 명암 대비 4.5:1 이상을 목표로 확인합니다. disabled는 동작 불가 상태와 원본 opacity를 유지하고 본문과 같은 상태로 오인하지 않도록 합니다. 값과 문서 검증을 실제 화면 검증으로 대신 보고하지 않습니다.
- 사용하지 않는 확장 컴포넌트는 미리 만들지 않습니다. 이 명세와 토큰, 실제 App 컴포넌트를 같은 기준으로 유지하며 별도 디자인 가이드 MD를 복제하지 않습니다.

### 7-8. 개인 프로젝트 로고와 빨간 점

- 공통 브랜드 형식은 **프로젝트 워드마크 + 빨간 점 하나**입니다. 각 서비스의 실제 이름을 사용하고 메인 포트폴리오의 `eun`이라는 이름을 다른 서비스에 복사하지 않습니다. 신규 영문 워드마크는 소문자를 기본으로 하되 확정된 서비스 표기는 유지합니다.
- 점의 고정 색은 `--brand-dot-color: #FF4500`입니다. 메인 로고 원본의 빨간 점과 같은 값이며 다크에서도 바꾸지 않습니다. 일반 장식용 `--color-accent`의 다크 보정값과 구분합니다. 문장 끝 마침표처럼 붙이고 여러 점이나 임의의 기호를 추가하지 않습니다.
- 원본 로고의 기준 높이는 98, 글자 기준선은 y=82, 곡선의 시각 보정을 제외한 글자 높이는 66입니다. 빨간 점은 지름 16, 중심 y=74로 글자 기준선에 맞추고 마지막 글자와 점 사이 간격은 12로 둡니다. 새 이름은 글자 폭에 맞춰 SVG viewBox 너비만 조정하고 이 높이와 점의 비율을 유지합니다.
- 새 이름의 워드마크는 Pretendard Variable 700을 출발점으로 획과 간격을 정리한 벡터로 만들고 SVG 비율을 유지합니다. 원본 `eun.` 로고를 쓰는 곳은 기존 경로와 형태를 보존합니다. CSS 원이나 SVG circle로 점을 그려 폰트마다 마침표 위치가 달라지지 않도록 합니다.
- 글자색은 라이트 `#191919`, 다크 `#F3F3EF`이며 `--brand-wordmark-color`로 연결합니다. 검은 로고 전체에 invert 필터를 적용해 빨간 점까지 바꾸지 않습니다. 색상을 각각 제어할 수 있는 inline SVG 또는 테마별 SVG를 사용합니다.
- `AppLogo`에서 이름과 테마를 처리하고 헤더, 푸터와 로딩 화면에서 재사용합니다. 실제 로고 글자를 `AppLogo`마다 임의의 폰트나 간격으로 다시 작성하지 않습니다. 홈 링크에는 서비스 이름과 홈 이동 목적을 알 수 있는 이름을 제공합니다.
- 메인 로고의 표시 너비는 헤더 80px, 900px 이하 72px, 푸터 88px, 640px 이하 76px입니다. 다른 이름은 이 로고와 같은 표시 높이를 기준으로 너비를 자동 계산하고 헤더 160px, 푸터 180px 이내에서 비율을 유지합니다. 늘이거나 잘라서 맞추지 않습니다.
- 파비콘은 64 × 64, 모서리 12의 차콜 면과 흰 이니셜, 오른쪽 아래 빨간 점을 기본으로 합니다. 원본 점은 중심 (53, 46.8), 반지름 5입니다. 프로젝트 이니셜만 바꾸고 점은 유지하며 16/32/48px ICO와 180px Apple Touch 아이콘도 확인합니다. 파비콘은 다크에서도 같은 자산을 유지합니다.
- SVG와 파비콘은 프로젝트 자산으로 실제 생성하고 메타 경로에 연결합니다. 로고가 만들어진 것처럼 빈 경로나 다른 프로젝트 파일명을 등록하지 않습니다. 장식 모션을 넣더라도 점을 숨기거나 기본 읽기와 이동을 지연시키지 않습니다.

## 8. 검증과 작업 범위

- 변경한 기능에 필요한 검사만 실행하고 결과를 확인합니다. UI 변경은 관련 모바일과 태블릿, PC 화면에서 가로 넘침, 이미지, 사용자 동작과 키보드 탐색을 확인합니다.
- 새 프로젝트 생성 시 개발 서버와 운영 빌드, 타입과 코드 검사, 작성한 테스트를 실행합니다. 실행할 수 없는 검사는 이유와 남은 확인 사항을 알립니다. 기존 프로젝트에서는 실제 등록된 명령을 사용합니다.
- 성능은 같은 화면과 빌드, 압축과 네트워크 조건으로 비교합니다. 파일 크기 감소나 개발 서버 속도를 운영 성능 개선 수치로 바꾸어 보고하지 않습니다.
- 프로젝트 생성은 로컬 파일과 설정 작성까지입니다. 실제 배포, 커밋과 푸시는 사용자의 요청에 맞춰 수행합니다. 환경별 비밀값은 소스와 로그에 포함하지 않습니다.
- 요청 범위만 수정합니다. 기존 작업을 임의로 포함하거나 되돌리지 않고, 인증과 권한 및 공통 통신 변경은 요청된 범위와 영향을 확인합니다.
- 변경 내용, 검증 결과와 미연동 또는 미구현 동작을 구분해 전달합니다. 기존 데이터와 실제 프로젝트 이력, 공개 범위와 라이선스를 임의로 바꾸지 않습니다.
- 답변, 진행 안내, 커밋 메시지, 문서와 예시에는 가운뎃점 문자(U+00B7)를 쓰지 않습니다. 나열에는 쉼표, 접속사 또는 줄바꿈을 사용합니다.
- 규칙과 긴 예제를 여러 MD에 복제하지 않습니다. 이 지침에 기준을 유지하고, 추가 문서는 실제로 필요한 설계나 결정 기록이 있을 때만 작성합니다.
