<template>
  <div v-if="error" class="relative overflow-hidden p-4 rounded-2xl bg-white dark:bg-gray-900 border border-red-100 dark:border-red-900/30 shadow-xl shadow-red-500/5 group animate-in fade-in slide-in-from-top-2 duration-300">
    <!-- Red Accent Bar -->
    <div class="absolute left-0 top-0 bottom-0 w-1.5 bg-red-500"></div>
    
    <div class="flex items-start gap-4">
      <div class="p-2.5 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl ring-4 ring-red-50/50 dark:ring-red-900/10">
        <AlertCircle :size="20" class="animate-pulse" />
      </div>
      
      <div class="flex-1 min-w-0">
        <h4 class="text-sm font-black text-red-900 dark:text-red-100 uppercase tracking-tight mb-1">
          Ops! Algo deu errado
        </h4>
        <p class="text-xs font-medium text-red-700/80 dark:text-red-300/80 leading-relaxed mb-2">
          {{ parsedMessage || friendlyMessage }}
        </p>
        
        <button 
          v-if="rawError"
          @click="showDetails = !showDetails" 
          class="group/btn inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-red-500/60 hover:text-red-600 transition-colors"
        >
          {{ showDetails ? 'Ocultar Detalhes' : 'Ver Detalhes Técnicos' }}
          <div :class="cn('p-0.5 rounded-md bg-red-50 dark:bg-red-900/20 transition-transform duration-300', showDetails && 'rotate-180')">
            <ChevronDown :size="12" />
          </div>
        </button>
      </div>
    </div>
    
    <!-- Collapsible Technical Details -->
    <div 
      v-if="showDetails" 
      class="mt-4 p-3 bg-red-50/50 dark:bg-black/40 rounded-xl border border-red-100/50 dark:border-red-900/20 animate-in fade-in zoom-in-95 duration-200"
    >
      <div class="flex items-center gap-2 mb-2 text-[8px] font-black text-red-400 uppercase tracking-widest">
        <Terminal :size="10" /> Log do Servidor
      </div>
      <code class="block text-[10px] font-mono text-red-600 dark:text-red-400 break-all whitespace-pre-wrap leading-relaxed opacity-80">
        {{ rawError }}
      </code>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { AlertCircle, ChevronDown, Terminal } from 'lucide-vue-next';
import { cn } from '@/src/lib/utils';

const props = defineProps<{
  error: string | null;
  context?: 'login' | 'registration' | 'reservation' | 'admin' | 'generic';
}>();

const showDetails = ref(false);

const rawError = computed(() => props.error);

const parsedMessage = computed(() => {
  if (!props.error) return null;
  
  try {
    // Tenta parsear se for JSON
    const data = JSON.parse(props.error);
    if (data.error) return data.error;
    if (data.message) return data.message;
  } catch (e) {
    // Se não for JSON, apenas retorna o erro se for curto
    if (props.error.length < 100) return props.error;
  }
  return null;
});

const friendlyMessage = computed(() => {
  switch (props.context) {
    case 'login':
      return 'Não foi possível realizar o acesso. Verifique suas credenciais.';
    case 'registration':
      return 'Houve um problema ao processar seu cadastro. Tente novamente.';
    case 'reservation':
      return 'Não conseguimos concluir sua reserva no momento. Verifique a disponibilidade.';
    case 'admin':
      return 'Ocorreu um erro ao processar esta ação administrativa.';
    default:
      return 'Algo não saiu como esperado. Por favor, tente novamente em instantes.';
  }
});
</script>
