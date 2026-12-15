<template>
    <button
        type="button"
        class="flight-block"
        :class="[
            `flight-block--${block.outbound.to.toLowerCase()}`,
            {
                'flight-block--selected': selected,
                'flight-block--error': invalid,
                'flight-block--compact': compact,
            },
        ]"
        draggable="true"
        :aria-pressed="selected"
        :aria-label="label"
        :title="label"
        @click="$emit('select', block.id)"
        @dragstart="startDrag"
        @dragend="$emit('drag-end')"
    >
        <span class="flight-block__heading">
            <strong>
                <template v-if="compact"><span class="flight-block__compact-number">{{ block.outbound.number }} </span>{{ block.outbound.to }}</template>
                <template v-else>
                    {{ destination }}
                    <span>{{ block.outbound.to }}</span>
                </template>
            </strong>
            <span v-if="invalid" class="flight-block__warning">{{ compact ? '!' : '! 오류' }}</span>
            <span v-else class="flight-block__grip" aria-hidden="true">⠿</span>
        </span>
        <span v-if="!compact" class="flight-block__numbers">
            <span>{{ block.outbound.number }}{{ block.single ? '' : ' / ' + block.inbound.number }}</span>
        </span>
        <span v-if="!compact" class="flight-block__route">
            {{ block.outbound.from }} → {{ block.outbound.to }}{{ block.single ? '' : ' → ' + block.inbound.to }}
        </span>
        <span class="flight-block__segments" aria-hidden="true">
            <span
                v-for="(part, i) in segments"
                v-show="part > 0"
                :key="i"
                :class="`flight-block__segment flight-block__segment--${i}`"
                :style="{ flexGrow: part }"
            />
        </span>
        <span v-if="!compact" class="flight-block__time">
            <span><small>출발</small> {{ weekdayShort }} {{ block.outbound.departureLocal }}</span>
            <span>
                <small>도착</small> {{ arrivalWeekday }} {{ time(block.arrival) }}
                <em v-if="dayOffset">+{{ dayOffset }}일</em>
            </span>
        </span>
        <span v-if="!compact" class="flight-block__ready">도착 후 준비 {{ block.turnaroundMinutes }}분</span>
    </button>
</template>
<script lang="ts">
</script>
<script setup lang="ts">
import { airports } from '~/data/schedules';
import type { Block } from '~/types/scheduler';
const formatTime = new Intl.DateTimeFormat('ko-KR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Seoul' });
const formatWeekday = new Intl.DateTimeFormat('ko-KR', { weekday: 'short', timeZone: 'Asia/Seoul' });
const props = defineProps<{ block: Block; selected?: boolean; invalid?: boolean; compact?: boolean; displayStart?: number; displayEnd?: number }>();
const emit = defineEmits<{ select: [id: string]; 'drag-start': [id: string]; 'drag-end': [] }>();
const destination = computed(() => airports[props.block.outbound.to]?.name || props.block.outbound.to);
const time = (value: number) => formatTime.format(value);
const dayOffset = computed(
    () =>
        Math.floor((props.block.arrival + 9 * 3600000) / 86400000) -
        Math.floor((props.block.start + 9 * 3600000) / 86400000),
);
const weekdayShort = computed(() => props.block.outbound.weekday.replace('요일', ''));
const arrivalWeekday = computed(() => formatWeekday.format(props.block.arrival).replace('요일', ''));
const segments = computed(() => {
    const b = props.block;
    const start = props.displayStart ?? b.start;
    const end = props.displayEnd ?? b.end;
    return [[b.start, b.outEnd], [b.outEnd, b.inStart], [b.inStart, b.arrival], [b.arrival, b.end]]
        .map(([from, to]) => Math.max(0, Math.min(to!, end) - Math.max(from!, start)));
});
const label = computed(
    () =>
        `${destination.value} ${props.block.outbound.to}. 편명 ${props.block.outbound.number}${props.block.single ? '' : ', 복편 ' + props.block.inbound.number}. ${props.block.outbound.weekday}요일 ${props.block.outbound.departureLocal} 출발, ${time(props.block.arrival)} 도착${dayOffset.value ? ` +${dayOffset.value}일` : ''}${props.invalid ? ', 오류 있음' : ''}.`,
);
function startDrag(event: DragEvent) {
    event.dataTransfer!.setData('text/plain', props.block.id);
    event.dataTransfer!.effectAllowed = 'move';
    emit('drag-start', props.block.id);
}
</script>
