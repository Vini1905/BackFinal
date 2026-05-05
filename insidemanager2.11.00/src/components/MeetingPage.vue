<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col items-center justify-center p-4">
    <div class="w-full max-w-md">
      <!-- Header -->
      <div class="text-center mb-8">
        <div class="inline-flex items-center justify-center w-16 h-16 bg-orange-600 rounded-2xl text-white shadow-xl shadow-orange-600/20 mb-4">
          <CalendarIcon :size="32" />
        </div>
        <h1 class="text-3xl font-black tracking-tighter text-gray-900 dark:text-white uppercase italic">InsideManager</h1>
        <p class="text-gray-500 dark:text-gray-400 font-medium">Acesso de Convidado</p>
      </div>

      <!-- Login Form -->
      <Card v-if="!meetingData" class="p-8 border-none shadow-2xl dark:bg-gray-900 animate-in fade-in zoom-in-95 duration-300">
        <div class="space-y-6">
          <div class="text-center">
            <h2 class="text-xl font-bold dark:text-white mb-2">Entrar na Reunião</h2>
            <p class="text-sm text-gray-500 dark:text-gray-400">Insira seu nome e o código de acesso fornecido pelo organizador.</p>
            <div class="mt-4 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-gray-100 dark:border-gray-800 text-left">
              <div class="flex items-center gap-2 mb-1">
                <ShieldCheck :size="14" class="text-orange-600" />
                <span class="text-[10px] font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest">O que é o código?</span>
              </div>
              <p class="text-[10px] text-gray-400 leading-tight">
                É uma chave de segurança única enviada pelo organizador para garantir a privacidade e segurança da reunião.
              </p>
            </div>
          </div>

          <form @submit.prevent="handleAccess" class="space-y-4">
            <Input 
              label="Seu Nome" 
              v-model="accessForm.name" 
              placeholder="Como deseja ser chamado?" 
              required 
            />
            <Input 
              label="Código de Acesso" 
              v-model="accessForm.access_code" 
              placeholder="Ex: AB12CD" 
              class="uppercase font-mono"
              required 
            />
            
            <ErrorDisplay :error="error" context="generic" />

            <Button type="submit" class="w-full h-12 text-lg shadow-lg shadow-orange-200 dark:shadow-none" :disabled="loading">
              <Loader2 v-if="loading" class="w-5 h-5 mr-2 animate-spin" />
              {{ loading ? 'Verificando...' : 'Acessar Reunião' }}
            </Button>
          </form>
        </div>
      </Card>

      <!-- Meeting Details -->
      <Card v-else class="p-8 border-none shadow-2xl dark:bg-gray-900 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div class="space-y-6">
          <div class="flex items-center justify-between">
            <div class="px-3 py-1 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300 rounded-full text-[10px] font-black uppercase tracking-widest">
              Acesso Autorizado
            </div>
            <span class="text-xs text-gray-400 font-medium">{{ meetingData.organization_name }}</span>
          </div>

          <div class="space-y-2">
            <div class="flex items-center gap-3">
              <h2 class="text-2xl font-black tracking-tight dark:text-white leading-tight">{{ meetingData.title }}</h2>
              <div class="px-2 py-0.5 bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300 rounded font-mono text-[10px] font-bold border border-orange-200 dark:border-orange-800">
                {{ accessForm.access_code }}
              </div>
            </div>
            <p class="text-sm text-gray-500 dark:text-gray-400">{{ meetingData.description || 'Sem descrição.' }}</p>
          </div>

          <div class="grid grid-cols-2 gap-4 py-4 border-y border-gray-100 dark:border-gray-800">
            <div class="space-y-1">
              <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Data</p>
              <div class="flex items-center gap-2 font-bold dark:text-white">
                <CalendarIcon :size="14" class="text-orange-500" />
                {{ formatDate(meetingData.start_time) }}
              </div>
            </div>
            <div class="space-y-1">
              <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Horário</p>
              <div class="flex items-center gap-2 font-bold dark:text-white">
                <Clock :size="14" class="text-orange-500" />
                {{ formatTime(meetingData.start_time) }} - {{ formatTime(meetingData.end_time) }}
              </div>
            </div>
          </div>

          <div class="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl border border-blue-100 dark:border-blue-800">
            <div class="flex items-center gap-2 mb-1">
              <ShieldCheck :size="14" class="text-blue-600" />
              <p class="text-[10px] font-black text-blue-700 dark:text-blue-300 uppercase tracking-widest">Segurança do Acesso</p>
            </div>
            <p class="text-[10px] text-blue-600 dark:text-blue-400 leading-relaxed">
              Esta reunião é protegida pelo código <span class="font-bold font-mono">{{ accessForm.access_code }}</span>. 
              Este código garante que apenas convidados autorizados possam visualizar os detalhes e acessar o link da chamada.
            </p>
          </div>

          <div class="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-2xl border border-orange-100 dark:border-orange-800">
            <div class="flex items-center gap-3 mb-2">
              <div class="p-2 bg-orange-600 text-white rounded-lg">
                <Building2 :size="18" />
              </div>
              <div>
                <p class="text-[10px] font-black text-orange-600 dark:text-orange-400 uppercase tracking-widest">Local / Sala</p>
                <p class="font-bold dark:text-white">{{ meetingData.room_name }}</p>
              </div>
            </div>
          </div>

          <div v-if="meetingData.google_meet_url" class="pt-4">
            <a 
              :href="meetingData.google_meet_url" 
              target="_blank"
              class="w-full h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl flex items-center justify-center gap-3 font-black text-lg shadow-xl shadow-blue-600/20 transition-all hover:-translate-y-1 active:translate-y-0"
            >
              <Video :size="24" />
              Entrar na Chamada de Vídeo
            </a>
          </div>

          <div class="text-center pt-4">
            <p class="text-xs text-gray-500">Olá, <span class="font-bold text-gray-900 dark:text-white">{{ meetingData.guest_name }}</span>! Você está acessando como convidado.</p>
            <button @click="meetingData = null" class="mt-4 text-[10px] font-bold text-gray-400 hover:text-orange-600 uppercase tracking-widest">Sair do Acesso</button>
          </div>
        </div>
      </Card>

      <!-- Footer -->
      <div class="mt-12 text-center">
        <p class="text-xs text-gray-400 font-medium">© 2026 InsideManager. Todos os direitos reservados.</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { Calendar as CalendarIcon, Clock, Building2, Video, Loader2, ChevronLeft, ShieldCheck } from 'lucide-vue-next';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { api } from '@/src/services/api';
import Card from './Card.vue';
import Input from './Input.vue';
import Button from './Button.vue';
import ErrorDisplay from './ErrorDisplay.vue';

const props = defineProps<{
  meetingId: string;
}>();

const loading = ref(false);
const error = ref('');
const meetingData = ref<any>(null);
const accessForm = ref({
  name: '',
  access_code: ''
});

const handleAccess = async () => {
  if (!accessForm.value.name || !accessForm.value.access_code) return;
  
  loading.value = true;
  error.value = '';
  
  try {
    const res = await api.post(`/public/meeting/${props.meetingId}/access`, {
      access_code: accessForm.value.access_code.toUpperCase(),
      name: accessForm.value.name
    });
    meetingData.value = res;
  } catch (err: any) {
    error.value = err.message || 'Código de acesso inválido ou erro ao acessar.';
  } finally {
    loading.value = false;
  }
};

const formatDate = (dateStr: string) => {
  if (!dateStr) return '';
  return format(parseISO(dateStr), "dd 'de' MMMM", { locale: ptBR });
};

const formatTime = (dateStr: string) => {
  if (!dateStr) return '';
  return format(parseISO(dateStr), 'HH:mm');
};
</script>
