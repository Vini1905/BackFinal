<template>
  <div 
    ref="root" 
    v-bind="filteredAttrs"
    :class="cn('bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl', $attrs.class as string, className)"
  >
    <slot />
  </div>
</template>

<script setup lang="ts">
import { ref, useAttrs, computed } from 'vue';
import { cn } from '@/src/lib/utils';

defineOptions({
  inheritAttrs: false
});

defineProps<{
  className?: string;
}>();

const attrs = useAttrs();
const filteredAttrs = computed(() => {
  const { class: _, ...rest } = attrs;
  return rest;
});

const root = ref<HTMLElement | null>(null);
defineExpose({ $el: root });
</script>
