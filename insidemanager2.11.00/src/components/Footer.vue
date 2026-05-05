<template>
  <footer class="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 py-12 mt-20">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-12">
        <div class="col-span-1 md:col-span-1 space-y-4">
          <div class="flex items-center gap-2">
            <div class="w-8 h-8 bg-orange-600 rounded-lg flex items-center justify-center text-white">
              <CalendarIcon :size="18" />
            </div>
            <span class="text-xl font-black tracking-tighter dark:text-white">InsideManager</span>
          </div>
          <p class="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
            Otimizando o uso de espaços corporativos com tecnologia e design inteligente.
          </p>
          <div class="flex items-center gap-4 pt-2">
            <a href="#" class="text-gray-500 dark:text-gray-400 hover:text-orange-600 transition-colors">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.045 4.126H5.089z"></path>
              </svg>
            </a>
            <a href="#" class="text-gray-500 dark:text-gray-400 hover:text-orange-600 transition-colors"><Linkedin :size="20" /></a>
            <a href="#" class="text-gray-500 dark:text-gray-400 hover:text-orange-600 transition-colors"><Github :size="20" /></a>
          </div>
        </div>

        <div>
          <h4 class="text-sm font-black uppercase tracking-widest text-gray-900 dark:text-white mb-6">Plataforma</h4>
          <ul class="space-y-4">
            <li><a href="#" @click.prevent="$emit('navigate', 'home')" class="text-sm text-gray-500 dark:text-gray-400 hover:text-orange-600 transition-colors">Início</a></li>
            <li><a href="#" @click.prevent="$emit('navigate', 'dashboard')" class="text-sm text-gray-500 dark:text-gray-400 hover:text-orange-600 transition-colors">Dashboard</a></li>
            <li><a href="#" @click.prevent="$emit('navigate', 'rooms')" class="text-sm text-gray-500 dark:text-gray-400 hover:text-orange-600 transition-colors">Salas</a></li>
            <li><a href="#" @click.prevent="$emit('navigate', 'meetings')" class="text-sm text-gray-500 dark:text-gray-400 hover:text-orange-600 transition-colors">Reuniões</a></li>
          </ul>
        </div>

        <div>
          <h4 class="text-sm font-black uppercase tracking-widest text-gray-900 dark:text-white mb-6">Suporte</h4>
          <ul class="space-y-4">
            <li><a href="#" @click.prevent="$emit('navigate', 'help')" class="text-sm text-gray-500 dark:text-gray-400 hover:text-orange-600 transition-colors">Central de Ajuda</a></li>
            <li><a href="#" @click.prevent="$emit('navigate', 'docs')" class="text-sm text-gray-500 dark:text-gray-400 hover:text-orange-600 transition-colors">Documentação</a></li>
            <li><a href="#" @click.prevent="$emit('navigate', 'status')" class="text-sm text-gray-500 dark:text-gray-400 hover:text-orange-600 transition-colors">Status do Sistema</a></li>
            <li><a href="#" @click.prevent="$emit('navigate', 'contact')" class="text-sm text-gray-500 dark:text-gray-400 hover:text-orange-600 transition-colors">Contato</a></li>
          </ul>
        </div>

        <div>
          <h4 class="text-sm font-black uppercase tracking-widest text-gray-900 dark:text-white mb-6">Legal</h4>
          <ul class="space-y-4">
            <li><a href="#" @click.prevent="$emit('navigate', 'privacy')" class="text-sm text-gray-500 dark:text-gray-400 hover:text-orange-600 transition-colors">Privacidade</a></li>
            <li><a href="#" @click.prevent="$emit('navigate', 'terms')" class="text-sm text-gray-500 dark:text-gray-400 hover:text-orange-600 transition-colors">Termos de Uso</a></li>
            <li><a href="#" @click.prevent="$emit('navigate', 'cookies')" class="text-sm text-gray-500 dark:text-gray-400 hover:text-orange-600 transition-colors">Cookies</a></li>
          </ul>
        </div>
      </div>

      <div class="border-t border-gray-100 dark:border-gray-800 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
        <p class="text-xs text-gray-500 dark:text-gray-400">
          © 2026 InsideManager. Todos os direitos reservados.
        </p>
        <div class="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
          Feito com 
          <button @click="triggerEasterEgg" class="relative focus:outline-none group">
            <Heart 
              :size="12" 
              :class="cn(
                'text-red-500 fill-red-500 transition-all duration-500 cursor-pointer',
                isAnimating ? 'scale-[3] rotate-[360deg]' : 'hover:scale-150'
              )" 
            />
            <!-- Floating hearts particles -->
            <div 
              v-for="p in particles" 
              :key="p.id" 
              class="absolute pointer-events-none text-red-500 animate-float-up"
              :style="{ left: p.x + 'px', top: p.y + 'px' }"
            >
              <Heart :size="8" class="fill-current" />
            </div>
          </button>
          para equipes produtivas.
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { Calendar as CalendarIcon, Linkedin, Github, Heart } from 'lucide-vue-next';
import { cn } from '@/src/lib/utils';

defineEmits(['navigate']);

const isAnimating = ref(false);
const particles = ref<Array<{ id: number, x: number, y: number }>>([]);

const triggerEasterEgg = () => {
  if (isAnimating.value) return;
  isAnimating.value = true;
  
  // Create particles
  for (let i = 0; i < 15; i++) {
    setTimeout(() => {
      const id = Date.now() + i;
      particles.value.push({
        id,
        x: (Math.random() - 0.5) * 60,
        y: (Math.random() - 0.5) * 60
      });
      
      // Cleanup particle
      setTimeout(() => {
        particles.value = particles.value.filter(p => p.id !== id);
      }, 1000);
    }, i * 30);
  }
  
  // Reset main animation
  setTimeout(() => {
    isAnimating.value = false;
  }, 1000);
};
</script>
