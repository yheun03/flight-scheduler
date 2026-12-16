<template>
    <div class="app-theme">
        <span class="app-theme__label">화면 테마</span>
        <div class="app-theme__toggle" role="group" aria-label="화면 테마">
            <button
                v-for="theme in themes"
                :key="theme.value"
                type="button"
                class="app-theme__button"
                :aria-pressed="preference === theme.value"
                :disabled="!ready"
                @click="selectTheme(theme.value)"
            >
                <component :is="theme.icon" :size="16" aria-hidden="true" />
                {{ theme.label }}
            </button>
        </div>
    </div>
</template>
<script setup lang="ts">
import { Sun, Moon } from 'lucide-vue-next';
type Theme = 'light' | 'dark';
const themes = [
    { value: 'light', label: '라이트', icon: Sun },
    { value: 'dark', label: '다크', icon: Moon },
] as const;
const preference = ref<Theme>('light');
const ready = ref(false);
function selectTheme(theme: Theme) {
    preference.value = theme;
    document.documentElement.dataset.theme = theme;
    try {
        localStorage.setItem('ui:theme', theme);
    } catch {
        // Keep the selected theme for this visit when storage is unavailable.
    }
}
onMounted(() => {
    preference.value = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    ready.value = true;
});
</script>
