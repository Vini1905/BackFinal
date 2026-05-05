<template>
  <div class="max-w-7xl mx-auto p-4 md:p-8 space-y-8">
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
      <header>
        <h1 class="text-3xl font-black text-gray-900 dark:text-white tracking-tighter">Reuniões</h1>
        <p class="text-gray-500 dark:text-gray-400">Gerencie e acompanhe os agendamentos</p>
      </header>
      <div class="flex flex-col md:flex-row gap-4 w-full md:w-auto">
        <!-- Filtro por Organização -->
        <div class="relative w-full md:w-64">
          <Building2 :size="16" class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <select 
            v-model="selectedOrgId"
            class="pl-9 pr-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl text-sm focus:ring-2 focus:ring-orange-500 outline-none transition-all w-full shadow-sm appearance-none"
          >
            <option value="all">Todas as Empresas</option>
            <option v-for="org in userOrgs" :key="org.id" :value="org.id">
              {{ org.name }}
            </option>
          </select>
        </div>

        <!-- Busca -->
        <div class="relative group w-full md:w-72">
          <Search :size="16" class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-orange-500 transition-colors" />
          <input 
            v-model="searchQuery" 
            type="text" 
            placeholder="Pesquisar reuniões..."
            class="pl-9 pr-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl text-sm focus:ring-2 focus:ring-orange-500 outline-none transition-all w-full shadow-sm"
          />
        </div>
      </div>
    </div>

    <div v-if="loading" class="p-8 text-center dark:text-gray-400">Carregando reuniões...</div>

    <div v-else class="space-y-12">
      <div v-if="generalError" class="mb-6">
        <ErrorDisplay :error="generalError" />
      </div>

      <!-- Seção: Minhas Reuniões -->
      <section>
        <div class="flex items-center gap-2 mb-6">
          <UserIcon :size="20" class="text-orange-500" />
          <h2 class="text-xl font-bold text-gray-900 dark:text-white">Minhas Reuniões</h2>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div v-if="myMeetings.length === 0" class="col-span-full">
            <Card class="p-8 text-center bg-gray-50/50 dark:bg-gray-900/50 border-dashed border-2 border-gray-200 dark:border-gray-800">
              <p class="text-gray-500 dark:text-gray-400">Você não possui reuniões marcadas com os filtros atuais.</p>
            </Card>
          </div>
          
          <MeetingCard 
            v-for="resv in myMeetings" 
            :key="resv.id"
            :reservation="resv"
            :is-owner="true"
            :is-highlighted="resv.id === highlightedReservationId"
            @delete="handleDeleteReservation"
            @edit="openEditModal"
          />
        </div>
      </section>

      <!-- Seção: Reuniões da Organização -->
      <section>
        <div class="flex items-center gap-2 mb-6">
          <Building2 :size="20" class="text-blue-500" />
          <h2 class="text-xl font-bold text-gray-900 dark:text-white">Reuniões da Organização</h2>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div v-if="orgMeetings.length === 0" class="col-span-full">
            <Card class="p-8 text-center bg-gray-50/50 dark:bg-gray-900/50 border-dashed border-2 border-gray-200 dark:border-gray-800">
              <p class="text-gray-500 dark:text-gray-400">Nenhuma outra reunião encontrada na organização.</p>
            </Card>
          </div>
          
          <MeetingCard 
            v-for="resv in orgMeetings" 
            :key="resv.id"
            :reservation="resv"
            :is-owner="false"
            :is-highlighted="resv.id === highlightedReservationId"
            @delete="handleDeleteReservation"
            class="opacity-90"
          />
        </div>
      </section>

      <!-- Carregar Mais -->
      <div v-if="hasMore" class="flex justify-center pt-8">
        <Button 
          variant="secondary" 
          @click="loadMore" 
          :disabled="loadingMore"
          class="gap-2 px-8 py-6 rounded-2xl border-2 hover:border-orange-500 hover:text-orange-600 transition-all"
        >
          <Loader2 v-if="loadingMore" :size="20" class="animate-spin" />
          <ChevronDown v-else :size="20" />
          {{ loadingMore ? 'Carregando...' : 'Carregar mais reuniões' }}
        </Button>
      </div>
    </div>
    
    <ConfirmModal 
      :show="!!reservationToDelete"
      title="Cancelar Reunião"
      message="Tem certeza que deseja cancelar esta reunião? Esta ação não pode ser desfeita."
      :loading="deleting"
      @confirm="confirmDelete"
      @cancel="reservationToDelete = null"
    />

    <!-- Edit Reservation Modal -->
    <Teleport to="body">
      <div v-if="showEditModal && editingReservation" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
        <Card class="w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
          <div class="flex justify-between items-center mb-6 sticky top-0 bg-white dark:bg-gray-900 z-10 pb-2">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white">Editar Reunião</h2>
            <button @click="showEditModal = false" class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
              <X :size="24" />
            </button>
          </div>

          <form @submit.prevent="handleUpdateReservation" class="space-y-4">
            <Input 
              label="Título da Reunião" 
              placeholder="Ex: Alinhamento Semanal" 
              v-model="editTitle"
              required
            />
            
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input 
                label="Data (AAAA-MM-DD)" 
                type="text" 
                placeholder="2026-03-11"
                v-model="editDate"
                required
              />
              <Input 
                label="Início" 
                type="time" 
                v-model="editStart"
                required
              />
              <Input 
                label="Fim" 
                type="time" 
                v-model="editEnd"
                required
              />
            </div>

            <div class="space-y-2">
              <label class="text-sm font-black text-gray-400 uppercase tracking-widest">Lembrete</label>
              <select 
                v-model="editReminder"
                class="w-full p-3 bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl text-sm focus:ring-2 focus:ring-orange-500 outline-none appearance-none"
              >
                <option :value="0">Sem lembrete</option>
                <option :value="5">5 minutos antes</option>
                <option :value="15">15 minutos antes</option>
                <option :value="30">30 minutos antes</option>
                <option :value="60">1 hora antes</option>
              </select>
            </div>

            <ErrorDisplay v-if="editError" :error="editError" />

            <div class="flex gap-3 pt-4">
              <Button variant="secondary" class="flex-1" type="button" @click="showEditModal = false" :disabled="submitting">
                Cancelar
              </Button>
              <Button class="flex-1" type="submit" :disabled="submitting">
                <Loader2 v-if="submitting" class="w-4 h-4 mr-2 animate-spin" />
                {{ submitting ? 'Salvando...' : 'Salvar Alterações' }}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, onUnmounted, h, watch } from 'vue';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
  Search, 
  Building2, 
  User as UserIcon,
  ChevronDown,
  Loader2,
  X,
  ChevronLeft
} from 'lucide-vue-next';
import { api } from '@/src/services/api';
import Card from './Card.vue';
import MeetingCard from './MeetingCard.vue';
import ConfirmModal from './ConfirmModal.vue';
import ErrorDisplay from './ErrorDisplay.vue';
import Button from './Button.vue';
import Input from './Input.vue';
import type { User, Reservation, Organization } from '@/src/types';

const props = defineProps<{
  user: User;
  onNavigate: (page: string) => void;
  highlightedReservationId?: number | null;
}>();

// Estado reativo
const reservations = ref<Reservation[]>([]);
const userOrgs = ref<Organization[]>([]);
const loading = ref(true);
const loadingMore = ref(false);
const searchQuery = ref('');
const selectedOrgId = ref<string | number>('all');
const generalError = ref<string | null>(null);
const reservationToDelete = ref<number | null>(null);
const deleting = ref(false);

// Estado para edição
const showEditModal = ref(false);
const editingReservation = ref<Reservation | null>(null);
const editTitle = ref('');
const editDate = ref('');
const editStart = ref('');
const editEnd = ref('');
const editReminder = ref(0);
const editError = ref('');
const submitting = ref(false);

// Paginação
const page = ref(1);
const limit = ref(12);
const totalReservations = ref(0);
const hasMore = computed(() => reservations.value.length < totalReservations.value);

// Formatação segura de datas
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

// Minhas Reuniões
const myMeetings = computed(() => {
  return reservations.value.filter(r => Number(r.user_id) === Number(props.user.id));
});

// Reuniões da Organização (outros usuários)
const orgMeetings = computed(() => {
  return reservations.value.filter(r => Number(r.user_id) !== Number(props.user.id));
});

onMounted(() => {
  fetchData();
  window.addEventListener('app:data_change', handleDataChange);
});

onUnmounted(() => {
  window.removeEventListener('app:data_change', handleDataChange);
});

const handleDataChange = () => {
  fetchMeetings();
};

const fetchData = async () => {
  loading.value = true;
  await Promise.all([
    fetchMeetings(),
    fetchOrganizations()
  ]);
  loading.value = false;
};

const fetchMeetings = async (append = false) => {
  if (append) loadingMore.value = true;
  else {
    loading.value = true;
    page.value = 1;
  }

  try {
    const resvData = await api.get(`/reservations?page=${page.value}&limit=${limit.value}&search=${searchQuery.value}&orgId=${selectedOrgId.value}`);
    
    if (resvData.data) {
      if (append) {
        reservations.value = [...reservations.value, ...resvData.data];
      } else {
        reservations.value = resvData.data;
      }
      totalReservations.value = resvData.total;
    } else {
      // Fallback
      reservations.value = resvData;
      totalReservations.value = resvData.length;
    }
    generalError.value = null;
  } catch (err: any) {
    console.error('Erro ao buscar reuniões:', err);
    generalError.value = err.message || 'Erro ao carregar reuniões';
  } finally {
    loading.value = false;
    loadingMore.value = false;
  }
};

const loadMore = () => {
  if (loadingMore.value || !hasMore.value) return;
  page.value++;
  fetchMeetings(true);
};

// Watchers para filtros
let searchTimeout: any = null;
watch(searchQuery, () => {
  if (searchTimeout) clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    fetchMeetings();
  }, 500);
});

watch(selectedOrgId, () => {
  fetchMeetings();
});

const fetchOrganizations = async () => {
  try {
    const orgs = await api.get('/organizations/list');
    userOrgs.value = orgs;
  } catch (err) {
    console.error('Erro ao buscar organizações:', err);
  }
};

const handleDeleteReservation = (id: number) => {
  reservationToDelete.value = id;
};

const confirmDelete = async () => {
  if (!reservationToDelete.value || deleting.value) return;
  const id = reservationToDelete.value;
  deleting.value = true;
  
  try {
    await api.delete(`/reservations/${id}`);
    reservationToDelete.value = null;
    fetchMeetings();
    // Emitir evento global para atualizar outros componentes
    window.dispatchEvent(new CustomEvent('app:data_change', { detail: { type: 'reservation_deleted' } }));
  } catch (err: any) {
    console.error('Erro ao cancelar reunião:', err);
    generalError.value = err.message || 'Erro ao cancelar reunião';
  } finally {
    deleting.value = false;
  }
};

const openEditModal = (resv: Reservation) => {
  editingReservation.value = resv;
  editTitle.value = resv.title;
  const start = parseISO(resv.start_time);
  const end = parseISO(resv.end_time);
  editDate.value = format(start, 'yyyy-MM-dd');
  editStart.value = format(start, 'HH:mm');
  editEnd.value = format(end, 'HH:mm');
  editReminder.value = resv.reminder_minutes || 0;
  editError.value = '';
  showEditModal.value = true;
};

const handleUpdateReservation = async () => {
  if (!editingReservation.value) return;
  editError.value = '';
  submitting.value = true;

  const startTime = `${editDate.value}T${editStart.value}:00`;
  const endTime = `${editDate.value}T${editEnd.value}:00`;

  try {
    await api.put(`/reservations/${editingReservation.value.id}`, {
      room_id: editingReservation.value.room_id,
      start_time: startTime,
      end_time: endTime,
      title: editTitle.value,
      description: editingReservation.value.description,
      reminder_minutes: editReminder.value,
      // Mantemos os mesmos recursos e participantes por enquanto na edição simplificada
      resource_ids: editingReservation.value.resources?.map(r => r.id) || [],
      participant_ids: editingReservation.value.participants?.map(p => p.id) || [],
      invite_all: false
    });
    
    showEditModal.value = false;
    fetchMeetings();
    window.dispatchEvent(new CustomEvent('app:data_change', { detail: { type: 'reservation_updated' } }));
  } catch (err: any) {
    editError.value = err.message || 'Erro ao atualizar reunião';
  } finally {
    submitting.value = false;
  }
};
</script>
