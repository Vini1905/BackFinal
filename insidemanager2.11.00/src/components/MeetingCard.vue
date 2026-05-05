<template>
  <Card 
    ref="cardRef"
    :class="cn(
      'p-5 border-l-4 border-l-orange-600 shadow-lg hover:shadow-xl transition-all dark:bg-gray-900',
      isHighlighted ? 'ring-2 ring-orange-500 scale-[1.02] z-10' : ''
    )"
  >
    <div class="flex justify-between items-start mb-4">
      <div class="space-y-1">
        <h4 class="font-black text-lg text-gray-900 dark:text-white tracking-tight">{{ reservation.title || 'Reunião' }}</h4>
        <div class="flex items-center gap-1.5 text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">
          <Building2 :size="10" />
          {{ (reservation as any).organization_name }}
        </div>
      </div>
      <div class="flex items-center gap-2">
        <Button 
          variant="ghost" 
          size="sm"
          @click="handleShare"
          class="text-gray-500 hover:text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-900/20 p-2 rounded-lg transition-all"
          title="Compartilhar Reserva"
        >
          <Check v-if="copied" :size="16" class="text-emerald-500" />
          <Share2 v-else :size="16" />
        </Button>
        <Button 
          v-if="isOwner"
          variant="ghost" 
          size="sm"
          @click="$emit('edit', reservation)"
          class="text-gray-500 hover:text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-900/20 p-2 rounded-lg transition-all"
          title="Editar Reserva"
        >
          <PenTool :size="16" />
        </Button>
        <Button 
          v-if="isOwner"
          variant="secondary" 
          size="sm"
          @click="$emit('delete', reservation.id)"
          class="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-red-900/30 dark:hover:bg-red-900/20 transition-all flex items-center gap-2"
        >
          <Trash2 :size="14" />
          <span>Cancelar Reunião</span>
        </Button>
      </div>
    </div>
    <div class="space-y-3 text-sm text-gray-600 dark:text-gray-400">
      <div class="flex items-center gap-3 bg-gray-50 dark:bg-gray-800 p-2 rounded-lg">
        <LayoutDashboard :size="16" class="text-orange-500" />
        <span class="font-bold dark:text-white">{{ reservation.room_name || 'Sala não encontrada' }}</span>
      </div>
      <div class="flex items-center gap-3 px-1">
        <CalendarIcon :size="16" class="text-gray-500 dark:text-gray-400" /> 
        <span>{{ safeFormat(reservation.start_time, "dd 'de' MMMM") }}</span>
      </div>
      <div class="flex items-center gap-3 px-1">
        <Clock :size="16" class="text-gray-500 dark:text-gray-400" /> 
        <span class="font-medium">
          {{ safeFormat(reservation.start_time, 'HH:mm') }} às {{ safeFormat(reservation.end_time, 'HH:mm') }}
        </span>
      </div>

      <div v-if="isOwner" class="flex items-center gap-3 px-1 text-orange-600 dark:text-orange-400">
        <Bell :size="16" />
        <div class="flex flex-col">
          <span class="text-[10px] font-black uppercase tracking-widest mb-1">Lembrete</span>
          <select 
            :value="reservation.reminder_minutes || 0"
            @change="handleUpdateReminder"
            class="bg-transparent border-none text-xs font-bold focus:ring-0 p-0 cursor-pointer hover:underline"
          >
            <option :value="0">Sem lembrete</option>
            <option :value="5">5 minutos antes</option>
            <option :value="15">15 minutos antes</option>
            <option :value="30">30 minutos antes</option>
            <option :value="60">1 hora antes</option>
          </select>
        </div>
      </div>
      <div v-else-if="reservation.reminder_minutes && reservation.reminder_minutes > 0" class="flex items-center gap-3 px-1 text-gray-500 dark:text-gray-400">
        <Bell :size="16" />
        <span class="text-xs font-bold uppercase tracking-tight">Lembrete: {{ reservation.reminder_minutes }} min antes</span>
      </div>
      
      <div v-if="reservation.resources && reservation.resources.length > 0" class="pt-2 border-t border-gray-100 dark:border-gray-800">
        <p class="text-[10px] font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2">Recursos Reservados</p>
        <div class="flex flex-wrap gap-1.5">
          <span 
            v-for="res in reservation.resources" 
            :key="res.id" 
            class="px-2.5 py-1 bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-300 rounded-md text-[10px] font-black uppercase tracking-wider border border-orange-100 dark:border-orange-800"
          >
            {{ res.name }}
          </span>
        </div>
      </div>

      <div v-if="reservation.access_code" class="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-2">
        <div class="flex items-center justify-between">
          <p class="text-[10px] font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
            <Share2 :size="10" />
            Link de Convidado
          </p>
          <button @click="copyMeetingLink" class="text-[10px] font-bold text-orange-600 hover:underline flex items-center gap-1">
            <Copy :size="10" /> {{ copiedLink ? 'Copiado!' : 'Copiar Link' }}
          </button>
        </div>
        <div class="p-2 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-100 dark:border-gray-700 flex items-center justify-between">
          <span class="text-[10px] font-mono font-bold text-gray-600 dark:text-gray-300">Código: {{ reservation.access_code }}</span>
          <a :href="meetingUrl" target="_blank" class="text-[10px] text-blue-600 hover:underline flex items-center gap-1">
            <ExternalLink :size="10" /> Abrir
          </a>
        </div>
      </div>

      <div class="pt-2 border-t border-gray-100 dark:border-gray-800 flex items-center gap-2">
        <div class="w-6 h-6 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden flex-shrink-0">
          <img v-if="(reservation as any).user_avatar_url" :src="(reservation as any).user_avatar_url" class="w-full h-full object-cover" />
          <div v-else class="w-full h-full flex items-center justify-center text-[10px] font-bold text-gray-500">
            {{ (reservation as any).user_name?.charAt(0) || '?' }}
          </div>
        </div>
        <span class="text-[10px] text-gray-500 italic">Agendado por {{ (reservation as any).user_name }}</span>
      </div>

      <div v-if="reservation.participants && reservation.participants.length > 0" class="pt-2 border-t border-gray-100 dark:border-gray-800">
        <p class="text-[10px] font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
          <Users :size="10" />
          Convidados ({{ reservation.participants.length }})
        </p>
        <div class="flex -space-x-2 overflow-hidden">
          <div 
            v-for="p in reservation.participants" 
            :key="p.id"
            class="inline-block h-6 w-6 rounded-full ring-2 ring-white dark:ring-gray-900 bg-gray-200 dark:bg-gray-700 overflow-hidden"
            :title="p.name"
          >
            <img v-if="p.avatar_url" :src="p.avatar_url" class="h-full w-full object-cover" />
            <div v-else class="h-full w-full flex items-center justify-center text-[8px] font-bold text-gray-500">
              {{ p.name.charAt(0) }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </Card>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { Calendar as CalendarIcon, Clock, LayoutDashboard, Trash2, Building2, Users, Share2, Check, Bell, PenTool, Copy, ExternalLink } from 'lucide-vue-next';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import Card from './Card.vue';
import Button from './Button.vue';
import type { Reservation } from '@/src/types';
import { cn } from '@/src/lib/utils';
import { api } from '@/src/services/api';

const props = defineProps<{
  reservation: Reservation;
  isOwner: boolean;
  isHighlighted?: boolean;
}>();

const cardRef = ref<any>(null);

onMounted(() => {
  if (props.isHighlighted && cardRef.value) {
    const el = cardRef.value.$el || cardRef.value;
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
});

const emit = defineEmits<{
  (e: 'delete', id: number): void;
  (e: 'edit', reservation: Reservation): void;
}>();

const copied = ref(false);
const copiedLink = ref(false);

const meetingUrl = computed(() => {
  return `${window.location.origin}/meeting/${props.reservation.id}`;
});

const copyMeetingLink = async () => {
  try {
    await navigator.clipboard.writeText(meetingUrl.value);
    copiedLink.value = true;
    setTimeout(() => {
      copiedLink.value = false;
    }, 2000);
  } catch (err) {
    console.error('Erro ao copiar link da reunião:', err);
  }
};

const handleShare = async () => {
  const url = `${window.location.origin}/?reservation=${props.reservation.id}`;
  try {
    await navigator.clipboard.writeText(url);
    copied.value = true;
    setTimeout(() => {
      copied.value = false;
    }, 2000);
  } catch (err) {
    console.error('Erro ao copiar link da reserva:', err);
  }
};

const handleUpdateReminder = async (e: any) => {
  const minutes = Number(e.target.value);
  try {
    await api.patch(`/reservations/${props.reservation.id}`, { reminder_minutes: minutes });
    // Atualiza localmente para feedback imediato
    props.reservation.reminder_minutes = minutes;
    // Dispara evento global para outros componentes saberem da mudança
    window.dispatchEvent(new CustomEvent('app:data_change', { detail: { type: 'reservation_updated' } }));
  } catch (err) {
    console.error('Erro ao atualizar lembrete:', err);
    alert('Erro ao atualizar lembrete');
  }
};

const safeFormat = (dateStr: string, formatStr: string) => {
  try {
    if (!dateStr) return 'Data inválida';
    const date = parseISO(dateStr);
    if (isNaN(date.getTime())) return 'Data inválida';
    return format(date, formatStr, { locale: ptBR });
  } catch (e) {
    return 'Erro na data';
  }
};
</script>
