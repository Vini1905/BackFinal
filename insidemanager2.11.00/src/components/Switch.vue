<template>
  <div class="flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-gray-800/50 rounded-xl transition-colors duration-200">
    <div>
      <p class="text-sm font-bold dark:text-white">{{ label }}</p>
      <p v-if="description" class="text-xs text-gray-500">{{ description }}</p>
    </div>
    <button 
      type="button"
      @click="$emit('update:modelValue', !modelValue)"
      :class="cn(
        'w-12 h-6 rounded-full transition-all relative',
        modelValue ? 'bg-orange-600' : 'bg-gray-200 dark:bg-gray-700'
      )"
    >
      <div :class="cn(
        'absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow-sm',
        modelValue ? 'right-1' : 'left-1'
      )" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { cn } from '@/src/lib/utils';

defineProps<{
  modelValue: boolean;
  label: string;
  description?: string;
}>();

defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
}>();
</script>
