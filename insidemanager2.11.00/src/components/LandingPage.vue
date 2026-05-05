<template>
  <div class="min-h-screen font-sans selection:bg-orange-200 selection:text-orange-900 transition-colors duration-500 bg-white text-gray-900 dark:bg-gray-950 dark:text-white">
    <!-- Navbar -->
    <nav class="fixed top-0 w-full z-50 backdrop-blur-md bg-white/70 dark:bg-gray-950/70 border-b border-gray-100 dark:border-gray-800">
      <div class="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        <div @click="scrollToTop" class="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity">
          <div class="w-10 h-10 bg-orange-600 rounded-xl flex items-center justify-center text-white dark:shadow-none">
            <CalendarIcon :size="24" />
          </div>
          <span class="text-2xl font-black tracking-tighter">InsideManager</span>
        </div>
        <div class="flex items-center gap-6">
          <Button @click="onStart">Acessar Sistema</Button>
        </div>
      </div>
    </nav>

    <!-- Hero -->
    <section class="pt-40 pb-20 px-6">
      <div class="max-w-7xl mx-auto text-center">
        <div class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-orange-50 dark:bg-orange-900/20 text-orange-600 text-xs font-black uppercase tracking-widest mb-8">
          <div class="w-2 h-2 rounded-full bg-orange-600 animate-pulse" />
          Gestão de Espaços 2.9
        </div>
        <h1 class="text-6xl md:text-8xl font-black tracking-tighter leading-[0.9] mb-8">
          RESERVE O <span class="text-orange-600">FUTURO</span><br />DO SEU TRABALHO.
        </h1>
        <p class="text-xl text-gray-500 dark:text-gray-400 max-w-2xl mx-auto mb-12 font-medium">
          A plataforma definitiva para gerenciar salas de reunião, recursos e produtividade da sua equipe em tempo real.
        </p>
        <div class="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button @click="onStart" class="h-14 px-10 text-lg shadow-2xl shadow-orange-200 dark:shadow-none">Começar Agora</Button>
          <Button @click="() => { console.log('Demo button clicked'); onDemo(); }" variant="secondary" class="h-14 px-10 text-lg">Ver Demonstração</Button>
        </div>
      </div>
    </section>

    <!-- Features -->
    <section class="py-24 px-6 bg-gray-50 dark:bg-gray-900/50 relative overflow-hidden">
      <div class="max-w-7xl mx-auto">
        <div class="text-center mb-16">
          <h2 class="text-4xl md:text-5xl font-black tracking-tighter mb-4">TUDO O QUE VOCÊ PRECISA.</h2>
          <p class="text-gray-500 dark:text-gray-400 max-w-xl mx-auto">Uma solução completa para a gestão moderna de espaços de trabalho.</p>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <div 
            v-for="(feature, i) in features" 
            :key="i" 
            class="group p-10 bg-white dark:bg-gray-900 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 transition-all duration-500 hover:scale-[1.03] hover:shadow-2xl hover:shadow-orange-500/20 hover:border-orange-200 dark:hover:border-orange-900/30 cursor-default relative overflow-hidden"
          >
            <!-- Background Glow -->
            <div class="absolute -right-10 -top-10 w-32 h-32 bg-orange-500/15 rounded-full blur-3xl group-hover:bg-orange-500/25 transition-all duration-500" />
            
            <div class="relative z-10">
              <div class="w-16 h-16 bg-orange-100 dark:bg-orange-900/40 rounded-2xl flex items-center justify-center text-orange-600 mb-8 transition-all duration-500 group-hover:scale-110 group-hover:rotate-6 group-hover:bg-orange-600 group-hover:text-white">
                <component :is="feature.icon" :size="32" />
              </div>
              <h3 class="text-2xl font-black mb-4 tracking-tight group-hover:text-orange-600 transition-colors duration-300">{{ feature.title }}</h3>
              <p class="text-gray-500 dark:text-gray-400 leading-relaxed font-medium">{{ feature.desc }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- How it Works -->
    <section class="py-24 px-6 bg-white dark:bg-gray-950">
      <div class="max-w-7xl mx-auto">
        <div class="flex flex-col md:flex-row items-end justify-between mb-16 gap-8">
          <div class="max-w-2xl">
            <h2 class="text-4xl md:text-6xl font-black tracking-tighter leading-none mb-6">COMO FUNCIONA O <span class="text-orange-600">INSIDEMANAGER</span>?</h2>
            <p class="text-xl text-gray-500 dark:text-gray-400 font-medium">Três passos simples para transformar a gestão de espaços na sua empresa.</p>
          </div>
          <div class="hidden md:block h-px flex-1 bg-gray-100 dark:bg-gray-800 mx-8 mb-4" />
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-12">
          <div v-for="(step, i) in steps" :key="i" class="group">
            <div class="text-8xl font-black text-gray-200 dark:text-gray-800 mb-[-2rem] transition-colors duration-500 group-hover:text-orange-200 dark:group-hover:text-orange-800/50">
              0{{ i + 1 }}
            </div>
            <div class="relative z-10 pl-4">
              <h4 class="text-2xl font-black mb-4 tracking-tight">{{ step.title }}</h4>
              <p class="text-gray-500 dark:text-gray-400 leading-relaxed">{{ step.desc }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { 
  Calendar as CalendarIcon, 
  LayoutDashboard, 
  Clock, 
  ShieldCheck, 
  Bell, 
  Building2, 
  BarChart3
} from 'lucide-vue-next';
import { cn } from '@/src/lib/utils';
import Button from './Button.vue';

defineProps<{
  onStart: () => void;
  onDemo: () => void;
}>();

const features = [
  { icon: LayoutDashboard, title: 'Gestão Visual', desc: 'Visualize a ocupação das salas em um dashboard intuitivo e moderno com calendário integrado.' },
  { icon: Clock, title: 'Tempo Real', desc: 'Atualizações instantâneas de disponibilidade e recursos para sua equipe nunca perder uma reunião.' },
  { icon: ShieldCheck, title: 'Controle Total', desc: 'Painel administrativo completo para gerenciar usuários, salas, permissões e políticas de uso.' },
  { icon: Bell, title: 'Notificações', desc: 'Alertas automáticos por e-mail e push para lembretes de reuniões e confirmações de reserva.' },
  { icon: Building2, title: 'Multi-Org', desc: 'Gerencie múltiplas organizações e unidades de negócio em uma única conta centralizada.' },
  { icon: BarChart3, title: 'Relatórios', desc: 'Analise métricas de uso, horários de pico e otimize a utilização dos seus espaços físicos.' }
];

const steps = [
  { title: 'Cadastre sua Organização', desc: 'Crie um perfil para sua empresa e defina as salas e recursos disponíveis para reserva.' },
  { title: 'Convide sua Equipe', desc: 'Adicione membros e defina níveis de acesso para que todos possam agendar espaços.' },
  { title: 'Reserve e Produza', desc: 'Sua equipe agora pode reservar salas em segundos, eliminando conflitos de agenda.' }
];
const scrollToTop = () => {
  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
};
</script>
