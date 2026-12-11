<template>
    <label class="app-theme">
        <span class="app-theme__label">화면 테마</span>
        <select v-model="preference" :disabled="!ready" @change="savePreference">
            <option value="system">시스템 설정</option>
            <option value="light">라이트</option>
            <option value="dark">다크</option>
        </select>
    </label>
</template>
<script setup lang="ts">
type Theme = 'system' | 'light' | 'dark';
const preference = ref<Theme>('system');
const ready = ref(false);
let media: MediaQueryList;
function applyTheme() {
    document.documentElement.dataset.theme =
        preference.value === 'system' ? (media.matches ? 'dark' : 'light') : preference.value;
}
function savePreference(event: Event) {
    try {
        localStorage.setItem('ui:theme', preference.value);
    } catch {
        preference.value = 'system';
    }
    (event.target as HTMLSelectElement).value = preference.value;
    applyTheme();
}
onMounted(() => {
    media = window.matchMedia('(prefers-color-scheme: dark)');
    try {
        const stored = localStorage.getItem('ui:theme');
        if (stored === 'light' || stored === 'dark') preference.value = stored;
    } catch {
        preference.value = 'system';
    }
    applyTheme();
    media.addEventListener('change', applyTheme);
    ready.value = true;
});
onBeforeUnmount(() => media?.removeEventListener('change', applyTheme));
</script>
