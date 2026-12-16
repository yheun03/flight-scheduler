<template>
    <div class="scheduler">
        <a class="skip-link" href="#main">본문으로 건너뛰기</a>
        <aside class="sidebar" aria-label="앱 메뉴">
            <a class="sidebar__brand" href="#main" aria-label="Flight Scheduler 메인" @click="currentPage = 'scheduler'">
                <Plane :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
            </a>
            <span class="sidebar__divider" />
            <button
                class="sidebar__item"
                :class="{ 'sidebar__item--active': currentPage === 'scheduler' }"
                aria-label="운항 스케줄"
                title="운항 스케줄"
                @click="scrollTimeline"
            >
                <CalendarDays :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
            </button>
            <button
                class="sidebar__item"
                :class="{ 'sidebar__item--active': currentPage === 'flights' }"
                aria-label="항공사별 운항 편명"
                title="항공사별 운항 편명"
                @click="currentPage = 'flights'"
            >
                <LayoutGrid :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
            </button>
            <button
                class="sidebar__item"
                aria-label="시나리오와 난이도"
                title="시나리오와 난이도"
                @click="openDialog('levels')"
            >
                <SlidersHorizontal :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
            </button>
            <button
                class="sidebar__item"
                aria-label="데이터 출처와 검증 범위"
                title="데이터 출처와 검증 범위"
                @click="openDialog('sources')"
            >
                <FolderOpen :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
            </button>
            <button
                class="sidebar__item sidebar__item--bottom"
                aria-label="게임 도움말"
                title="게임 도움말"
                @click="openDialog('help')"
            >
                <CircleHelp :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
            </button>
        </aside>

        <div class="scheduler__body" :class="{ 'scheduler__body--planning': currentPage === 'scheduler' }">
            <header class="topbar">
                <AppLogo @click="currentPage = 'scheduler'" />
                <span class="topbar__separator">/</span>
                <span class="topbar__section">
                    {{ currentPage === 'scheduler' ? '운항 계획실' : '항공사별 운항 편명' }}
                </span>
                <div class="topbar__right">
                    <AppThemeSelect />
                </div>
            </header>
            <main v-if="currentPage === 'scheduler'" id="main" tabindex="-1" class="workspace">
                <div class="page-heading">
                    <div>
                        <h1>
                            {{ dataset.airlineName }} 로테이션 시뮬레이터
                        </h1>
                        <p>
                            에어프레미아와 파라타항공의 주간 운항표로 기체 배정을 연습하는 퍼즐입니다. 타임라인은 한국 시각(KST), 카드 출발은 현지 시각입니다.
                        </p>
                    </div>
                </div>

                <div class="scenario-bar">
                    <label class="scenario-bar__select">
                        시나리오
                        <select
                            :value="dataset.id"
                            aria-label="시간표 데이터셋"
                            :disabled="!ready"
                            @change="changeDataset(($event.target as HTMLSelectElement).value)"
                        >
                            <option v-for="d in datasets" :key="d.id" :value="d.id">{{ d.name }}</option>
                        </select>
                    </label>
                    <span v-if="dataset.pending?.length">시각 확인 대기 {{ dataset.pending.length }}편</span>
                </div>

                <button v-if="answerShown && dataset.pending?.length" class="button" @click="openPending">
                    시각 확인 대기 중인 {{ dataset.pending.length }}편 보기
                </button>
                <section class="metrics" aria-label="운영 요약">
                    <article class="metric">
                        <div class="metric__icon"><Check :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" /></div>
                        <div>
                            <span class="metric__label">배정 운항편</span>
                            <strong>
                                {{ result.completed }}
                                <small>/ {{ result.total }}편</small>
                            </strong>
                        </div>
                    </article>
                    <article class="metric">
                        <div class="metric__icon" :class="{ 'metric__icon--error': conflicts.length }">
                            <TriangleAlert :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
                        </div>
                        <div>
                            <span class="metric__label">운영 충돌</span>
                            <strong :class="{ 'text-error': conflicts.length }">
                                {{ conflicts.length }}
                                <small>건</small>
                            </strong>
                        </div>
                    </article>
                    <article class="metric">
                        <div class="metric__icon"><Plane :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" /></div>
                        <div>
                            <span class="metric__label">사용 기체</span>
                            <strong>
                                {{ result.used }}
                                <small>/ {{ dataset.aircraft.length }}대</small>
                            </strong>
                        </div>
                    </article>
                    <article class="metric metric--score">
                        <div class="metric__icon"><ChartNoAxesColumn :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" /></div>
                        <div>
                            <span class="metric__label">운영 점수</span>
                            <strong>
                                {{ result.score }}
                                <small>/ 100</small>
                            </strong>
                        </div>
                    </article>
                </section>

                <nav class="scheduler-tools" aria-label="운항 계획 도구">
                    <button class="button scheduler-tools__flight" :disabled="!selected" @click="selected && inspectFlight(selected.id)">
                        {{ selected?.outbound.number || '편 선택' }} 상세
                    </button>
                    <button class="button" @click="save">
                        <Save :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
                        로컬 저장
                    </button>
                    <button v-if="dataset.pending" class="button" @click="selected?.single && assignedPlane(selected.id) ? requestFerryAfter() : openFerry()">페리 비행 추가</button>
                    <button class="button" :disabled="!undoStack.length" @click="undo">
                        <Undo2 :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
                        되돌리기
                    </button>
                    <button class="button button--primary" @click="showResults">
                        <Check :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
                        운항 검증
                    </button>
                    <details class="scheduler-tools__more" @click="closeToolsAfterAction"><summary class="button">더 보기</summary><div class="actionbar">
                        <div class="actionbar__group">
                            <button class="button" :disabled="!redoStack.length" @click="redo">
                                <Redo2 :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
                                다시 실행
                            </button>
                            <span class="actionbar__divider" />
                            <button
                                class="button button--quiet"
                                :disabled="!assignments.length"
                                @click="commit([])"
                            >
                                <RotateCcw :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
                                전체 배정 해제
                            </button>
                        </div>
                        <div class="actionbar__group">
                            <button class="button" @click="load">
                                <FolderOpen :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
                                로컬 불러오기
                            </button>
                            <button class="button" @click="saveCsv">
                                <Save :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
                                CSV 저장
                            </button>
                            <button class="button" @click="csvInput?.click()">
                                <FolderOpen :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
                                CSV 불러오기
                            </button>
                            <input
                                ref="csvInput"
                                class="sr-only"
                                type="file"
                                accept=".csv,text/csv"
                                @change="loadCsv"
                            >
                            <button v-if="dataset.pending" class="button" @click="openFerry">수동 페리 계획</button>
                            <button v-if="dataset.kind !== 'fiction'" class="button" @click="showAnswer">
                                <LayoutGrid :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
                                정답 보기
                            </button>
                        </div>
                    </div></details>
                </nav>
                <section ref="timelineSection" class="panel timeline-panel" aria-labelledby="timeline-title">
                    <div class="timeline-toolbar">
                        <div>
                            <h2 id="timeline-title">
                                주간 운항 스케줄
                                <span class="week-label">월요일부터 일요일까지</span>
                            </h2>
                        </div>
                        <div
                            class="timeline-status"
                            :class="{
                                'timeline-status--complete': !unassigned.length && !conflicts.length,
                                'timeline-status--warning': unassigned.length || conflicts.length,
                            }"
                        >
                            <span class="timeline-status__dot" />
                            <span>
                                <strong>
                                    {{
                                        !unassigned.length && !conflicts.length
                                            ? '운항 준비 완료'
                                            : '스케줄 조정 필요'
                                    }}
                                </strong>
                                <small>미배정 {{ unassigned.length }}편, 오류 {{ conflicts.length }}건</small>
                            </span>
                        </div>
                    </div>
                    <div class="timeline-hint">
                        <span>
                            <Info :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
                            블록을 기체 행으로 드래그하거나, 선택 후 상세에서 배정하세요. 출발 시각은
                            고정됩니다.
                        </span>
                        <span class="timezone-label">기준 시간 KST (UTC+9)</span>
                    </div>
                    <div v-if="selected && assignedPlane(selected.id)" class="timeline-selection">
                        <div>
                            <strong>{{ selected.outbound.to }}</strong>
                            <span>{{ (airports[selected.outbound.to]?.name || selected.outbound.to) }}</span>
                        </div>
                        <span>
                            <small>편명</small>
                            {{ selected.outbound.number }}{{ selected.single ? '' : ' / ' + selected.inbound.number }}
                        </span>
                        <span>
                            <small>출발</small>
                            {{ selected.outbound.weekday }} {{ selected.outbound.departureLocal }}
                        </span>
                        <span>
                            <small>도착</small>
                            {{ formatTime(selected.arrival) }}
                        </span>
                        <span>
                            <small>배정 기체</small>
                            {{ aircraftLabel(assignedPlane(selected.id)) }}
                        </span>
                        <button v-if="selected.single" class="button" @click="requestFerryAfter">페리 비행 추가</button>
                        <small v-if="selected.single">{{ ferryAfterStatus }}</small>
                    </div>
                    <div
                        ref="timelineScroll"
                        class="timeline-scroll"
                        tabindex="0"
                        aria-label="항공기 주간 운항 타임라인"
                    >
                        <div
                            class="timeline"
                            :style="{ '--timeline-days': days.length }"
                        >
                            <div class="timeline__header">
                                <div class="timeline__corner">
                                    항공기
                                    <small>시나리오 기체 / 배정 현황</small>
                                </div>
                                <div class="timeline__dates">
                                    <div
                                        v-for="day in days"
                                        :key="day.index"
                                        class="timeline__date"
                                        :class="{ 'timeline__date--weekend': day.index % 7 > 4 }"
                                    >
                                        <span>
                                            {{ day.label }}
                                        </span>
                                        <div class="timeline__hours">
                                            <span v-for="hour in ['00', '06', '12', '18']" :key="hour">
                                                {{ hour }}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div
                                v-for="plane in dataset.aircraft"
                                :key="plane.id"
                                class="timeline__row"
                                :class="{
                                    'timeline__row--drop': dragOver === plane.id,
                                    'timeline__row--selected':
                                        selectedId && assignedPlane(selectedId) === plane.id,
                                }"
                                :style="{ minHeight: rowHeight(plane.id) + 'px' }"
                                @dragover.prevent="dragOver = plane.id"
                                @dragleave="dragOver = null"
                                @drop.prevent="drop($event, plane.id)"
                            >
                                <div class="timeline__aircraft">
                                    <span class="timeline__aircraft-icon"><Plane :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" /></span>
                                    <div>
                                        <strong>{{ aircraftLabel(plane.id) }}</strong>
                                        <small>{{ parataFleet[plane.id]?.model ?? plane.model }}</small>
                                        <small>
                                            <span>{{ loadFor(plane.id).count }}개 운항</span>
                                        </small>
                                    </div>
                                    <span
                                        v-if="issuesForPlane(plane.id)"
                                        class="timeline__error"
                                        title="검증 오류 있음"
                                    >
                                        !
                                    </span>
                                </div>
                                <div class="timeline__track">
                                    <span
                                        v-for="m in visibleMaintenance(plane.id)"
                                        :key="m.id"
                                        class="maintenance-block"
                                        :style="position(m)"
                                        :title="`필수 게임 정비 ${formatDate(m.start + m.offset)} ~ ${formatDate(m.end + m.offset)}`"
                                    >
                                        정비
                                    </span>
                                    <span
v-for="f in ferriesByPlane.get(plane.id)"
                                        :key="f.id" class="maintenance-block" :style="position(f)"
                                        :title="f.from + ' → ' + f.to + ' 계획 페리 ' + f.minutes + '분 / ' + number(ferryCost(dataset, f.minutes)) + ' 크레딧'">페리</span>
                                    <AppFlightBlock
                                        v-for="part in planeBlocks(plane.id)"
                                        :key="part.key"
                                        :block="part.block"
                                        :display-start="part.start + part.offset"
                                        :display-end="part.end + part.offset"
                                        :data-rotation-id="part.block.id"
                                        :data-week-offset="part.offset / (rangeEnd - rangeStart)"
                                        compact
                                        :selected="selectedId === part.block.id"
                                        :invalid="hasIssue(part.block.id)"
                                        :style="{
                                            ...position(part),
                                            top: 7 + laneFor(part.key, plane.id) * 38 + 'px',
                                        }"
                                        @select="inspectFlight"
                                        @drag-start="dragId = $event"
                                        @drag-end="endDrag"
                                    />
                                    <span
                                        v-if="
                                            !planeBlocks(plane.id).length &&
                                            !visibleMaintenance(plane.id).length
                                        "
                                        class="timeline__empty"
                                    >
                                        {{ dragId ? '여기에 운항편 배정' : '배정 가능한 시간' }}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="timeline-footer">
                        <div class="legend">
                            <span>
                                <i class="legend__flight" />
                                비행 구간
                            </span>
                            <span>
                                <i class="legend__wait" />
                                현지 대기
                            </span>
                            <span>
                                <i class="legend__ready" />
                                도착 후 준비
                            </span>
                            <span v-if="dataset.maintenance.length">
                                <i class="legend__maintenance" />
                                필수 정비
                            </span>
                            <span>
                                <i class="legend__error">!</i>
                                운영 오류
                            </span>
                        </div>
                        <label v-if="dataset.kind === 'fiction'" class="repeat-toggle">
                            <input v-model="repeat" type="checkbox" @change="persistSession" >
                            주간 반복 검사
                        </label>
                        <span v-else class="timeline-footer__note">
                            일요일 이후 구간은 처음 월요일에 이어 표시합니다.
                        </span>
                    </div>
                </section>

                <dialog ref="inspector" class="modal modal--framed flight-inspector" aria-labelledby="inspector-title" @close="inspecting = false" @keydown.esc.stop="inspector.close()">
                    <template v-if="selected && inspecting">
                        <header class="modal__header">
                            <h2 id="inspector-title">{{ selected.outbound.number }} <small>{{ aircraftLabel(assignedPlane(selected.id)) }}</small></h2>
                            <button class="button button--icon" aria-label="대화상자 닫기" @click="inspector.close()"><X :size="20" aria-hidden="true" /></button>
                        </header>
                        <div class="modal__body">
                            <div v-for="leg in (selected.single ? [selected.outbound] : [selected.outbound, selected.inbound])" :key="leg.id" class="flight-inspector__leg">
                                <strong>{{ (airports[leg.from]?.name || leg.from) }} ({{ leg.from }}) → {{ (airports[leg.to]?.name || leg.to) }} ({{ leg.to }})</strong>
                                <span>출발 {{ formatDate(Date.parse(leg.scheduledDeparture)) }} → 도착 {{ formatDate(Date.parse(leg.scheduledArrival || '')) }} KST</span>
                            </div>
                            <label class="flight-inspector__assign">
                                배정 기체
                                <select aria-label="상세창 배정 기체" :value="assignedPlane(selected.id) || ''" @change="assign(selected.id, ($event.target as HTMLSelectElement).value || null)">
                                    <option value="">미배정 보관함</option>
                                    <option v-for="plane in dataset.aircraft" :key="plane.id" :value="plane.id">{{ aircraftLabel(plane.id) }} {{ parataFleet[plane.id]?.model ?? plane.model }}</option>
                                </select>
                            </label>
                            <div class="flight-inspector__status" :class="{ 'flight-inspector__status--error': selectedConflicts.length }" role="status">
                                <template v-if="selectedConflicts.length">
                                    <strong>이 기체의 운영 충돌 {{ selectedConflicts.length }}건</strong>
                                    <ul><li v-for="(issue, index) in selectedConflicts" :key="index">{{ issueLabel(issue.message) }}</li></ul>
                                    <span>기체 배정을 바꾸거나 연결 공항과 준비 시간을 확인하세요.</span>
                                </template>
                                <span v-else>{{ assignedPlane(selected.id) ? '이 기체의 운영 충돌이 없습니다.' : '기체를 선택하면 주간 스케줄에 등록됩니다.' }}</span>
                            </div>
                            <section v-if="selected.single && assignedPlane(selected.id)">
                                <strong>같은 기체의 다음 편</strong>
                                <p v-if="nextLeg">{{ nextLeg.outbound.number }} {{ nextLeg.outbound.from }} → {{ nextLeg.outbound.to }} {{ formatDate(nextLeg.start) }} KST</p>
                                <p v-else>아직 배정된 다음 편이 없습니다.</p>
                                <p v-if="outgoingFerry">{{ outgoingFerry.from }} → {{ outgoingFerry.to }} 페리 / {{ outgoingFerry.minutes }}분 / {{ number(ferryCost(dataset, outgoingFerry.minutes)) }} 크레딧</p>
                                <p v-else-if="nextLeg">{{ nextLeg.outbound.from === selected.inbound.to ? '같은 공항에서 이어지는 운항입니다.' : '페리 자동 연결 불가. 준비 시간과 기존 일정을 확인하세요.' }}</p>
                            </section>
                        </div>
                        <footer class="modal__footer">
                            <button
                                v-if="selected.single && assignedPlane(selected.id) && (!nextLeg || outgoingFerry)" class="button button--primary"
                                :disabled="outgoingFerry?.active || (!nextLeg && !!ferryAfterStatus)" @click="requestFerryAfter">
                                {{ outgoingFerry?.active ? '페리 연결됨' : nextLeg ? '페리 추가' : ferryAfterStatus ? '다음 편 배정 대기 중' : '다음 편 배정 시 페리 연결' }}
                            </button>
                            <button class="button" @click="inspector.close()">닫기</button>
                        </footer>
                    </template>
                </dialog>
                <button class="button button--primary rotation-picker__trigger" aria-haspopup="dialog" @click="openPicker">
                    <Package :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" /> 운항 카드 선택
                </button>
                <component
                    :is="docked ? 'aside' : 'dialog'"
                    ref="picker"
                    class="rotation-picker"
                    :class="{ 'rotation-picker--dragging': pickerDragging && !docked }"
                    aria-labelledby="picker-title"
                    @close="pickerVisible = !!pickerDialog?.open"
                    @click.self="closePicker"
                >
                    <div class="rotation-picker__body">
                        <header class="panel-heading modal__header">
                            <h2 id="picker-title">운항 카드 선택</h2>
                            <span aria-live="polite">{{ pickerBlocks.length }}개</span>
                            <button v-if="!docked" class="button" @click="closePicker">닫기</button>
                        </header>
                        <div class="rotation-picker__content">
                            <p class="rotation-picker__hint">기체 행으로 끌어 놓거나 카드를 선택해 아래에서 기체를 지정하세요.</p>
                            <p v-if="!docked && notice" class="rotation-picker__hint" aria-live="polite">{{ notice }}</p>
                            <div class="rotation-picker__filters">
                                <input v-model.trim="pickerQuery" type="search" placeholder="편명, 공항 또는 배정 기체 검색" aria-label="운항 카드 검색" :autofocus="!docked" >
                                <select v-model="pickerStatus" aria-label="배정 상태">
                                    <option value="pending">미배정</option>
                                    <option value="assigned">배정 완료</option>
                                    <option value="all">전체</option>
                                </select>
                            </div>
                            <div class="rotation-picker__list">
                                <details v-if="dataset.pending?.length && pickerStatus !== 'assigned'" ref="pendingList">
                                    <summary>예정 시각 확인 대기 {{ dataset.pending.length }}편</summary>
                                    <p v-for="f in pendingMatches" :key="f.id" class="rotation-picker__card">
                                        <strong>{{ f.number }} {{ f.from }} → {{ f.to }}</strong>
                                        <small>{{ f.departureDate }} {{ f.departureLocal || '출발 미확인' }} / {{ f.arrivalLocal || '도착 미확인' }}</small>
                                    </p>
                                </details>
                                <button
                                    v-for="block in pickerBlocks" :key="block.id" class="rotation-picker__card" draggable="true"
                                    :aria-pressed="selectedId === block.id" @dragstart="startPickerDrag($event, block.id)"
                                    @dragend="endDrag" @click="selectBlock(block.id)">
                                    <strong>{{ block.outbound.from }} → {{ block.outbound.to }}</strong>
                                    <span>{{ block.outbound.weekday }} {{ block.outbound.departureLocal }}</span>
                                    <small>{{ block.outbound.number }}{{ block.single ? '' : ' / ' + block.inbound.number }}</small>
                                    <small>{{ aircraftLabel(assignedPlane(block.id)) || '미배정' }}</small>
                                </button>
                                <p v-if="!pickerBlocks.length">조건에 맞는 운항 카드가 없습니다.</p>
                            </div>
                        </div>
                        <footer v-if="selected && pickerBlocks.some((block) => block.id === selectedId)" class="rotation-picker__selection">
                            <strong>{{ selected.outbound.number }}{{ selected.single ? '' : ' / ' + selected.inbound.number }}</strong>
                            <span>{{ selected.outbound.weekday }} {{ selected.outbound.departureLocal }} {{ selected.outbound.from }} → {{ selected.outbound.to }}</span>
                            <label>배정 기체
                                <select aria-label="검색 패널 배정 기체" :value="assignedPlane(selected.id) || ''" @change="assignFromPicker(selected.id, $event)">
                                    <option value="">미배정</option>
                                    <option v-for="plane in dataset.aircraft" :key="plane.id" :value="plane.id">{{ aircraftLabel(plane.id) }} {{ parataFleet[plane.id]?.model ?? plane.model }}</option>
                                </select>
                            </label>
                            <button v-if="selected.single && assignedPlane(selected.id)" class="button" @click="requestFerryAfter">
                                다음 편 페리 연결
                            </button>
                            <small v-if="selected.single && assignedPlane(selected.id)">{{ ferryAfterStatus }}</small>
                        </footer>
                    </div>
                </component>
                <div class="workspace__lower">
                    <section
                        class="panel tray"
                        :class="{ 'tray--drop': dragOver === 'tray' }"
                        aria-labelledby="tray-title"
                        @dragover.prevent="dragOver = 'tray'"
                        @dragleave="dragOver = null"
                        @drop.prevent="drop($event, null)"
                    >
                        <div class="panel-heading">
                            <div>
                                <h2 id="tray-title">
                                    <Package :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
                                    미배정 운항편
                                    <span class="count-badge">{{ unassigned.length }}</span>
                                </h2>
                                <p>운항편을 확인하고 기체를 선택하면 주간 스케줄에 바로 등록됩니다.</p>
                            </div>
                            <label class="tray__filter">
                                <span class="sr-only">출발 공항 필터</span>
                                <select v-model="airportFilter">
                                    <option value="all">모든 출발 공항</option>
                                    <option value="ICN">인천 ICN</option>
                                    <option value="GMP">김포 GMP</option>
                                </select>
                            </label>
                        </div>
                        <div class="tray__grid">
                            <div
                                v-for="block in trayPageBlocks"
                                :key="block.id"
                                class="tray__item"
                            >
                                <AppFlightBlock
                                    :block="block"
                                    :selected="selectedId === block.id"
                                    @select="inspectFlight"
                                    @drag-start="dragId = $event"
                                    @drag-end="endDrag"
                                />
                                <label class="tray__assign">
                                    <span>주간 스케줄에 등록</span>
                                    <select
                                        aria-label="배정할 기체 선택"
                                        @change="assign(block.id, ($event.target as HTMLSelectElement).value || null)"
                                    >
                                        <option value="" selected disabled>기체 선택</option>
                                        <option
                                            v-for="plane in dataset.aircraft"
                                            :key="plane.id"
                                            :value="plane.id"
                                        >
                                            {{ aircraftLabel(plane.id) }}
                                        </option>
                                    </select>
                                </label>
                            </div>
                            <div v-if="!filteredUnassigned.length" class="empty-state">
                                <component :is="unassigned.length ? Package : Check" :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
                                <strong>
                                    {{
                                        unassigned.length
                                            ? '이 공항의 미배정편이 없습니다.'
                                            : '모든 운항편을 배정했습니다.'
                                    }}
                                </strong>
                                <span>배정된 블록을 이곳으로 옮기면 배정이 해제됩니다.</span>
                            </div>
                        </div>
                        <nav v-if="trayPageCount > 1" class="tray__pagination" aria-label="미배정 카드 페이지">
                            <button class="button" :disabled="trayPage === 1" @click="trayPage--">이전</button>
                            <span>{{ trayPage }} / {{ trayPageCount }}</span>
                            <button class="button" :disabled="trayPage === trayPageCount" @click="trayPage++">다음</button>
                        </nav>
                    </section>
                    <section class="panel detail" aria-labelledby="detail-title">
                        <div class="panel-heading">
                            <h2 id="detail-title">운항편 상세</h2>
                            <span class="badge badge--neutral">예정 시각 고정</span>
                        </div>
                        <template v-if="selected">
                            <div class="detail__route">
                                <span>
                                    <small>{{ (airports[selected.outbound.from]?.name || selected.outbound.from) }}</small>
                                    {{ selected.outbound.from }}
                                </span>
                                <div>
                                    <Plane :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
                                    <small>{{ selected.single ? '편도' : '왕복' }}</small>
                                </div>
                                <span>
                                    <small>{{ (airports[selected.outbound.to]?.name || selected.outbound.to) }}</small>
                                    {{ selected.outbound.to }}
                                </span>
                            </div>
                            <div class="detail__legs">
                                <div
                                    v-for="(flight, i) in (selected.single ? [selected.outbound] : [selected.outbound, selected.inbound])"
                                    :key="flight.id"
                                >
                                    <span class="detail__leg-number">
                                        {{ selected.single ? '편도' : i ? '복편' : '왕편' }}
                                        <strong>{{ flight.number }}</strong>
                                    </span>
                                    <strong>
                                        {{ flight.departureLocal }} — {{ flight.arrivalLocal }}
                                        <small v-if="flight.arrivalDate !== selected.outbound.departureDate">
                                            +{{
                                                Math.round(
                                                    (Date.parse(flight.arrivalDate) -
                                                        Date.parse(selected.outbound.departureDate)) /
                                                        86400000,
                                                )
                                            }}일
                                        </small>
                                    </strong>
                                    <span>
                                        {{ flight.from }} → {{ flight.to }} / {{ flight.weekday }}요일
                                    </span>
                                    <small>
                                        현지 {{ flight.departureTimeZone }} / {{ flight.arrivalTimeZone }}
                                    </small>
                                    <small>
                                        KST {{ formatTime(Date.parse(flight.scheduledDeparture)) }} →
                                        {{ formatTime(Date.parse(flight.scheduledArrival || '')) }}
                                    </small>
                                </div>
                            </div>
                            <div class="detail__facts">
                                <span>
                                    순수 비행
                                    <strong>{{ selected.hours.toFixed(2) }}시간</strong>
                                </span>
                                <span v-if="!selected.single">
                                    현지 대기
                                    <strong>
                                        {{ Math.round((selected.inStart - selected.outEnd) / MINUTE) }}분
                                    </strong>
                                </span>
                                <span>
                                    도착 후 준비
                                    <strong>{{ selected.turnaroundMinutes }}분</strong>
                                </span>
                                <span>
                                    사이클
                                    <strong>{{ selected.cycles }}회</strong>
                                </span>
                            </div>
                            <label class="detail__assign">
                                배정 기체
                                <select
                                    :value="assignedPlane(selected.id)"
                                    aria-label="선택한 운항편 배정 기체"
                                    @change="assign(selected.id, ($event.target as HTMLSelectElement).value || null)"
                                >
                                    <option value="">미배정 보관함</option>
                                    <option
                                        v-for="plane in dataset.aircraft"
                                        :key="plane.id"
                                        :value="plane.id"
                                    >
                                        {{ aircraftLabel(plane.id) }}
                                    </option>
                                </select>
                            </label>
                            <button
                                class="text-button"
                                :disabled="!assignedPlane(selected.id)"
                                @click="focusSelectedBlock()"
                            >
                                타임라인에서 배정 위치 보기
                            </button>
                        </template>
                        <div v-else class="empty-state">
                            <Plane :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
                            <strong>운항편을 선택하세요.</strong>
                            <span>타임라인과 보관함에서 상세를 볼 수 있습니다.</span>
                        </div>
                    </section>
                    <section class="panel validation" aria-labelledby="validation-title">
                        <div class="panel-heading">
                            <h2 id="validation-title">
                                <Flag :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
                                운항 체크리스트
                                <span class="count-badge">{{ result.issues.length }}</span>
                            </h2>
                            <button class="text-button" @click="showResults">결과 확인</button>
                            <p>필수편 전체 배정, 검증 오류 0건, 80점 이상이면 클리어</p>
                        </div>
                        <ul v-if="result.issues.length" class="issue-list">
                            <li v-for="(issue, i) in checklistIssues" :key="`${issue.code}-${i}`">
                                <component :is="issue.code === 'unassigned' ? Package : TriangleAlert" :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
                                <button
                                    v-if="issue.blockId"
                                    @click="inspectFlight(issue.blockId)"
                                >
                                    {{ issueLabel(issue.message) }}
                                </button>
                                <span v-else>{{ issueLabel(issue.message) }}</span>
                                <span class="issue-list__tag">
                                    {{ issue.code === 'unassigned' ? '배정 대기' : '수정 필요' }}
                                </span>
                            </li>
                        </ul>
                        <div v-else class="validation__success">
                            <Check :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
                            모든 필수 검사를 통과했습니다. 운영 결과를 확인하세요.
                        </div>
                    </section>
                </div>
                <details class="scheduler-guide">
                    <summary>운항편 배정 방법과 시간 기준</summary>
                    <h2>운항 카드는 어떻게 배정하나요?</h2>
                    <p>편명이나 공항을 검색한 뒤 카드를 기체 행으로 끌어 놓으세요. 키보드나 터치로는 카드를 선택하고 ‘배정 기체’ 목록에서 기체를 고르면 됩니다.</p>
                    <h2>카드와 시간표의 시각이 왜 다른가요?</h2>
                    <p>카드는 출발 공항의 현지 시각을 표시합니다. 타임라인에서는 모든 항공편을 한국 시각(KST)으로 비교할 수 있습니다.</p>
                    <h2>실제 항공편을 예약할 수 있나요?</h2>
                    <p>이 퍼즐은 {{ scheduleSnapshot.weekLabel }} 시간표를 이용한 연습용 시뮬레이터입니다. 실시간 운항 조회와 예약은 지원하지 않습니다.</p>
                </details>
                <footer class="workspace-footer">
                    <AppLogo class="app-logo--footer" />
                    <span>기체 배정은 게임용 계획이며 실제 운항 이력이 아닙니다.</span>
                    <button class="text-button" @click="newPlay">새 플레이 시작</button>
                </footer>
                <div v-if="notice" class="notice" role="status">
                    <Info :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
                    {{ notice }}
                    <button aria-label="안내 닫기" @click="notice = ''"><X :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" /></button>
                </div>
                <div v-if="storageError" class="storage-error" role="alert">
                    <span>{{ storageError }}</span>
                    <button class="button" @click="clearSave">저장 데이터 초기화</button>
                    <button class="button" @click="storageError = ''">닫기</button>
                </div>
            </main>
            <main
                v-else
                id="main" tabindex="-1"
                class="workspace flight-catalog"
                :class="`flight-catalog--${selectedAirline.theme}`"
            >
                <div class="page-heading">
                    <div>
                        <h1>항공사별 주간 운항 노선</h1>
                        <p>편명별 운항 요일과 현지 시각을 확인하세요.</p>
                    </div>
                </div>
                <div class="flight-catalog__toolbar">
                    <div class="flight-catalog__airlines" role="group" aria-label="항공사 선택">
                        <button
                            v-for="airline in airlineSchedules"
                            :key="airline.id"
                            class="button"
                            :class="{ 'button--primary': selectedAirlineId === airline.id }"
                            :aria-pressed="selectedAirlineId === airline.id"
                            @click="selectedAirlineId = airline.id; departureGroupFilter = 'all'"
                        >
                            <span class="flight-catalog__logo">
                                <img v-if="airline.logo" :src="airline.logo" alt="" >
                                <template v-else>{{ airline.code }}</template>
                            </span>
                            <span>
                                {{ airline.name }}
                                <small>{{ airline.code }}</small>
                            </span>
                        </button>
                    </div>
                    <label>
                        <span class="sr-only">출발 공항</span>
                        <select v-model="departureGroupFilter">
                            <option value="all">모든 출발 공항</option>
                            <option v-for="[code, name] in originOptions" :key="code" :value="code">
                                {{ name }} ({{ code }})
                            </option>
                        </select>
                    </label>
                </div>
                <section class="panel flight-catalog__panel">
                    <div class="panel-heading">
                        <div>
                            <h2>{{ selectedAirline.name }} 정규 노선</h2>
                            <p>편도 {{ visibleRoutes.length }}개 노선 / 노선을 열면 편명별 운항 요일과 현지 예정 시각을 볼 수 있습니다.</p>
                        </div>
                    </div>
                    <details v-for="route in visibleRoutes" :key="selectedAirline.code + route.key" class="flight-catalog__route">
                        <summary>
                            <strong>{{ route.origin }} ({{ route.from }}) → {{ route.destination }} ({{ route.to }})</strong>
                            <span>{{ route.pattern }}</span>
                        </summary>
                        <div v-if="route.flights.length" class="flight-catalog__table-wrap" tabindex="0" role="region" :aria-label="`${route.origin}에서 ${route.destination} 운항 편명과 예정 시각`">
                            <table class="flight-catalog__table">
                                <thead><tr><th>편명</th><th>운항 요일</th><th>현지 예정 시각</th></tr></thead>
                                <tbody>
                                    <tr v-for="flight in route.flights" :key="[flight.flight_number, flight.departure_time_local, flight.days].join('-')">
                                        <td><strong>{{ flight.flight_number }}</strong></td>
                                        <td>{{ flight.complete === false ? '확인 요일 ' + [...flight.days].join(', ') : dayLabel(flight.days) }}</td>
                                        <td>{{ flight.departure_time_local || '미확인' }} → {{ flight.arrival_time_local || '미확인' }}{{ flight.arrivalOffset ? ' (' + (flight.arrivalOffset > 0 ? '+' : '') + flight.arrivalOffset + '일)' : '' }}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        <p v-else>등록된 운항편이 없습니다.</p>
                    </details>
                </section>
            </main>
        </div>
        <dialog ref="ferryDialog" class="modal modal--framed ferry-planner" aria-labelledby="ferry-heading">
            <header class="modal__header"><h2 id="ferry-heading">페리 비행 추가</h2><button class="button" @click="ferryDialog.close()">닫기</button></header>
            <div class="modal__body ferry-planner__form">
                <label>이동할 기체<select v-model="ferryPlane" @change="resetFerryOrigin">
                    <option v-for="plane in dataset.aircraft" :key="plane.id" :value="plane.id">{{ aircraftLabel(plane.id) }} {{ parataFleet[plane.id]?.model ?? plane.model }}</option>
                </select></label>
                <label>이동 전 위치<select v-model="ferryAnchor" @change="resetFerryDestination">
                    <option value="">주간 시작 위치 ({{ ferryBase }})</option>
                    <option v-for="leg in ferryLegs" :key="leg.id" :value="leg.id">{{ leg.outbound.number }} 도착 후 / {{ leg.inbound.to }} / {{ formatDate(leg.arrival) }}</option>
                </select></label>
                <p v-if="ferryOriginLeg" class="ferry-planner__anchor">{{ ferryOriginLeg.outbound.number }} 도착 후 / {{ ferryOriginLeg.inbound.to }} / {{ formatDate(ferryOriginLeg.arrival) }} KST</p>
                <label>이동할 공항<select v-model="ferryTo" :aria-invalid="!!ferryWarning" :aria-describedby="ferryWarning ? 'ferry-warning' : undefined">
                    <option value="" disabled>공항 선택</option>
                    <option v-for="code in ferryAirports.filter((code) => code !== ferryOrigin)" :key="code" :value="code">{{ (airports[code]?.name || code) }} ({{ code }})</option>
                </select></label>
                <template v-if="ferryPreview">
                    <strong>{{ ferryOrigin }} → {{ ferryTo }} / 예상 {{ ferryPreview.minutes }}분</strong>
                    <span>출발 {{ formatDate(ferryPreview.start) }} → 도착 {{ formatDate(ferryPreview.arrival) }} (KST)</span>
                    <span>다음 운항 가능 {{ formatDate(ferryPreview.end) }} / 예상 비용 {{ number(ferryCost(dataset, ferryPreview.minutes)) }} 크레딧</span>
                    <small>게임 기준 연료비와 시간별 정비 적립금, 이착륙 1회 적립금을 합산합니다.</small>
                </template>
                <p v-if="ferryWarning" id="ferry-warning" role="status">{{ ferryWarning }}</p>
                <div v-for="f in ferryOptions.filter((item) => item.manual && item.aircraftId === ferryPlane)" :key="f.id">
                    {{ f.from }} → {{ f.to }} / {{ formatDate(f.start) }}
                    <button class="button" @click="commit(assignments.filter((a) => a.rotationId !== f.id))">삭제</button>
                </div>
            </div>
            <footer class="modal__footer">
                <button class="button button--primary" :disabled="!ferryPreview || !!ferryWarning" @click="addManualFerry">타임라인에 추가</button>
            </footer>
        </dialog>
        <dialog ref="dialog" class="modal modal--framed" aria-labelledby="modal-title" @click="closeOnBackdrop" @cancel="saveGuidePreference" @close="saveGuidePreference">
            <div class="modal__header">
                <div>
                    <h2 id="modal-title">
                        {{
                            {
                                results: '운영 결과 리포트',
                                sources: '데이터 출처와 검증 범위',
                                levels: '운영 시나리오',
                                help: '플레이 가이드',
                            }[dialogType]
                        }}
                    </h2>
                </div>
                <button class="button button--icon" aria-label="대화상자 닫기" @click="closeDialog">
                    <X :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
                </button>
            </div>
            <div class="modal__body">
                <template v-if="dialogType === 'results'">
                    <div ref="resultCard" class="result-card">
                        <h3 class="result-card__heading">{{ dataset.airlineName }} 운영 결과 / {{ scheduleSnapshot.weekLabel }}</h3>
                        <div class="result-hero" :class="{ 'result-hero--clear': result.cleared }">
                            <span class="result-hero__icon">
                                <component :is="result.cleared ? Check : ChartNoAxesColumn" :size="20" :stroke-width="1.75" aria-hidden="true" focusable="false" />
                            </span>
                            <div>
                                <h3>
                                    {{ result.cleared ? '빈틈없는 운항을 완성했습니다!' : '더 나은 운항을 향해' }}
                                </h3>
                                <p>
                                    {{ result.completed }}/{{ result.total }} 필수 운항편 배정 / 운영 충돌
                                    {{ conflicts.length }}건
                                </p>
                            </div>
                            <strong>
                                {{ result.score }}
                                <small>/ 100</small>
                            </strong>
                        </div>
                        <div class="score-breakdown">
                            <div
                                v-for="(label, i) in [
                                    '과제 완료',
                                    '준비 시간과 지연 대응 여유',
                                    '운항과 사이클 부담 분산',
                                    '게임용 비용 효율',
                                ]"
                                :key="label"
                            >
                                <span>
                                    {{ label }}
                                    <small>
                                        {{
                                            [
                                                '필수 운항편 배정 비율',
                                                '현지 준비와 다음 편까지의 추가 여유',
                                                `초기 운항량을 포함한 ${dataset.aircraft.length}대의 편차`,
                                                '전체 필수 운항 비용과 사용 기체 수',
                                            ][i]
                                        }}
                                    </small>
                                </span>
                                <div class="score-breakdown__bar" role="progressbar" :aria-label="label" aria-valuemin="0" :aria-valuenow="result.parts[i]" :aria-valuemax="[40, 25, 20, 15][i]">
                                    <i :style="{ width: `${(result.parts[i] || 0) / ([40, 25, 20, 15][i] || 1) * 100}%` }" />
                                </div>
                                <strong>{{ result.parts[i] }} / {{ [40, 25, 20, 15][i] }}</strong>
                            </div>
                        </div>
                        <div class="result-cost">
                            <h3>
                                게임용 비용 명세
                                <span>단위: 크레딧</span>
                            </h3>
                            <p>필수 시간표와 추가한 페리의 비용을 포함합니다. 필수편을 미배정해도 기본 운항 비용은 줄지 않습니다.</p>
                            <dl>
                                <div>
                                    <dt>운항 연료 / 비행 시간 × {{ dataset.rules.fuelPerHour }}</dt>
                                    <dd>{{ number(result.fuel) }}</dd>
                                </div>
                                <div>
                                    <dt>
                                        정비 적립 / 시간 × {{ dataset.rules.reservePerHour }} + 사이클 ×
                                        {{ dataset.rules.reservePerCycle }}
                                    </dt>
                                    <dd>{{ number(result.maintenanceReserve) }}</dd>
                                </div>
                                <div>
                                    <dt>
                                        필수 정비 / {{ dataset.maintenance.length }}개 ×
                                        {{ dataset.rules.maintenanceCost }}
                                    </dt>
                                    <dd>{{ number(result.mandatoryMaintenance) }}</dd>
                                </div>
                                <div>
                                    <dt>기체 가동 / {{ result.used }}대 × {{ dataset.rules.activationCost }}</dt>
                                    <dd>{{ number(result.activation) }}</dd>
                                </div>
                                <div class="result-cost__total">
                                    <dt>예상 운영 비용</dt>
                                    <dd>{{ number(result.totalCost) }}</dd>
                                </div>
                            </dl>
                            <small>
                                실제 항공사 연료비나 수리비가 아닌 게임용 수치입니다. 대기와 준비 시간은 비행 시간에서
                                제외합니다.
                            </small>
                        </div>
                    </div>
                    <div class="result-actions">
                        <button class="button" :disabled="!resultImageUrl" @click="downloadResult">PNG 저장</button>
                        <button v-if="canShareResult" class="button button--primary" @click="shareResult">이미지 공유</button>
                        <button v-if="resultImageError" class="button" @click="prepareResultImage">다시 준비</button>
                    </div>
                    <p v-if="!resultImageUrl || resultImageError" class="result-actions__status" role="status">{{ resultImageError || '이미지 준비 중' }}</p>
                    <details class="score-formula">
                        <summary>점수 계산 근거와 제한 보기</summary>
                        <p>
                            배정 비율 r = 필수 배정편 / 전체 필수편. 완료 = 40r. 여유 = 25 × 평균 여유율 / (1 +
                            미배정 이외 오류 수). 편도편은 현지 대기 여유를 제외하며, 여유율은 현지 최소 준비 {{ dataset.rules.destinationMinimumMinutes }}분을 뺀 여유와 기체별 다음 편까지의
                            준비 후 여유를 각각 {{ dataset.rules.reserveMinutes }}분으로 나누어 0~1로 제한합니다.
                        </p>
                        <p>
                            분산 = 20 × max(0, 1 − (시간 상대 평균절대편차 + 사이클 상대 평균절대편차) / 4). 비용
                            = 15 × (1 − 사용 기체 / {{ dataset.aircraft.length }} × 0.15). 항목별 소수 첫째 자리 반올림 후 합계를 정수로
                            표시합니다. 미배정으로 다른 항목의 점수를 올릴 수 없도록 완료 이외 항목은 필수편 전체
                            배정 후에만 지급합니다.
                        </p>
                        <p>
                            기체별 초기 시간을 포함해 {{ dataset.rules.maxHours }}시간,
                            {{ dataset.rules.maxCycles }}사이클 이내. 현지 최소 준비
                            {{ dataset.rules.destinationMinimumMinutes }}분, 도착 후 준비
                            {{ dataset.rules.turnaroundMinutes }}분. 정비는 고정 필수 블록이며 제거할 수 없습니다.
                            일회성 모드의 인접 경계는 직전 주 준비 완료 월요일 00:00, 시나리오별 주간 종료 경계를 가정한 게임 조건입니다.
                        </p>
                        <p v-for="planeLoad in result.loads" :key="planeLoad.id">
                            {{ planeLoad.id }}: {{ planeLoad.hours.toFixed(2) }}시간 / {{ planeLoad.cycles }}사이클 /
                            {{ planeLoad.count }}편
                        </p>
                    </details>
                    <p class="modal__note">
                        {{
                            result.cleared
                                ? '이 플레이의 클리어는 한 번만 기록됩니다. 결과 재열기와 새로고침으로 중복 증가하지 않습니다.'
                                : '모든 필수편을 배정하고 오류를 해결해 보세요. 목록의 오류를 누르면 해당 블록을 확인할 수 있습니다.'
                        }}
                    </p>
                </template>
                <template v-if="dialogType === 'sources'">
                    <p class="modal__intro">{{ scheduleSnapshot.verificationNote }}</p>
                    <article v-for="source in sources" :key="source.id" class="source-card">
                        <span class="badge badge--neutral">{{ source.status }}</span>
                        <h3><a :href="source.sourceUrl" target="_blank" rel="noreferrer">{{ source.title }}</a></h3>
                        <p>{{ source.note }}</p>
                    </article>
                </template>
                <template v-if="dialogType === 'levels'">
                    <p class="modal__intro">
                        항공사를 선택하고 주간 운항 계획을 완성하세요.
                    </p>
                    <div class="level-list">
                        <article
                            v-for="level in levels"
                            :key="level.name"
                            :class="{ 'level-list__active': level.datasetId === dataset.id }"
                            @click="selectLevel(level)"
                        >
                            <span class="level-list__difficulty">{{ level.difficulty }}</span>
                            <div>
                                <img :src="level.logo" alt="" width="68" height="24" style="object-fit: contain" >
                                <h3>{{ level.name }}</h3>
                                <p>{{ level.note }}</p>
                                <p>{{ fleetInfo[level.name] }}</p>
                            </div>
                            <span class="badge" :class="{ 'badge--neutral': !level.datasetId }">
                                {{ level.datasetId ? (level.datasetId === dataset.id ? '선택됨' : '플레이') : '미출시' }}
                            </span>
                        </article>
                    </div>
                    <p class="modal__note">
                        게임 배정 대수와 운항 한도는 시나리오별 설정입니다.
                    </p>
                </template>
                <template v-if="dialogType === 'help'">
                    <p class="modal__intro">운항 시간표는 {{ scheduleDateLabel }} 기준으로 맞췄습니다.</p>
                    <ol class="help-list">
                        <li>
                            <strong>운항편을 선택하세요.</strong>
                            <p>보관함이나 타임라인에서 운항편을 클릭하세요. 키보드로는 <span class="modal__phrase">Tab 키</span>로 이동한 뒤 <span class="modal__phrase">Enter 키</span>로 선택할 수 있습니다.</p>
                        </li>
                        <li>
                            <strong>기체를 배정하세요.</strong>
                            <p>상세창에서 기체를 선택하거나, 운항편 블록을 기체 행으로 끌어 놓으세요. 예정 시각은 바뀌지 않으며, 편도편마다 기체를 배정합니다.</p>
                            <p>일요일 이후로 이어지는 구간은 처음 월요일 칸에 표시합니다. 두 구간은 같은 운항편이며, 실제 날짜와 배정은 그대로 유지됩니다.</p>
                        </li>
                        <li>
                            <strong>공항과 준비 시간을 확인하세요.</strong>
                            <p><span class="modal__phrase">김포(GMP)</span>와 <span class="modal__phrase">인천(ICN)</span>은 다른 공항입니다. 도착 후 준비 시간은 <span class="modal__phrase">{{ dataset.rules.turnaroundMinutes }}분</span>, 현지 최소 준비 시간은 <span class="modal__phrase">{{ dataset.rules.destinationMinimumMinutes }}분</span>입니다.</p>
                            <p>이 시간은 게임 규칙입니다. 이착륙 한 번을 <span class="modal__phrase">1사이클</span>로 계산하며, 왕복은 <span class="modal__phrase">2사이클</span>입니다.</p>
                        </li>
                        <li>
                            <strong>검증하고 운항을 완성하세요.</strong>
                            <p>체크리스트에서 충돌 항목을 눌러 수정한 뒤 운항 검증을 실행하세요. <span class="modal__phrase">모든 필수편 배정</span>, <span class="modal__phrase">충돌 0건</span>, <span class="modal__phrase">80점 이상</span>이면 클리어입니다.</p>
                        </li>
                        <li>
                            <strong>진행 상황을 저장하세요.</strong>
                            <p>로컬 저장을 누르면 이 브라우저에 운항 계획이 저장됩니다. 다른 기기로 옮기려면 <span class="modal__phrase">CSV 파일</span>로 저장하고 불러오세요.</p>
                            <p>배정 변경은 한 번씩 되돌릴 수 있습니다. 되돌리기는 <span class="modal__phrase">Ctrl 또는 ⌘ + Z</span>, 다시 실행은 <span class="modal__phrase">Ctrl 또는 ⌘ + Shift + Z</span>입니다. 새로고침해도 현재 탭의 진행은 복원됩니다.</p>
                        </li>
                    </ol>
                    <p class="modal__note">
                        아이콘 출처:
                        <a href="https://lucide.dev" target="_blank" rel="noreferrer">Lucide Icons</a>.
                        Lucide Contributors의 ISC 라이선스와 Feather에서 유래한 일부 아이콘의 MIT 라이선스가 적용됩니다.
                        <a :href="`${appBase}licenses/lucide.txt`" target="_blank" rel="noreferrer">라이선스 전문</a>
                    </p>
                </template>
            </div>
            <div class="modal__footer">
                <label v-if="dialogType === 'help'" class="modal__hide-guide">
                    <input v-model="hideGuide" type="checkbox" >
                    <span>30일 동안 보지 않기</span>
                </label>
                <button class="button button--primary" @click="closeDialog">
                    {{ dialogType === 'results' ? '운항 계획 계속하기' : '확인' }}
                </button>
            </div>
        </dialog>
    </div>
</template>

<script setup lang="ts">
import type { Assignment, Block, Ferry } from '~/types/scheduler';
import { toBlob } from 'html-to-image';
import {
    Plane, LayoutGrid, CalendarDays, Undo2, Redo2, Save, FolderOpen, Check,
    TriangleAlert, Package, ChartNoAxesColumn, Info, X, RotateCcw,
    Flag, SlidersHorizontal, CircleHelp,
} from 'lucide-vue-next';
import { aircraftLabel, parataFleet, airports, sources, scheduleSnapshot } from '~/data/schedules';
import weeklyAnswers from '~/data/weekly-answers.json';
import { dayLabel, getRouteCatalog } from '~/data/weeklyNetwork';
import {
    evaluate,
    getBlocks,
    manualFerry, ferryCost, ferryConnections,
    makeSave,
    parseSave,
    recordClear,
    SAVE_KEY,
    PROGRESS_KEY,
    MINUTE,
    HOUR,
} from '~/utils/game';

const appBase = useRuntimeConfig().app.baseURL;
const scheduleDateLabel = new Intl.DateTimeFormat('ko-KR', {
    dateStyle: 'long', timeZone: 'Asia/Seoul',
}).format(Date.parse(`${scheduleSnapshot.checkedAt}T00:00:00+09:00`));

const { datasets, airlineSchedules } = useScenarios();
const defaultDataset = datasets[0];
if (!defaultDataset) throw new Error('사용 가능한 시간표가 없습니다.');
const dataset = shallowRef(defaultDataset);
const currentPage = ref('scheduler');
const ready = ref(false);
const selectedAirlineId = ref('airpremia');
const departureGroupFilter = ref('all');
const assignments = shallowRef<Assignment[]>([]);
const repeat = ref(false);
const playId = ref('');
const undoStack = ref<Assignment[][]>([]);
const redoStack = ref<Assignment[][]>([]);
const selectedId = ref<string | null>(null);
const airportFilter = ref('all');
const dragId = ref<string | null>(null);
const pickerDragging = ref(false);
const dragOver = ref<string | null>(null);
const notice = ref('');
const storageError = ref('');
const dialog = ref<HTMLDialogElement>(null!);
const dialogType = ref('results');
const timelineSection = ref<HTMLElement>(null!);
const timelineScroll = ref<HTMLElement>(null!);
const csvInput = ref<HTMLInputElement>(null!);
let noticeTimer: ReturnType<typeof setTimeout>;
const fleetInfo: Record<string, string> = {
    '파라타항공': '등록기호 6대 / A330-200 3대, A320-200 3대 / 배정은 게임용입니다.',
    '에어프레미아': '게임 배정 기체 9대 / B787-9',
};
const levels = ['YP', 'WE'].map((code) => {
    const scenario = datasets.find((item) => item.airlineCode === code && item.kind === 'weekly');
    const airline = airlineSchedules.find((item) => item.code === code);
    return {
        name: airline!.name, logo: airline!.logo, datasetId: scenario!.id,
        difficulty: scenario!.difficulty.split(' ')[0],
        note: `수록 편명 ${new Set(scenario!.flights.map((flight) => flight.number)).size}개 / 주간 ${scenario!.flights.length}편 / 배정 기체 ${scenario!.aircraft.length}대`,
    };
});
const blocks = computed(() => getBlocks(dataset.value));
const defaultAirline = airlineSchedules[0];
if (!defaultAirline) throw new Error('항공사 목록이 없습니다.');
const selectedAirline = computed(
    () => airlineSchedules.find((airline) => airline.id === selectedAirlineId.value) || defaultAirline,
);
const scenarioAirline = computed(() =>
    airlineSchedules.find((airline) => airline.code === dataset.value.airlineCode),
);
const routeCatalog = computed(() => getRouteCatalog(selectedAirline.value));
const originOptions = computed(() => [...new Map(routeCatalog.value.map((route) => [route.from, route.origin]))]);
const visibleRoutes = computed(() => routeCatalog.value.filter(
    (route) => departureGroupFilter.value === 'all' || route.from === departureGroupFilter.value,
));
const result = computed(() => evaluate(dataset.value, assignments.value, repeat.value));
const ferryOptions = computed(() => ferryConnections(dataset.value, assignments.value, blocks.value));
const ferryDialog = ref<HTMLDialogElement>(null!);
const ferryPlane = ref('');
const ferryAnchor = ref('');
const ferryTo = ref('');
const ferryLegs = computed(() => blocks.value.filter((b) => assignedPlane(b.id) === ferryPlane.value).sort((a,b) => a.start - b.start));
const ferryBase = computed(() => dataset.value.aircraft.find((p) => p.id === ferryPlane.value)?.startAirport);
const ferryOriginLeg = computed(() => ferryLegs.value.find((b) => b.id === ferryAnchor.value));
const ferryOrigin = computed(() => ferryOriginLeg.value?.inbound.to || ferryBase.value);
const ferryAirports = computed(() => [...new Set(dataset.value.flights.flatMap((f) => [f.from, f.to]))].sort());
const ferryPreview = computed(() => manualFerry(dataset.value, {
    rotationId: ['ferry', ferryOrigin.value, ferryTo.value, ferryOriginLeg.value?.end || dataset.value.weekStart, ferryPlane.value].join(':'),
    aircraftId: ferryPlane.value,
}));
const ferryWarning = computed(() => {
    const f = ferryPreview.value;
    if (!f) return ferryTo.value ? '해당 구간의 이동 시간을 계산할 수 없습니다.' : '';
    const busy = [...ferryLegs.value, ...ferryOptions.value.filter((x) => x.active && x.aircraftId === ferryPlane.value),
        ...dataset.value.maintenance.filter((x) => x.aircraftId === ferryPlane.value)];
    return busy.some((x) => x.start < f.end && x.end > f.start) ? '이동 또는 도착 준비 시간이 기존 일정과 겹칩니다.' : '';
});
function resetFerryDestination() {
    const next = ferryLegs.value.find((b) => b.start >= (ferryOriginLeg.value?.end || dataset.value.weekStart));
    ferryTo.value = next && next.outbound.from !== ferryOrigin.value ? next.outbound.from : '';
}
function resetFerryOrigin() {
    ferryAnchor.value = ferryLegs.value.find((b) => b.id === selectedId.value)?.id || '';
    resetFerryDestination();
}
function openFerry() {
    ferryPlane.value = assignedPlane(selectedId.value) || dataset.value.aircraft[0]?.id || '';
    resetFerryOrigin();
    openSurface(ferryDialog.value);
}
function addManualFerry() {
    const f = ferryPreview.value;
    if (!f || ferryWarning.value) return;
    commit([...assignments.value, { rotationId: f.id, aircraftId: f.aircraftId }]);
    ferryDialog.value.close();
    toast(`${f.from} → ${f.to} 페리 추가 / ${f.minutes}분 / ${number(ferryCost(dataset.value, f.minutes))} 크레딧`);
}
const inspector = ref<HTMLDialogElement>(null!);
const inspecting = ref(false);
function closeToolsAfterAction(event: MouseEvent) {
    if ((event.target as HTMLElement).closest('button')) (event.currentTarget as HTMLDetailsElement).open = false;
}
function inspectFlight(id: string) {
    selectBlock(id);
    closePicker();
    inspecting.value = true;
    if (!inspector.value.open) openSurface(inspector.value);
}
watch([dataset, currentPage], () => { inspector.value?.close(); inspecting.value = false; });
const nextLegById = computed(() => {
    const next = new Map<string, Block>(), last = new Map<string, string>();
    for (const block of blocks.value.slice().sort((a,b) => a.start - b.start)) {
        const plane = assignedPlane(block.id);
        if (!plane) continue;
        if (last.has(plane)) next.set(last.get(plane)!, block);
        last.set(plane, block.id);
    }
    return next;
});
const nextLeg = computed(() => nextLegById.value.get(selectedId.value || ''));
const outgoingFerry = computed(() => ferryOptions.value.find((f) => f.previous === selectedId.value));
const ferryAfterStatus = computed(() => {
    const current = assignments.value.find((a) => a.rotationId === selectedId.value);
    if (!current?.ferryAfter) return '';
    if (!nextLeg.value) return '다음 편 배정 대기';
    const ferry = outgoingFerry.value;
    if (ferry?.active) return `${ferry.from} → ${ferry.to} / ${ferry.minutes}분 / ${number(ferryCost(dataset.value, ferry.minutes))} 크레딧`;
    if (nextLeg.value.outbound.from === selected.value?.inbound.to) return '동일 공항에서 다음 편 출발';
    return '자동 연결 불가: 준비 시간, 기존 일정 또는 공항 정보 확인';
});
function requestFerryAfter() {
    commit(assignments.value.map((a) => a.rotationId === selectedId.value ? { ...a, ferryAfter: true } : a));
    toast(ferryAfterStatus.value);
}
const conflicts = computed(() => result.value.issues.filter((i) => i.code !== 'unassigned'));
const checklistIssues = computed(() => [...conflicts.value, ...result.value.issues.filter((issue) => issue.code === 'unassigned')]);
const selectedConflicts = computed(() => conflicts.value.filter((issue) =>
    issue.blockId === selectedId.value || (!!issue.aircraftId && issue.aircraftId === assignedPlane(selectedId.value)),
));
const assignmentIndex = computed(() => new Map(assignments.value.map((a) => [a.rotationId, a.aircraftId])));
const unassigned = computed(() =>
    blocks.value
        .filter((b) => !assignmentIndex.value.has(b.id))
        .sort(
            (a, b) =>
                a.start - b.start ||
                a.outbound.departureLocal.localeCompare(b.outbound.departureLocal) ||
                a.outbound.number.localeCompare(b.outbound.number),
        ),
);
const filteredUnassigned = computed(() =>
    unassigned.value.filter((b) => airportFilter.value === 'all' || b.outbound.from === airportFilter.value),
);
const trayPage = ref(1);
const trayPageSize = 12;
const trayPageCount = computed(() => Math.max(1, Math.ceil(filteredUnassigned.value.length / trayPageSize)));
const trayPageBlocks = computed(() => filteredUnassigned.value.slice((trayPage.value - 1) * trayPageSize, trayPage.value * trayPageSize));
watch([airportFilter, dataset], () => { trayPage.value = 1; });
watch(trayPageCount, (count) => { trayPage.value = Math.min(trayPage.value, count); });
const docked = ref(false);
const picker = ref<HTMLElement | null>(null);
const pickerDialog = computed(() => !docked.value ? picker.value as HTMLDialogElement | null : null);
function closePicker() {
    pickerDialog.value?.close();
}
function assignFromPicker(id: string, event: Event) {
    assign(id, (event.target as HTMLSelectElement).value || null);
    nextTick(() => {
        if (!picker.value?.contains(document.activeElement)) {
            picker.value?.querySelector<HTMLButtonElement>('.rotation-picker__list button')?.focus({ preventScroll: true });
        }
    });
}
const pendingList = ref<HTMLDetailsElement>(null!);
async function openPending() {
    openPicker();
    pickerQuery.value = '';
    pickerStatus.value = 'all';
    await nextTick();
    if (pendingList.value) {
        pendingList.value.open = true;
        pendingList.value.querySelector('summary')?.focus();
    }
}
const pickerQuery = ref('');
const pendingMatches = computed(() => (dataset.value.pending || []).filter((f) =>
    [f.number, f.from, f.to, (airports[f.from]?.name || f.from), (airports[f.to]?.name || f.to)].join(' ').toLowerCase().includes(pickerQuery.value.toLowerCase())));
const pickerStatus = ref('pending');
const pickerVisible = ref(false);
function openPicker() {
    inspector.value?.close();
    if (docked.value) {
        picker.value?.querySelector('input')?.focus();
        return;
    }
    pickerVisible.value = true;
    if (pickerDialog.value && !pickerDialog.value.open) openSurface(pickerDialog.value, window.matchMedia('(max-width: 600px)').matches);
}
watch([dataset, currentPage], () => {
    pickerQuery.value = '';
    pickerStatus.value = unassigned.value.length ? 'pending' : 'all';
    pickerVisible.value = false;
});
const searchableBlocks = computed(() => blocks.value.map(block => {
    const { outbound, inbound } = block;
    const text = [outbound.number, inbound.number, outbound.from, outbound.to,
        airports[outbound.from]?.name, airports[outbound.to]?.name].join(' ').toLowerCase();
    return { block, text };
}));
const pickerBlocks = computed(() => {
    if (!docked.value && !pickerVisible.value) return [];
    const query = pickerQuery.value.toLowerCase();
    const matches: Block[] = [];
    for (const { block, text } of searchableBlocks.value) {
        const plane = assignedPlane(block.id);
        if (pickerStatus.value === 'pending' && plane || pickerStatus.value === 'assigned' && !plane) continue;
        if (!query || text.includes(query) || plane.toLowerCase().includes(query) || aircraftLabel(plane).toLowerCase().includes(query)) matches.push(block);
    }
    return matches;
});
const selected = computed(() => blocks.value.find((b) => b.id === selectedId.value));
const rangeStart = computed(() => dataset.value.weekStart);
const rangeEnd = computed(() => dataset.value.weekEnd);
const days = computed(() =>
    Array.from({ length: (rangeEnd.value - rangeStart.value) / (24 * HOUR) }, (_, index) => {
        const start = rangeStart.value + index * 24 * HOUR;
        return {
            index, start,
            label: new Intl.DateTimeFormat('ko-KR', {
                month: 'numeric', day: 'numeric', weekday: 'short', timeZone: 'Asia/Seoul',
            }).format(start),
        };
    }),
);
const answerShown = ref(false);
watch(dataset, () => { answerShown.value = false; });
const formatDate = (value: number) =>
    new Intl.DateTimeFormat('ko-KR', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
        timeZone: 'Asia/Seoul',
    }).format(value);
const formatTime = (value: number) =>
    new Intl.DateTimeFormat('ko-KR', {
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
        timeZone: 'Asia/Seoul',
    }).format(value);
const number = (value: number) => Math.round(value).toLocaleString('ko-KR');
function issueLabel(message: string) {
    return message.replace(/^WE0[1-8]\b/, aircraftLabel);
}
const assignedPlane = (id: string | null) => assignmentIndex.value.get(id || '') || '';
const ferriesByPlane = computed(() => {
    const groups = new Map<string, Ferry[]>();
    for (const ferry of ferryOptions.value) {
        if (!ferry.active) continue;
        if (!groups.has(ferry.aircraftId)) groups.set(ferry.aircraftId, []);
        for (const part of timelineParts(ferry)) {
            groups.get(ferry.aircraftId)!.push({ ...ferry, ...part, id: `${ferry.id}:${part.offset}` });
        }
    }
    return groups;
});
const loadsById = computed(() => new Map(result.value.loads.map((load) => [load.id, load])));
const invalidFlights = computed(() => new Set(conflicts.value.map((issue) => issue.blockId)));
const invalidPlanes = computed(() => new Set(conflicts.value.map((issue) => issue.aircraftId)));
const loadFor = (id: string) => loadsById.value.get(id)!;
const hasIssue = (id: string) => invalidFlights.value.has(id);
const issuesForPlane = (id: string) => invalidPlanes.value.has(id);
// Project each visible portion into the same Monday-to-Sunday calendar.
// The original block stays intact for selection, dragging and validation.
function timelineParts(block: { start: number; end: number }) {
    const week = rangeEnd.value - rangeStart.value;
    const parts: { start: number; end: number; offset: number }[] = [];
    if (!Number.isFinite(block.start) || !Number.isFinite(block.end) || block.end <= block.start) return parts;
    for (let offset = Math.floor((block.start - rangeStart.value) / week) * week;
        rangeStart.value + offset < block.end; offset += week) {
        const start = Math.max(block.start, rangeStart.value + offset);
        const end = Math.min(block.end, rangeEnd.value + offset);
        if (start < end) parts.push({ start: start - offset, end: end - offset, offset });
    }
    return parts;
}
type TimelineBlock = { block: Block; start: number; end: number; offset: number; key: string };
const timelineRows = computed(() => {
    const rows = new Map(dataset.value.aircraft.map(({ id }) => [id, { blocks: [] as TimelineBlock[], ends: [] as number[], lanes: new Map<string, number>() }]));
    for (const block of blocks.value) {
        const row = rows.get(assignedPlane(block.id));
        if (!row) continue;
        for (const part of timelineParts(block)) row.blocks.push({ ...part, block, key: `${block.id}:${part.offset}` });
    }
    for (const row of rows.values()) {
        row.blocks.sort((a, b) => a.start - b.start || a.key.localeCompare(b.key));
        for (const part of row.blocks) {
            let lane = row.ends.findIndex((end) => end <= part.start);
            if (lane < 0) lane = row.ends.length;
            row.ends[lane] = part.end;
            row.lanes.set(part.key, lane);
        }
    }
    return rows;
});
const planeBlocks = (id: string) => timelineRows.value.get(id)!.blocks;
const laneFor = (key: string, id: string) => timelineRows.value.get(id)!.lanes.get(key) || 0;
const rowHeight = (id: string) => 46 + Math.max(0, timelineRows.value.get(id)!.ends.length - 1) * 38;
function visibleMaintenance(id: string) {
    return dataset.value.maintenance.filter(m => m.aircraftId === id).flatMap(m =>
        timelineParts(m).map(part => ({ ...m, ...part, id: `${m.id}:${part.offset}` })));
}
function position(block: { start: number; end: number }) {
    const start = Math.max(block.start, rangeStart.value);
    const end = Math.min(block.end, rangeEnd.value);
    return {
        left: `${((start - rangeStart.value) / (rangeEnd.value - rangeStart.value)) * 100}%`,
        width: `${((end - start) / (rangeEnd.value - rangeStart.value)) * 100}%`,
    };
}
function toast(message: string) {
    notice.value = message;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => (notice.value = ''), 6500);
}
function persistSession() {
    try {
        sessionStorage.setItem('flight-active-dataset', dataset.value.id);
        sessionStorage.setItem(
            `flight-session-${dataset.value.id}`,
            JSON.stringify(makeSave(dataset.value, assignments.value, playId.value, repeat.value)),
        );
    } catch {
        toast('현재 탭의 자동 복원을 사용할 수 없습니다. 저장 버튼을 이용해 주세요.');
    }
}
function seed() {
    const b = blocks.value;
    const fleet = dataset.value.aircraft;
    const firstAircraft = fleet[0];
    if (!firstAircraft) throw new Error('배정할 기체가 없습니다.');
    assignments.value = [
        b[0] && { rotationId: b[0].id, aircraftId: firstAircraft.id },
        b[1] && { rotationId: b[1].id, aircraftId: firstAircraft.id },
        b[4] && { rotationId: b[4].id, aircraftId: (fleet[Math.min(4, fleet.length - 1)] || firstAircraft).id },
    ].filter((item): item is Assignment => Boolean(item));
    selectedId.value = b[0]?.id || null;
}
function restoreSession() {
    try {
        const raw = sessionStorage.getItem(`flight-session-${dataset.value.id}`);
        if (raw) {
            const saved = parseSave(raw, dataset.value);
            assignments.value = saved.assignments;
            playId.value = saved.playId;
            repeat.value = saved.repeat;
            selectedId.value = blocks.value[0]?.id || null;
            return;
        }
    } catch {
        toast('현재 탭의 자동 복원 데이터가 올바르지 않아 새로 시작합니다.');
    }
    seed();
    persistSession();
}
function commit(next: Assignment[]) {
    if (JSON.stringify(next) === JSON.stringify(assignments.value)) return;
    undoStack.value.push(structuredClone(assignments.value.map((a) => ({ ...a }))));
    redoStack.value = [];
    assignments.value = next;
    persistSession();
}
function assign(id: string, planeId: string | null, drag = false) {
    if (
        !blocks.value.some((b) => b.id === id) ||
        (planeId && !dataset.value.aircraft.some((p) => p.id === planeId))
    )
        return;
    const next = assignments.value.filter((a) => a.rotationId !== id);
    const old = assignments.value.find((a) => a.rotationId === id);
    if (planeId) next.push({ rotationId: id, aircraftId: planeId,
        ...((drag || old?.ferryAfter) && dataset.value.pending ? { ferryAfter: true } : {}) });
    if (drag && dataset.value.pending) {
        const oldNext = blocks.value.filter((b) => old && assignedPlane(b.id) === old.aircraftId)
            .sort((a,b) => a.start - b.start);
        const following = oldNext[oldNext.findIndex((b) => b.id === id) + 1]?.id;
        for (const f of ferryConnections(dataset.value, next, blocks.value)) {
            if (!f.manual && (f.id === id || f.id === following)) {
                const index = next.findIndex((a) => a.rotationId === f.id);
                if (next[index]) next[index] = { ...next[index], ferryFrom: f.previous };
            }
        }
    }
    commit(next);
    selectedId.value = id;
    if (planeId) focusSelectedBlock(!pickerDragging.value && !picker.value?.contains(document.activeElement));
    const planeConflicts = planeId ? conflicts.value.filter((issue) => issue.aircraftId === planeId || issue.blockId === id) : [];
    toast(planeId
        ? `${aircraftLabel(planeId)}에 운항편을 배정했습니다.${planeConflicts.length ? ` 운영 충돌 ${planeConflicts.length}건: ${issueLabel(planeConflicts[0]!.message)} 상세에서 확인하세요.` : ' 이 기체의 운영 충돌이 없습니다.'}`
        : '운항편을 미배정 보관함으로 옮겼습니다.');
}
function undo() {
    if (!undoStack.value.length) return;
    redoStack.value.push(assignments.value.map((a) => ({ ...a })));
    assignments.value = undoStack.value.pop()!;
    persistSession();
}
function redo() {
    if (!redoStack.value.length) return;
    undoStack.value.push(assignments.value.map((a) => ({ ...a })));
    assignments.value = redoStack.value.pop()!;
    persistSession();
}
function startPickerDrag(event: DragEvent, id: string) {
    event.dataTransfer!.setData('text/plain', id);
    event.dataTransfer!.effectAllowed = 'move';
    dragId.value = id;
    pickerDragging.value = true;
}
function drop(event: DragEvent, planeId: string | null) {
    const id = event.dataTransfer!.getData('text/plain');
    assign(id, planeId, true);
    endDrag();
}
function endDrag() {
    pickerDragging.value = false;
    dragId.value = null;
    dragOver.value = null;
}
function selectBlock(id: string) {
    selectedId.value = id;
}
async function focusSelectedBlock(scrollPage = true) {
    await nextTick();
    const timeline = timelineScroll.value;
    const block = timeline?.querySelector<HTMLElement>(`[data-rotation-id="${selectedId.value}"]`);
    if (!block) return;
    const aircraftColumn = timeline.querySelector<HTMLElement>('.timeline__corner')!.offsetWidth;
    const offset =
        block.getBoundingClientRect().left - timeline.getBoundingClientRect().left + timeline.scrollLeft;
    timeline.scrollTo({ left: Math.max(0, offset - aircraftColumn - 24), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    if (scrollPage) block.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'center', inline: 'nearest' });
}
function scrollTimeline() {
    currentPage.value = 'scheduler';
    nextTick(() => timelineSection.value?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' }));
}
function changeDataset(id: string) {
    persistSession();
    dataset.value = datasets.find((d) => d.id === id) || defaultDataset || dataset.value;
    selectedAirlineId.value = scenarioAirline.value?.id || selectedAirlineId.value;
    repeat.value = false;
    playId.value = crypto.randomUUID();
    undoStack.value = [];
    redoStack.value = [];
    airportFilter.value = 'all';
    restoreSession();
    persistSession();
    focusSelectedBlock(false);
}
function selectLevel(level: { datasetId: string; name: string }) {
    if (!level.datasetId) {
        window.alert(`${level.name} 시나리오는 아직 미출시입니다.`);
        return;
    }
    changeDataset(level.datasetId);
    dialog.value.close();
}
function newPlay() {
    playId.value = crypto.randomUUID();
    undoStack.value = [];
    redoStack.value = [];
    seed();
    persistSession();
    toast('새 플레이를 시작했습니다. 예시 충돌을 해결해 보세요.');
}
function save() {
    try {
        localStorage.setItem(
            SAVE_KEY,
            JSON.stringify(
                makeSave(
                    dataset.value,
                    assignments.value.map((a) => ({ ...a })),
                    playId.value,
                    repeat.value,
                ),
            ),
        );
        toast('이 브라우저에 운항 계획을 저장했습니다.');
    } catch {
        storageError.value = '저장 공간 부족 또는 브라우저 설정으로 저장할 수 없습니다.';
    }
}
function load() {
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) {
            toast('저장된 운항 계획이 없습니다.');
            return;
        }
        const saved = parseSave(raw, dataset.value);
        commit(saved.assignments);
        playId.value = saved.playId;
        repeat.value = saved.repeat;
        persistSession();
        toast('저장된 운항 계획을 불러왔습니다.');
    } catch (error) {
        storageError.value = (error instanceof Error ? error.message : '처리 중 오류가 발생했습니다.');
    }
}
function escapeCsv(value: unknown) {
    const text = String(value ?? '');
    return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
function parseCsvRows(raw: string) {
    const rows: string[][] = [];
    let row: string[] = [];
    let value = '';
    let quoted = false;
    for (let index = 0; index < raw.length; index += 1) {
        const char = raw[index];
        if (quoted && char === '"' && raw[index + 1] === '"') {
            value += '"';
            index += 1;
        } else if (char === '"') {
            quoted = !quoted;
        } else if (char === ',' && !quoted) {
            row.push(value);
            value = '';
        } else if ((char === '\n' || char === '\r') && !quoted) {
            if (char === '\r' && raw[index + 1] === '\n') index += 1;
            row.push(value);
            if (row.some((cell) => cell !== '')) rows.push(row);
            row = [];
            value = '';
        } else {
            value += char;
        }
    }
    if (quoted) throw new Error('CSV 파일의 따옴표 형식이 올바르지 않습니다.');
    row.push(value);
    if (row.some((cell) => cell !== '')) rows.push(row);
    return rows;
}
function saveCsv() {
    const saved = makeSave(dataset.value, assignments.value, playId.value, repeat.value);
    const header = ['version', 'datasetId', 'playId', 'repeat', 'savedAt', 'rotationId', 'aircraftId', 'ferryFrom', 'ferryAfter'];
    const items = saved.assignments.length ? saved.assignments : [{ rotationId: '', aircraftId: '' }];
    const rows = items.map((assignment) => [
        saved.version,
        saved.datasetId,
        saved.playId,
        saved.repeat,
        saved.savedAt,
        assignment.rotationId,
        assignment.aircraftId,
        assignment.ferryFrom || '',
        assignment.ferryAfter ? '1' : '',
    ]);
    const csv = [header, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `flight-scheduler-${dataset.value.airlineCode}-${saved.savedAt.slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast('운항 계획을 CSV 파일로 저장했습니다.');
}
async function loadCsv(event: Event) {
    const [file] = (event.target as HTMLInputElement).files!;
    if (!file) return;
    try {
        const rows = parseCsvRows((await file.text()).replace(/^\uFEFF/, ''));
        const header = rows.shift();
        const expected = ['version', 'datasetId', 'playId', 'repeat', 'savedAt', 'rotationId', 'aircraftId'];
        if (!header || expected.some((name, index) => header[index] !== name) || !rows.length)
            throw new Error('지원하지 않는 CSV 형식입니다.');
        const first = rows[0];
        if (!first) throw new Error('CSV 파일에 배정 정보가 없습니다.');
        const saved = {
            version: Number(first[0]),
            datasetId: first[1],
            playId: first[2],
            repeat: first[3] === 'true',
            savedAt: first[4],
            assignments: rows
                .filter((row) => row[5] || row[6])
                .map((row) => ({ rotationId: row[5], aircraftId: row[6], ...(row[7] ? { ferryFrom: row[7] } : {}), ...(row[8] === '1' ? { ferryAfter: true } : {}) })),
        };
        const parsed = parseSave(JSON.stringify(saved), dataset.value);
        commit(parsed.assignments);
        playId.value = parsed.playId;
        repeat.value = parsed.repeat;
        persistSession();
        toast('CSV 파일의 운항 계획을 불러왔습니다.');
    } catch (error) {
        storageError.value = (error instanceof Error ? error.message : '처리 중 오류가 발생했습니다.');
    } finally {
        (event.target as HTMLInputElement).value = '';
    }
}
function clearSave() {
    try {
        localStorage.removeItem(SAVE_KEY);
        storageError.value = '';
        toast('수동 저장 데이터를 초기화했습니다. 현재 배정은 유지됩니다.');
    } catch {
        storageError.value = '브라우저가 저장소 접근을 차단했습니다.';
    }
}
const returnFocus = new WeakMap<HTMLDialogElement, HTMLElement>();
function openSurface(surface: HTMLDialogElement, modal = true) {
    returnFocus.set(surface, document.activeElement as HTMLElement);
    if (modal) surface.showModal();
    else surface.show();
}
function restoreDialogFocus(event: Event) {
    if (!(event.target instanceof HTMLDialogElement) || event.target.open) return;
    const trigger = returnFocus.get(event.target);
    const menu = trigger?.closest('details');
    if (menu && !menu.open) menu.querySelector('summary')?.focus({ preventScroll: true });
    else if (trigger?.isConnected) trigger.focus({ preventScroll: true });
}
function syncViewport() {
    const wide = window.matchMedia('(min-width: 1280px)').matches;
    if (wide !== docked.value) {
        closePicker();
        docked.value = wide;
        pickerVisible.value = false;
    } else if (pickerDialog.value?.open) {
        const surface = pickerDialog.value;
        const modal = window.matchMedia('(max-width: 600px)').matches;
        if (surface.matches(':modal') !== modal) {
            const focused = document.activeElement;
            surface.close();
            if (modal) surface.showModal();
            else surface.show();
            (focused as HTMLElement | null)?.focus({ preventScroll: true });
        }
    }
    const viewport = window.visualViewport;
    const height = viewport?.height || window.innerHeight;
    const top = viewport?.offsetTop || 0;
    const style = document.documentElement.style;
    style.setProperty('--viewport-height', `${height}px`);
    style.setProperty('--viewport-top', `${top}px`);
    style.setProperty('--viewport-bottom', `${Math.max(0, window.innerHeight - height - top)}px`);
    if (dialog.value?.open && dialogType.value === 'results') {
        ++imageVersion;
        if (resultImageUrl.value) URL.revokeObjectURL(resultImageUrl.value);
        resultImageUrl.value = '';
        resultImageFile.value = null;
        clearTimeout(imageResizeTimer);
        imageResizeTimer = setTimeout(prepareResultImage, 180);
    }
}
const resultCard = ref<HTMLElement>(null!);
const resultImageUrl = ref('');
const resultImageFile = shallowRef<File | null>(null);
const resultImageError = ref('');
const canShareResult = computed(() => !!resultImageFile.value && !!navigator.share && !!navigator.canShare?.({ files: [resultImageFile.value!] }));
let imageVersion = 0;
let imageResizeTimer: ReturnType<typeof setTimeout>;
async function prepareResultImage() {
    const version = ++imageVersion;
    if (resultImageUrl.value) URL.revokeObjectURL(resultImageUrl.value);
    resultImageUrl.value = '';
    resultImageFile.value = null;
    resultImageError.value = '';
    await nextTick();
    if (!dialog.value?.open || dialogType.value !== 'results') return;
    try {
        await document.fonts.ready;
        const blob = await toBlob(resultCard.value, { pixelRatio: 2, backgroundColor: getComputedStyle(resultCard.value).backgroundColor });
        if (version !== imageVersion) return;
        if (!blob) throw new Error('PNG 생성 실패');
        resultImageFile.value = new File([blob], 'flight-scheduler-result.png', { type: 'image/png' });
        resultImageUrl.value = URL.createObjectURL(blob);
    } catch {
        if (version === imageVersion) resultImageError.value = '이미지를 준비하지 못했습니다.';
    }
}
function downloadResult() {
    if (!resultImageUrl.value) return;
    const link = document.createElement('a');
    link.href = resultImageUrl.value;
    link.download = resultImageFile.value!.name;
    link.click();
}
async function shareResult() {
    if (!canShareResult.value) return;
    try {
        // The PNG is prepared before the click so share retains user activation.
        await navigator.share({ files: [resultImageFile.value!] });
    } catch (error) {
        if (!(error instanceof Error && error.name === 'AbortError')) resultImageError.value = '공유하지 못했습니다. PNG 저장을 이용해 주세요.';
    }
}
watch(result, () => { if (dialog.value?.open && dialogType.value === 'results') prepareResultImage(); });
const hideGuide = ref(false);
function openDialog(type: string) {
    hideGuide.value = false;
    dialogType.value = type;
    if (!dialog.value.open) openSurface(dialog.value);
}
function showDailyGuide() {
    const today = new Date();
    const visitDate = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
    try {
        const hiddenUntil = Number(localStorage.getItem('flight-guide-hidden-until'));
        if (hiddenUntil > today.getTime() || localStorage.getItem('flight-guide-last-visit') === visitDate) return;
        localStorage.setItem('flight-guide-last-visit', visitDate);
    } catch {
        // Show the guide when the browser cannot remember previous visits.
    }
    openDialog('help');
}
function saveGuidePreference() {
    if (dialogType.value !== 'help' || !hideGuide.value) return;
    hideGuide.value = false;
    try {
        localStorage.setItem('flight-guide-hidden-until', String(Date.now() + 30 * 24 * 60 * 60 * 1000));
    } catch {
        toast('브라우저 저장소를 사용할 수 없어 숨김 설정을 저장하지 못했습니다.');
    }
}
function closeDialog() {
    saveGuidePreference();
    dialog.value.close();
}
function closeOnBackdrop(event: MouseEvent) {
    if (event.target !== dialog.value) return;
    const rect = dialog.value.getBoundingClientRect();
    if (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
    )
        closeDialog();
}
function showResults() {
    if (result.value.cleared) {
        try {
            persistSession();
            const progress = recordClear(localStorage.getItem(PROGRESS_KEY), playId.value, scenarioAirline.value?.id);
            localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
            localStorage.setItem(
                SAVE_KEY,
                JSON.stringify(
                    makeSave(
                        dataset.value,
                        assignments.value.map((a) => ({ ...a })),
                        playId.value,
                        repeat.value,
                    ),
                ),
            );
        } catch (error) {
            storageError.value = `클리어 기록 저장 실패: ${(error instanceof Error ? error.message : '처리 중 오류가 발생했습니다.')}`;
        }
    }
    openDialog('results');
    prepareResultImage();
}
function showAnswer() {
    const answer = weeklyAnswers.answers.find((item) => item.datasetId === dataset.value.id);
    if (!answer) return toast('현재 시간표의 정답 데이터가 없습니다.');
    repeat.value = false;
    commit(answer.assignments.map((assignment) => ({ ...assignment })));
    selectedId.value = blocks.value[0]?.id || null;
    answerShown.value = true;
    toast(`정답 배정 적용 완료 / ${result.value.score}점 / ${result.value.completed}편 배정 / 연결 검토 ${conflicts.value.length}건`);
    scrollTimeline();
}
function keydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && pickerDialog.value?.open && !dialog.value?.open) {
        closePicker();
        return;
    }
    if (event.key === 'Escape') {
        if (inspector.value?.open) inspector.value.close();
        const menu = document.querySelector<HTMLDetailsElement>('.scheduler-tools__more[open]');
        if (menu) { menu.open = false; menu.querySelector('summary')!.focus(); }
    }
    if (ferryDialog.value?.open || dialog.value?.open || pickerDialog.value?.open || inspector.value?.open || /INPUT|SELECT|TEXTAREA/.test((event.target as HTMLElement).tagName)) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
    }
}
watch(repeat, persistSession);
onMounted(() => {
    playId.value = crypto.randomUUID();
    const url = new URL(window.location.href);
    if (import.meta.dev && url.searchParams.has('reset-guide')) {
        try {
            localStorage.removeItem('flight-guide-last-visit');
            localStorage.removeItem('flight-guide-hidden-until');
        } catch {
            toast('브라우저 저장소를 사용할 수 없어 가이드 표시 기록을 초기화하지 못했습니다.');
        }
        url.searchParams.delete('reset-guide');
        window.history.replaceState(null, '', url);
    }
    if (url.searchParams.has('airline') || url.searchParams.has('scenario')) {
        url.searchParams.delete('airline');
        url.searchParams.delete('scenario');
        window.history.replaceState(null, '', url);
    }
    try {
        const savedDataset = datasets.find(item => item.id === sessionStorage.getItem('flight-active-dataset'));
        if (savedDataset) dataset.value = savedDataset;
        selectedAirlineId.value = scenarioAirline.value?.id || defaultAirline.id;
    } catch {
        // Use the default airline when session storage is unavailable.
    }
    restoreSession();
    pickerStatus.value = unassigned.value.length ? 'pending' : 'all';
    focusSelectedBlock(false);
    syncViewport();
    window.visualViewport?.addEventListener('resize', syncViewport);
    window.visualViewport?.addEventListener('scroll', syncViewport);
    window.addEventListener('resize', syncViewport);
    document.addEventListener('close', restoreDialogFocus, true);
    window.addEventListener('keydown', keydown);
    ready.value = true;
    showDailyGuide();
});
onBeforeUnmount(() => {
    ++imageVersion;
    if (resultImageUrl.value) URL.revokeObjectURL(resultImageUrl.value);
    window.visualViewport?.removeEventListener('resize', syncViewport);
    window.visualViewport?.removeEventListener('scroll', syncViewport);
    window.removeEventListener('resize', syncViewport);
    document.removeEventListener('close', restoreDialogFocus, true);
    window.removeEventListener('keydown', keydown);
    clearTimeout(noticeTimer);
    clearTimeout(imageResizeTimer);
});
</script>
