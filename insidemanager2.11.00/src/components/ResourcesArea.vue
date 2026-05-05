<template>
  <div class="max-w-7xl mx-auto p-4 md:p-8 space-y-8">
    <header class="flex flex-col md:flex-row md:items-end justify-between gap-6">
      <div>
        <h1 class="text-3xl font-black text-gray-900 dark:text-white tracking-tighter">
          {{ categoryTab === 'general' ? 'Recursos Gerais' : 'Recursos de Sala' }}
        </h1>
        <p class="text-gray-500 dark:text-gray-400">
          {{ categoryTab === 'general' 
            ? 'Acompanhe a disponibilidade de equipamentos e materiais de uso comum' 
            : 'Equipamentos fixos vinculados a salas específicas' 
          }}
        </p>
      </div>
      
      <div class="flex items-center gap-4">
        <div class="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-2xl">
          <button 
            @click="categoryTab = 'general'"
            :class="cn(
              'px-4 py-2 rounded-xl text-xs font-black transition-all uppercase tracking-widest',
              categoryTab === 'general' ? 'bg-white dark:bg-gray-700 shadow-sm text-orange-600' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            )"
          >
            Uso Geral
          </button>
          <button 
            @click="categoryTab = 'room'"
            :class="cn(
              'px-4 py-2 rounded-xl text-xs font-black transition-all uppercase tracking-widest',
              categoryTab === 'room' ? 'bg-white dark:bg-gray-700 shadow-sm text-orange-600' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            )"
          >
            Para Salas
          </button>
        </div>

        <div class="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-2xl">
          <button 
            @click="activeTab = 'all'"
            :class="cn(
              'px-4 py-2 rounded-xl text-xs font-black transition-all uppercase tracking-widest',
              activeTab === 'all' ? 'bg-white dark:bg-gray-700 shadow-sm text-orange-600' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            )"
          >
            Todos
          </button>
          <button 
            @click="activeTab = 'my'"
            :class="cn(
              'px-4 py-2 rounded-xl text-xs font-black transition-all uppercase tracking-widest',
              activeTab === 'my' ? 'bg-white dark:bg-gray-700 shadow-sm text-orange-600' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            )"
          >
            Meus
          </button>
        </div>

        <div class="relative flex-1 md:w-64">
          <Search class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" :size="18" />
          <input 
            v-model="search"
            type="text" 
            placeholder="Buscar recurso..." 
            class="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl focus:ring-2 focus:ring-orange-500 outline-none transition-all dark:text-white text-sm"
          />
        </div>
      </div>
    </header>

    <div v-if="loading" class="py-20 text-center">
      <div class="w-12 h-12 border-4 border-orange-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
      <p class="text-gray-500 dark:text-gray-400 font-medium">Carregando recursos...</p>
    </div>

    <div v-else-if="!user.organization_id" class="py-20 text-center border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-[2.5rem]">
      <Building2 :size="48" class="mx-auto text-gray-300 mb-4" />
      <h3 class="text-xl font-bold dark:text-white mb-2">Sem Organização</h3>
      <p class="text-gray-500 dark:text-gray-400 max-w-md mx-auto">Você precisa estar vinculado a uma organização para visualizar os recursos gerais.</p>
      <Button @click="onNavigate('organizations')" class="mt-6">Ir para Organizações</Button>
    </div>

    <div v-else class="space-y-8">
      <!-- Status Filters -->
      <div class="flex flex-wrap items-center gap-3">
        <button 
          @click="statusFilter = 'all'"
          :class="cn(
            'px-4 py-2 rounded-xl text-xs font-black transition-all uppercase tracking-widest border-2',
            statusFilter === 'all' 
              ? 'bg-orange-600 border-orange-600 text-white shadow-lg shadow-orange-200 dark:shadow-none' 
              : 'bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800 text-gray-500 hover:border-orange-200'
          )"
        >
          Todos
        </button>
        <button 
          @click="statusFilter = 'available'"
          :class="cn(
            'px-4 py-2 rounded-xl text-xs font-black transition-all uppercase tracking-widest border-2',
            statusFilter === 'available' 
              ? 'bg-emerald-600 border-emerald-600 text-white shadow-lg shadow-emerald-200 dark:shadow-none' 
              : 'bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800 text-gray-500 hover:border-emerald-200'
          )"
        >
          Disponíveis
        </button>
        <button 
          @click="statusFilter = 'occupied'"
          :class="cn(
            'px-4 py-2 rounded-xl text-xs font-black transition-all uppercase tracking-widest border-2',
            statusFilter === 'occupied' 
              ? 'bg-red-600 border-red-600 text-white shadow-lg shadow-red-200 dark:shadow-none' 
              : 'bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800 text-gray-500 hover:border-red-200'
          )"
        >
          Ocupados
        </button>
        <button 
          @click="statusFilter = 'unavailable'"
          :class="cn(
            'px-4 py-2 rounded-xl text-xs font-black transition-all uppercase tracking-widest border-2',
            statusFilter === 'unavailable' 
              ? 'bg-gray-600 border-gray-600 text-white shadow-lg shadow-gray-200 dark:shadow-none' 
              : 'bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800 text-gray-500 hover:border-gray-400'
          )"
        >
          Indisponíveis
        </button>
      </div>

      <div v-if="finalFilteredResources.length === 0" class="py-20 text-center border-2 border-dashed border-gray-100 dark:border-gray-800 rounded-[2.5rem]">
        <Box :size="48" class="mx-auto text-gray-300 mb-4" />
        <p class="text-gray-500 dark:text-gray-400 italic">Nenhum recurso encontrado com estes filtros.</p>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        <Card 
          v-for="res in finalFilteredResources" 
          :key="res.id"
          :class="cn(
            'p-6 bg-white dark:bg-gray-900 border-none shadow-xl ring-1 transition-all duration-500 group',
            res.status === 'unavailable' ? 'ring-gray-100 dark:ring-gray-800 opacity-75 hover:ring-gray-500/30' :
            res.is_in_use ? 'ring-gray-100 dark:ring-gray-800 hover:ring-red-500/30' : 'ring-gray-100 dark:ring-gray-800 hover:ring-emerald-500/30'
          )"
        >
          <div class="flex items-start justify-between mb-6">
            <div :class="cn(
              'p-4 rounded-2xl group-hover:scale-110 transition-transform duration-500',
              res.status === 'unavailable' ? 'bg-gray-50 dark:bg-gray-800 text-gray-500' :
              res.is_in_use ? 'bg-red-50 dark:bg-red-900/20 text-red-600' : 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600'
            )">
              <component :is="getIconComponent(res.icon || 'Box')" :size="24" />
            </div>
            <div class="text-right flex flex-col items-end gap-2">
              <span :class="cn(
                'text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-lg',
                res.status === 'unavailable' ? 'bg-gray-100 dark:bg-gray-800 text-gray-500' :
                res.is_in_use ? 'bg-red-100 dark:bg-red-900/40 text-red-600' : 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600'
              )">
                {{ res.status === 'unavailable' ? 'Indisponível' : res.is_in_use ? 'Ocupado' : 'Livre' }}
              </span>
            </div>
          </div>
          
          <div class="space-y-4">
            <div>
              <h3 :class="cn(
                'font-black text-lg dark:text-white transition-colors',
                res.status === 'unavailable' ? 'group-hover:text-gray-600' :
                res.is_in_use ? 'group-hover:text-red-600' : 'group-hover:text-emerald-600'
              )">{{ res.name }}</h3>
              <p class="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">{{ res.description || 'Sem descrição.' }}</p>
            </div>
            
            <div class="pt-4 border-t border-gray-100 dark:border-gray-800 flex flex-col gap-3">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <div class="w-6 h-6 bg-orange-100 dark:bg-orange-900/40 rounded-full flex items-center justify-center text-orange-600">
                    <UserIcon :size="12" />
                  </div>
                  <span class="text-[10px] font-bold text-gray-600 dark:text-gray-400">{{ res.owner_name || 'N/A' }}</span>
                </div>
              </div>
              
              <div v-if="res.fixed_room_name" class="flex items-center gap-2">
                <div class="w-6 h-6 bg-blue-100 dark:bg-blue-900/40 rounded-full flex items-center justify-center text-blue-600">
                  <Home :size="12" />
                </div>
                <span class="text-[10px] font-bold text-gray-600 dark:text-gray-400">{{ res.fixed_room_name }}</span>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch } from 'vue';
import { format } from 'date-fns';
import { 
  Search, 
  Box, 
  Tv, 
  Laptop, 
  Projector, 
  Wifi, 
  Mic, 
  Monitor, 
  Cpu, 
  Layers,
  Building2,
  User as UserIcon,
  ChevronRight,
  Home
} from 'lucide-vue-next';
import { api } from '@/src/services/api';
import { cn } from '@/src/lib/utils';
import Card from './Card.vue';
import Button from './Button.vue';
import type { User, Resource } from '@/src/types';

const props = defineProps<{
  user: User;
  onNavigate: (page: string) => void;
}>();

const resources = ref<Resource[]>([]);
const loading = ref(true);
const search = ref('');
const activeTab = ref('all');
const categoryTab = ref<'general' | 'room'>('general');
const statusFilter = ref('all');

const canManage = computed(() => {
  // Admins e moderadores podem gerenciar tudo
  return props.user.role === 'admin' || props.user.org_role === 'owner' || props.user.org_role === 'moderator';
});

const fetchResources = async (isBackground = false) => {
  if (!props.user.organization_id) {
    loading.value = false;
    return;
  }
  
  if (!isBackground) loading.value = true;
  try {
    // Send current local time to server for accurate occupancy check
    const now = format(new Date(), "yyyy-MM-dd'T'HH:mm:ss");
    const response = await api.get(`/resources?limit=1000&now=${now}`);
    // Store all resources, we will filter them using computed properties
    resources.value = response.data || response;
    console.log('[Resources] Data fetched:', resources.value.length, 'items');
  } catch (err) {
    console.error('Erro ao buscar recursos:', err);
  } finally {
    if (!isBackground) loading.value = false;
  }
};

let refreshInterval: any = null;

const handleDataChange = () => {
  fetchResources(true);
};

onMounted(() => {
  fetchResources();
  window.addEventListener('app:data_change', handleDataChange);
  // Refresh every 30 seconds to update occupancy status as time passes
  refreshInterval = setInterval(() => fetchResources(true), 30000);
});

onUnmounted(() => {
  window.removeEventListener('app:data_change', handleDataChange);
  if (refreshInterval) clearInterval(refreshInterval);
});

const filteredResources = computed(() => {
  let base = resources.value;
  
  // Filter by category (General vs Room)
  const isRoom = categoryTab.value === 'room' ? 1 : 0;
  base = base.filter(r => r.is_room_resource === isRoom);

  if (activeTab.value === 'my') {
    base = base.filter(r => r.owner_id === props.user.id);
  }

  if (!search.value) return base;
  const s = search.value.toLowerCase();
  return base.filter(r => 
    r.name.toLowerCase().includes(s) || 
    (r.description && r.description.toLowerCase().includes(s))
  );
});

const finalFilteredResources = computed(() => {
  let base = filteredResources.value;
  
  if (statusFilter.value === 'available') {
    return base.filter(r => r.status !== 'unavailable' && !r.is_in_use);
  } else if (statusFilter.value === 'occupied') {
    return base.filter(r => r.status !== 'unavailable' && r.is_in_use);
  } else if (statusFilter.value === 'unavailable') {
    return base.filter(r => r.status === 'unavailable');
  }
  
  return base;
});

const getIconComponent = (name: string) => {
  const icons: Record<string, any> = {
    Box, Tv, Laptop, Projector, Wifi, Mic, Monitor, Cpu, Layers
  };
  return icons[name] || Box;
};
</script>
