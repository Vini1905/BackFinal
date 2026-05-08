<template>
  <button 
    v-bind="filteredAttrs"
    :type="type"
    :class="cn(
      'font-medium transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2', 
      variants[variant], 
      sizes[size],
      className,
      $attrs.class as string
    )"
    @click="$emit('click', $event)"
  >
    <slot />
  </button>
</template>

<script setup lang="ts">
import { useAttrs, computed } from 'vue';
import { cn } from '@/src/lib/utils';

defineOptions({
  inheritAttrs: false
});

interface Props {
  className?: string;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  type?: 'button' | 'submit' | 'reset';
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'primary',
  size: 'default',
  className: '',
  type: 'button'
});

const attrs = useAttrs();
const filteredAttrs = computed(() => {
  const { class: _, ...rest } = attrs;
  return rest;
});

defineEmits(['click']);

const variants = {
  primary: 'bg-orange-600 text-white hover:bg-orange-700 rounded-lg',
  secondary: 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg',
  danger: 'bg-red-600 text-white hover:bg-red-700 rounded-lg',
  ghost: 'bg-transparent text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg',
};

const sizes = {
  default: 'px-4 py-2',
  sm: 'px-3 py-1.5 text-sm',
  lg: 'px-6 py-3 text-lg',
  icon: 'w-12 h-12 p-0 rounded-full text-xl',
};

const { variant, size, className, type } = props;
</script>
