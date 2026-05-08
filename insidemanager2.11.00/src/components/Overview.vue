<template>
  <div class="max-w-7xl mx-auto p-4 md:p-8 space-y-16">
    <header class="flex flex-col md:flex-row md:items-end justify-between gap-6">
      <div>
        <h1 class="text-3xl font-black text-gray-900 dark:text-white tracking-tighter">Dashboard</h1>
        <p class="text-gray-500 dark:text-gray-400">Visão geral do seu InsideManager</p>
      </div>
     
    </header>

    <div v-if="loading" class="p-8 text-center dark:text-gray-400">Carregando dashboard...</div>
    
    <div v-else class="space-y-16">
      <ErrorDisplay :error="generalError" class="mb-10" />
      

      <div class="grid grid-cols-1 md:grid-cols-3 gap-8 py-4">
        <!-- Agenda Semanal na Esquerda -->
        <div class="md:col-span-1">
          <Card class="p-6 h-full flex flex-col border-none shadow-xl bg-white dark:bg-gray-900 ring-1 ring-gray-100 dark:ring-gray-800">
            <div class="flex items-center justify-between mb-6">
              <h3 class="text-xl font-bold flex items-center gap-2 dark:text-white">
                <CalendarIcon :size="20" class="text-orange-600" />
                Agenda Semanal
              </h3>
              <div class="w-8 h-8 bg-orange-50 dark:bg-orange-900/20 rounded-full flex items-center justify-center text-orange-600">
                <Clock :size="16" />
              </div>
            </div>
            
            <div class="flex-1 overflow-y-auto space-y-8 pr-2 scrollbar-hide max-h-[650px]">
              <div v-for="(week, idx) in weeklyReservations" :key="idx" class="space-y-4">
                <div class="flex items-center justify-between sticky top-0 bg-white dark:bg-gray-900 py-2 z-10 border-b border-gray-100 dark:border-gray-800 mb-2">
                  <span class="text-[10px] font-black uppercase tracking-widest text-gray-400">
                    {{ idx === 0 ? 'Esta Semana' : idx === 1 ? 'Próxima Semana' : `Semana de ${format(week.start, 'dd/MM')}` }}
                  </span>
                  <span class="text-[10px] font-bold text-orange-600 bg-orange-50 dark:bg-orange-900/30 px-2 py-0.5 rounded-full">
                    {{ week.reservations.length }}
                  </span>
                </div>
                
                <div v-if="week.reservations.length === 0" class="py-8 text-center border border-dashed border-gray-100 dark:border-gray-800 rounded-3xl">
                  <p class="text-[10px] text-gray-400 italic">Nenhum compromisso</p>
                </div>
                
                <div 
                  v-for="res in week.reservations" 
                  :key="res.id"
                  class="p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/50 border border-transparent hover:border-orange-200 dark:hover:border-orange-800 hover:bg-white dark:hover:bg-gray-800 transition-all duration-300 group cursor-pointer shadow-sm hover:shadow-lg hover:scale-[1.02] hover:translate-x-1"
                  @click="onNavigate('meetings')"
                >
                  <div class="flex justify-between items-start mb-2">
                    <span class="text-xs font-bold dark:text-white group-hover:text-orange-600 transition-colors line-clamp-1">{{ res.title }}</span>
                    <span class="text-[10px] font-black text-orange-600 whitespace-nowrap ml-2">{{ format(parseISO(res.start_time!), 'HH:mm') }}</span>
                  </div>
                  <div class="flex items-center gap-2 text-[10px] text-gray-500 dark:text-gray-400">
                    <div class="flex items-center gap-1">
                      <LayoutDashboard :size="10" />
                      <span class="truncate max-w-[80px]">{{ res.room_name }}</span>
                    </div>
                    <span class="opacity-30">•</span>
                    <span class="capitalize">{{ format(parseISO(res.start_time!), 'EEE, dd/MM', { locale: ptBR }) }}</span>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>

        <!-- Calendário na Direita -->
        <div class="md:col-span-2">
          <MonthlyCalendar :reservations="allReservations" />
        </div>
      </div>


      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        <Card 
          v-for="(stat, i) in statCards" 
          :key="i"
          @click="onNavigate(stat.page)"
          class="p-8 border-none shadow-lg dark:bg-gray-900 transition-all duration-500 hover:scale-[1.05] hover:shadow-2xl cursor-pointer group relative overflow-hidden"
        >
          <!-- Shine Effect -->
          <div class="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:animate-[shine_1.5s_ease-in-out_infinite] pointer-events-none" />
          
          <div class="relative z-10">
            <div class="flex items-center justify-between mb-6">
              <div :class="cn('p-4 rounded-2xl transition-all duration-500 group-hover:scale-110 group-hover:rotate-6 group-hover:shadow-lg', stat.color)">
                <component :is="stat.icon" :size="28" />
              </div>
              <span class="text-4xl font-black tracking-tighter dark:text-white group-hover:text-orange-600 transition-all duration-500 transform group-hover:translate-x-[-4px]">{{ stat.value }}</span>
            </div>
            <div class="flex items-center justify-between">
              <p class="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest group-hover:text-gray-900 dark:group-hover:text-gray-200 transition-colors duration-500">{{ stat.label }}</p>
              <ChevronRight :size="14" class="text-gray-300 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all duration-500" />
            </div>
          </div>
        </Card>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <!-- Next Meeting -->
        <Card class="p-8 white dark:bg-gray-700 rounded-xl shadow-sm group-hover:bg-orange-600 group-hover:text-white transition-all">
          <div class="relative z-10">
            <h3 class="text-xl font-bold mb-6 flex items-center gap-2 text-black dark:text-white">
              <Clock :size="20" /> Próxima Reunião
            </h3>
            <div v-if="nextMeeting" class="space-y-6">
              <div>
                <h4 class="text-3xl font-black tracking-tighter mb-1">{{ nextMeeting.title }}</h4>
                <p class="text-orange-100 flex items-center gap-2">
                  <LayoutDashboard :size="16" /> {{ nextMeeting.room_name || 'Sala não encontrada' }}
                </p>
              </div>
              <div class="flex gap-8">
                <div>
                  <p class="text-[10px] font-black uppercase tracking-widest text-orange-200 mb-1">Data</p>
                  <p class="font-bold">{{ safeFormat(nextMeeting.start_time, "dd/MM/yyyy") }}</p>
                </div>
                <div>
                  <p class="text-[10px] font-black uppercase tracking-widest text-orange-200 mb-1">Horário</p>
                  <p class="font-bold">{{ safeFormat(nextMeeting.start_time, "HH:mm") }} - {{ safeFormat(nextMeeting.end_time, "HH:mm") }}</p>
                </div>
              </div>
              <div class="flex gap-4">
                <Button variant="secondary" class="flex-1" @click="onNavigate('meetings')">
                  Ver Detalhes
                </Button>
                <Button 
                  variant="secondary" 
                  class="flex-1 bg-transparent border-white/20 text-white hover:bg-white/10 hover:border-white/40"
                  @click="handleCancelNextMeeting"
                >
                  Cancelar
                </Button>
              </div>
            </div>
            <div v-else class="py-8 text-center">
              <p class="text-black mb-6 dark:text-white">Você não tem reuniões agendadas.</p>
              <Button variant="secondary" @click="onNavigate('rooms')">
                Agendar Agora
              </Button>
            </div>
          </div>
          <div class="absolute -bottom-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
        </Card>

        <!-- Quick Actions -->
        <Card class="p-8 border-none shadow-lg h-full dark:bg-gray-900">
          <h3 class="text-xl font-bold mb-6 dark:text-white">Ações Rápidas</h3>
          <div class="grid grid-cols-1 gap-4">
            <button 
              @click="onNavigate('rooms')"
              class="flex items-center justify-between p-4 rounded-2xl bg-gray-50 dark:bg-gray-800 hover:bg-orange-50 dark:hover:bg-orange-900/20 hover:text-orange-600 transition-all group"
            >
              <div class="flex items-center gap-4">
                <div class="p-3 bg-white dark:bg-gray-700 rounded-xl shadow-sm group-hover:bg-orange-600 group-hover:text-white transition-all">
                  <Plus :size="20" />
                </div>
                <div class="text-left">
                  <p class="font-bold dark:text-white group-hover:text-orange-600 transition-colors">Nova Reserva</p>
                  <p class="text-xs text-gray-500 dark:text-gray-400">Encontre uma sala disponível</p>
                </div>
              </div>
              <ChevronRight :size="20" class="text-gray-300 group-hover:text-orange-600" />
            </button>

            <button 
              @click="onNavigate('meetings')"
              class="flex items-center justify-between p-4 rounded-2xl bg-gray-50 dark:bg-gray-800 hover:bg-orange-50 dark:hover:bg-orange-900/20 hover:text-orange-600 transition-all group"
            >
              <div class="flex items-center gap-4">
                <div class="p-3 bg-white dark:bg-gray-700 rounded-xl shadow-sm group-hover:bg-orange-600 group-hover:text-white transition-all">
                  <Clock :size="20" />
                </div>
                <div class="text-left">
                  <p class="font-bold dark:text-white group-hover:text-orange-600 transition-colors">Reuniões</p>
                  <p class="text-xs text-gray-500 dark:text-gray-400">Veja seus agendamentos</p>
                </div>
              </div>
              <ChevronRight :size="20" class="text-gray-300 group-hover:text-orange-600" />
            </button>
          </div>
        </Card>
      </div>
    </div>
    
    <ConfirmModal 
      :show="showCancelConfirm"
      title="Cancelar Reunião"
      message="Deseja realmente cancelar sua próxima reunião agendada?"
      :loading="deleting"
      @confirm="confirmCancelNext"
      @cancel="showCancelConfirm = false"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, onUnmounted } from 'vue';
import { format, parseISO, startOfWeek, endOfWeek, isWithinInterval, addWeeks } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
  LayoutDashboard, 
  Box, 
  Clock, 
  Calendar as CalendarIcon, 
  ChevronRight, 
  Plus,
  Building2
} from 'lucide-vue-next';
import { cn } from '@/src/lib/utils';
import { api } from '@/src/services/api';
import Button from './Button.vue';
import Card from './Card.vue';
import MonthlyCalendar from './MonthlyCalendar.vue';
import ErrorDisplay from './ErrorDisplay.vue';
import ConfirmModal from './ConfirmModal.vue';
import type { User, Reservation } from '@/src/types';

const props = defineProps<{
  user: User;
  onNavigate: (page: string) => void;
}>();

const stats = ref({ rooms: 0, resources: 0, myMeetings: 0, totalMeetings: 0 });
const nextMeeting = ref<Reservation | null>(null);
const allReservations = ref<Reservation[]>([]);
const loading = ref(true);
const deleting = ref(false);
const generalError = ref<string | null>(null);
const showCancelConfirm = ref(false);

const statCards = computed(() => [
  { label: 'Salas Totais', value: stats.value.rooms, icon: LayoutDashboard, color: 'bg-orange-50 dark:bg-orange-900/20 text-orange-600', page: 'rooms' },
  { label: 'Recursos', value: stats.value.resources, icon: Box, color: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600', page: 'resources' },
  { label: 'Minhas Reuniões', value: stats.value.myMeetings, icon: Clock, color: 'bg-green-50 dark:bg-green-900/20 text-green-600', page: 'meetings' },
  { label: 'Total Reservas', value: stats.value.totalMeetings, icon: CalendarIcon, color: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600', page: 'meetings' }
]);

onMounted(() => {
  fetchStats();
  window.addEventListener('app:data_change', handleDataChange);
});

onUnmounted(() => {
  window.removeEventListener('app:data_change', handleDataChange);
});

const handleDataChange = () => {
  console.log('[Dashboard] Dados alterados no servidor, atualizando estatísticas...');
  fetchStats();
};

const handleCancelNextMeeting = () => {
  if (!nextMeeting.value) return;
  showCancelConfirm.value = true;
};

const confirmCancelNext = async () => {
  if (!nextMeeting.value || deleting.value) return;
  const id = nextMeeting.value.id;
  deleting.value = true;
  
  try {
    await api.delete(`/reservations/${id}`);
    showCancelConfirm.value = false;
    fetchStats();
    // Emitir evento global
    window.dispatchEvent(new CustomEvent('app:data_change', { detail: { type: 'reservation_deleted' } }));
  } catch (err: any) {
    console.error('Erro ao cancelar reunião:', err);
    generalError.value = err.message || 'Erro ao cancelar reunião';
  } finally {
    deleting.value = false;
  }
};

// Formatação segura de datas usando date-fns com suporte a português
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

const weeklyReservations = computed(() => {
  const now = new Date();
  const weeks = [];
  
  // Pre-calculate week intervals to avoid redundant calls
  const weekIntervals = Array.from({ length: 4 }, (_, i) => {
    const start = startOfWeek(addWeeks(now, i), { locale: ptBR });
    const end = endOfWeek(addWeeks(now, i), { locale: ptBR });
    return { start, end, reservations: [] as Reservation[] };
  });

  // Single pass over all reservations
  allReservations.value.forEach(res => {
    if (!res.start_time) return;
    const date = parseISO(res.start_time);
    
    for (const week of weekIntervals) {
      if (isWithinInterval(date, { start: week.start, end: week.end })) {
        week.reservations.push(res);
        break; // A reservation belongs to only one week
      }
    }
  });

  // Sort each week's reservations
  weekIntervals.forEach(week => {
    week.reservations.sort((a, b) => new Date(a.start_time!).getTime() - new Date(b.start_time!).getTime());
  });

  return weekIntervals;
});

const fetchStats = async () => {
  try {
    const [roomsResponse, resourcesResponse, resvResponse] = await Promise.all([
      api.get('/rooms?limit=1'), // Just to get the total count
      api.get('/resources?limit=1'), // Just to get the total count
      api.get('/reservations?limit=200') // Fetch enough for calendar/agenda
    ]);
    
    const reservations = resvResponse.data || resvResponse;
    const totalMeetings = resvResponse.total || (Array.isArray(reservations) ? reservations.length : 0);

    if (!Array.isArray(reservations)) {
      throw new Error('Dados de reservas inválidos recebidos do servidor');
    }

    allReservations.value = reservations;
    const myResv = reservations.filter((r: Reservation) => Number(r.user_id) === Number(props.user.id));
    const sortedMyResv = [...myResv].sort((a, b) => {
      const timeA = a.start_time ? new Date(a.start_time).getTime() : 0;
      const timeB = b.start_time ? new Date(b.start_time).getTime() : 0;
      return timeA - timeB;
    });
    const futureResv = sortedMyResv.find(r => r.start_time && new Date(r.start_time) > new Date());

    stats.value = {
      rooms: roomsResponse.total || (Array.isArray(roomsResponse) ? roomsResponse.length : 0),
      resources: resourcesResponse.total || (Array.isArray(resourcesResponse) ? resourcesResponse.length : 0),
      myMeetings: myResv.length,
      totalMeetings: totalMeetings
    };
    nextMeeting.value = futureResv || null;
    generalError.value = null;
  } catch (err: any) {
    console.error(err);
    generalError.value = err.message || 'Erro ao carregar dados';
  } finally {
    loading.value = false;
  }
};
</script>
