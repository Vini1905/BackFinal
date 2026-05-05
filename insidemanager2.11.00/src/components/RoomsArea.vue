<template>
  <div class="max-w-7xl mx-auto p-4 md:p-8 space-y-8">
    <header class="flex flex-col md:flex-row md:items-end justify-between gap-4">
      <div>
        <h1 class="text-3xl font-black text-gray-900 dark:text-white tracking-tighter">Salas Disponíveis</h1>
        <p class="text-gray-500 dark:text-gray-400">Escolha o melhor ambiente para sua produtividade</p>
      </div>
      
      <div class="flex items-center gap-2">
        <div class="relative flex-1 md:w-64">
          <Search class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" :size="18" />
          <input 
            type="text" 
            v-model="search"
            placeholder="Buscar sala ou local..."
            class="w-full pl-10 pr-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl text-sm focus:ring-2 focus:ring-orange-500 outline-none transition-all"
          />
        </div>
        <button 
          @click="showFilters = !showFilters"
          :class="cn(
            'p-2 rounded-xl border transition-all flex items-center gap-2 text-sm font-bold',
            showFilters 
              ? 'bg-orange-600 border-orange-600 text-white' 
              : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:border-orange-200'
          )"
        >
          <Filter :size="18" />
          <span class="hidden md:inline">Filtros</span>
        </button>
      </div>
    </header>

    <!-- Filters Panel -->
    <Motion 
      v-if="showFilters"
      as="div"
      :initial="{ height: 0, opacity: 0 }"
      :animate="{ height: 'auto', opacity: 1 }"
      :exit="{ height: 0, opacity: 0 }"
      class="overflow-hidden"
    >
      <Card class="p-4 bg-gray-50 dark:bg-gray-900/50 border-none grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="space-y-1.5">
          <label class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Tipo de Sala</label>
          <select 
            v-model="filterType"
            class="w-full p-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:ring-2 focus:ring-orange-500 outline-none"
          >
            <option value="all">Todos os tipos</option>
            <option value="physical">Física</option>
            <option value="virtual">Virtual</option>
          </select>
        </div>
        <div class="space-y-1.5">
          <label class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Capacidade Mínima</label>
          <select 
            v-model="filterCapacity"
            class="w-full p-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:ring-2 focus:ring-orange-500 outline-none"
          >
            <option :value="0">Qualquer capacidade</option>
            <option :value="2">2+ pessoas</option>
            <option :value="5">5+ pessoas</option>
            <option :value="10">10+ pessoas</option>
            <option :value="20">20+ pessoas</option>
          </select>
        </div>
        <div class="flex items-end">
          <button 
            @click="search = ''; filterType = 'all'; filterCapacity = 0;"
            class="text-xs font-bold text-orange-600 hover:text-orange-700 underline underline-offset-4 px-2 py-2"
          >
            Limpar todos os filtros
          </button>
        </div>
      </Card>
    </Motion>

    <div v-if="loading" class="flex flex-col items-center justify-center py-20 space-y-4">
      <Loader2 class="w-10 h-10 text-orange-600 animate-spin" />
      <p class="text-gray-500 dark:text-gray-400 font-medium animate-pulse">Carregando salas e disponibilidade...</p>
    </div>

    <div v-else-if="!user.organization_id && user.role !== 'admin'" class="py-20 text-center space-y-6">
      <div class="w-20 h-20 bg-blue-100 dark:bg-blue-900/30 rounded-3xl flex items-center justify-center text-blue-600 mx-auto">
        <Building2 :size="40" />
      </div>
      <div class="max-w-md mx-auto space-y-2">
        <h3 class="text-2xl font-black dark:text-white tracking-tighter">Acesso Restrito</h3>
        <p class="text-gray-500 dark:text-gray-400">Você precisa estar vinculado a uma organização para visualizar e reservar salas.</p>
      </div>
      <Button @click="onNavigate('organizations')">Configurar Organização</Button>
    </div>

    <div v-else>
      <div v-if="rooms.length === 0" class="py-20 text-center space-y-4">
        <div class="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center text-gray-400 mx-auto">
          <Search :size="32" />
        </div>
        <p class="text-gray-500 dark:text-gray-400 font-medium">Nenhuma sala encontrada com os filtros selecionados.</p>
        <Button variant="secondary" @click="search = ''; filterType = 'all'; filterCapacity = 0;">Limpar Filtros</Button>
      </div>

      <div v-else class="space-y-8">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card 
            v-for="(room, idx) in rooms" 
            :key="room.id"
            class="h-full flex flex-col hover:shadow-xl hover:shadow-orange-100 dark:hover:shadow-none transition-all border-none shadow-lg overflow-hidden"
          >
            <div class="h-48 bg-gray-100 dark:bg-gray-800 relative overflow-hidden">
              <img 
                :src="room.image_url || 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=1000'" 
                :alt="room.name" 
                class="w-full h-full object-cover transition-transform duration-500 hover:scale-110"
                referrerPolicy="no-referrer"
                loading="lazy"
              />
              <div :class="cn(
                'absolute top-3 right-3 backdrop-blur px-3 py-1.5 rounded-full text-xs font-black shadow-sm',
                room.type === 'virtual' ? 'bg-purple-600 text-white' : 'bg-white/90 dark:bg-gray-900/90 text-orange-600'
              )">
                {{ room.type === 'virtual' ? 'VIRTUAL' : `${room.capacity} PESSOAS` }}
              </div>
              <div :class="cn(
                'absolute bottom-3 left-3 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest text-white shadow-lg flex items-center gap-2',
                getRoomAvailability(room.id).color
              )">
                <div class="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                {{ getRoomAvailability(room.id).label }}
              </div>
              
              <!-- Cancel button if occupied by current user -->
              <button 
                v-if="getRoomAvailability(room.id).status === 'occupied' && Number(getRoomAvailability(room.id).currentReservation?.user_id) === Number(user.id)"
                @click.stop="handleDeleteReservation(getRoomAvailability(room.id).currentReservation.id)"
                class="absolute bottom-3 right-3 bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest shadow-lg flex items-center gap-1.5 transition-all active:scale-95"
              >
                <Trash2 :size="10" /> Cancelar
              </button>
            </div>
            <div class="p-5 flex-1 flex flex-col">
              <div class="flex justify-between items-start mb-1">
                <h3 class="text-xl font-bold text-gray-900 dark:text-white">{{ room.name }}</h3>
                <button 
                  @click="handleShareRoom(room)" 
                  class="p-2 text-gray-500 dark:text-gray-400 hover:text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-900/20 rounded-full transition-all"
                  title="Compartilhar Sala"
                >
                  <Check v-if="copiedId === room.id" :size="18" class="text-emerald-500" />
                  <Share2 v-else :size="18" />
                </button>
              </div>
              <p class="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-1.5 mb-3">
                <component :is="room.type === 'virtual' ? Globe : MapPin" :size="14" class="text-orange-500" /> {{ room.location }}
              </p>
              
              <!-- Availability Timeline -->
              <div class="mb-6">
                <div class="flex justify-between items-center mb-2">
                  <span class="text-[10px] font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest">Disponibilidade Hoje</span>
                  <span class="text-[10px] font-bold text-gray-500">{{ getRoomAvailability(room.id).reservations.length }} reuniões</span>
                </div>
                <div class="h-2 w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden flex">
                  <div 
                    v-for="(status, slotIdx) in getRoomTimeline(room.id)" 
                    :key="slotIdx"
                    :class="cn(
                      'flex-1 border-r border-white/10 last:border-none',
                      status === 'reserved' ? 'bg-orange-500' : 'bg-emerald-400/30'
                    )"
                    :title="getSlotTitle(slotIdx)"
                  />
                </div>
                <div class="flex justify-between mt-1 px-0.5">
                  <span class="text-[8px] text-gray-500 dark:text-gray-400 font-bold">08h</span>
                  <span class="text-[8px] text-gray-500 dark:text-gray-400 font-bold">14h</span>
                  <span class="text-[8px] text-gray-500 dark:text-gray-400 font-bold">20h</span>
                </div>
              </div>

              <p class="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mb-6 leading-relaxed">{{ room.description }}</p>
              
              <div v-if="room.google_meet_url" class="mb-4">
                <a 
                  :href="room.google_meet_url" 
                  target="_blank" 
                  class="flex items-center justify-center gap-2 w-full py-2 px-4 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-xl text-sm font-bold hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-all border border-blue-100 dark:border-blue-800"
                >
                  <Video :size="16" /> Entrar no Google Meet
                </a>
              </div>

              <div class="mt-auto">
                <Button 
                  class="w-full h-11 shadow-lg shadow-orange-100 dark:shadow-none" 
                  @click="openReservationModal(room)"
                >
                  Agendar Agora
                </Button>
              </div>
            </div>
          </Card>
        </div>

        <!-- Load More -->
        <div v-if="page < totalPages" class="flex justify-center pt-8">
          <Button 
            variant="secondary" 
            @click="loadMore" 
            :disabled="loadingMore"
            class="px-8"
          >
            <Loader2 v-if="loadingMore" class="w-4 h-4 mr-2 animate-spin" />
            {{ loadingMore ? 'Carregando mais...' : 'Carregar mais salas' }}
          </Button>
        </div>
      </div>
    </div>

    <!-- Reservation Modal -->
    <Teleport to="body">
      <div v-if="showReservationModal && selectedRoom" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
        <Card class="w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
          <!-- Success State -->
          <div v-if="createdReservation" class="space-y-6 py-4 animate-in fade-in zoom-in-95 duration-300">
            <div class="text-center">
              <div class="w-16 h-16 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-full flex items-center justify-center mx-auto mb-4">
                <Check :size="32" />
              </div>
              <h2 class="text-2xl font-black tracking-tight dark:text-white uppercase italic">Reserva Confirmada!</h2>
              <p class="text-gray-500 dark:text-gray-400">Sua reunião foi agendada com sucesso.</p>
            </div>

            <div class="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-2xl border border-orange-100 dark:border-orange-800 space-y-4">
              <div class="flex items-center justify-between">
                <span class="text-[10px] font-black text-orange-600 uppercase tracking-widest flex items-center gap-1.5">
                  <Share2 :size="10" /> Link da Reunião
                </span>
                <button @click="copyLink(createdReservation.id)" class="text-[10px] font-bold text-orange-600 hover:underline flex items-center gap-1">
                  <Check v-if="copiedLinkId === createdReservation.id" :size="10" class="text-emerald-500" />
                  <Copy v-else :size="10" /> 
                  {{ copiedLinkId === createdReservation.id ? 'Copiado!' : 'Copiar Link' }}
                </button>
              </div>
              <p class="text-xs font-mono font-bold text-gray-600 dark:text-gray-300 truncate bg-white/50 dark:bg-black/20 p-2 rounded-lg border border-orange-100/50 dark:border-orange-800/50">
                {{ getMeetingUrl(createdReservation.id) }}
              </p>
              
              <div class="pt-4 border-t border-orange-100 dark:border-orange-800">
                <div class="flex items-center justify-between mb-2">
                  <span class="text-[10px] font-black text-orange-600 uppercase tracking-widest flex items-center gap-1.5">
                    <ShieldCheck :size="10" /> Código de Acesso
                  </span>
                  <span class="text-xl font-mono font-black text-gray-900 dark:text-white bg-white dark:bg-gray-800 px-3 py-1 rounded-lg shadow-sm border border-orange-200 dark:border-orange-700">
                    {{ createdReservation.access_code }}
                  </span>
                </div>
                
                <div class="mt-3 p-3 bg-white/60 dark:bg-black/20 rounded-xl border border-orange-100/50 dark:border-orange-800/50">
                  <p class="text-[10px] text-gray-500 dark:text-gray-400 leading-relaxed italic">
                    <span class="font-bold text-orange-600 dark:text-orange-400">Importante:</span> Este código é obrigatório para que convidados externos acessem a reunião. Ele garante que apenas pessoas autorizadas visualizem os detalhes do agendamento.
                  </p>
                </div>
              </div>
            </div>

            <div class="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl border border-blue-100 dark:border-blue-800">
              <p class="text-[10px] text-blue-700 dark:text-blue-300 font-medium">
                Compartilhe o link e o código acima com seus convidados externos para que eles possam acessar a reunião.
              </p>
            </div>

            <Button class="w-full h-12 font-bold" @click="closeModal">
              Fechar
            </Button>
          </div>

          <!-- Form State -->
          <template v-else>
            <div class="flex justify-between items-center mb-6 sticky top-0 bg-white dark:bg-gray-900 z-10 pb-2">
              <h2 class="text-2xl font-bold text-gray-900 dark:text-white">Reservar {{ selectedRoom.name }}</h2>
              <button @click="showReservationModal = false" class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                <ChevronLeft :size="24" />
              </button>
            </div>

            <form @submit.prevent="handleCreateReservation" class="space-y-4">
            <Input 
              label="Título da Reunião" 
              placeholder="Ex: Alinhamento Semanal" 
              v-model="resTitle"
              required
            />
            
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input 
                label="Data (AAAA-MM-DD)" 
                type="text" 
                placeholder="2026-03-11"
                v-model="resDate"
                required
              />
              <Input 
                label="Início" 
                type="time" 
                v-model="resStart"
                required
              />
              <Input 
                label="Fim" 
                type="time" 
                v-model="resEnd"
                required
              />
            </div>

            <div class="space-y-2">
              <label class="text-sm font-black text-gray-400 uppercase tracking-widest">Lembrete</label>
              <select 
                v-model="resReminder"
                class="w-full p-3 bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl text-sm focus:ring-2 focus:ring-orange-500 outline-none appearance-none"
              >
                <option :value="0">Sem lembrete</option>
                <option :value="5">5 minutos antes</option>
                <option :value="15">15 minutos antes</option>
                <option :value="30">30 minutos antes</option>
                <option :value="60">1 hora antes</option>
              </select>
            </div>

            <ErrorDisplay :error="resError" context="reservation" />

            <div v-if="selectedRoom.type !== 'virtual'" class="space-y-3">
              <div class="flex justify-between items-center">
                <label class="text-sm font-black text-gray-400 uppercase tracking-widest">Recursos Adicionais</label>
                <span v-if="resDate && resStart && resEnd" class="text-[10px] text-gray-400">Verificando disponibilidade para o horário...</span>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <label 
                  v-for="res in filteredResources" 
                  :key="res.id" 
                  :class="cn(
                    'flex flex-col items-center justify-center gap-3 p-4 border-2 rounded-2xl transition-all duration-200 group relative',
                    isResourceTaken(res.id)
                      ? 'border-gray-100 bg-gray-50 dark:bg-gray-800/50 cursor-not-allowed opacity-60'
                      : resResources.includes(res.id) 
                        ? 'border-orange-600 bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-300' 
                        : 'border-gray-100 dark:border-gray-800 hover:border-orange-200 dark:hover:border-orange-900/40 text-gray-500 dark:text-gray-400'
                  )"
                >
                  <div v-if="res.quantity > 1" class="absolute -top-2 -right-2 px-1.5 py-0.5 bg-orange-600 text-white text-[10px] font-bold rounded-full shadow-sm z-20">
                    {{ getAvailableQuantity(res.id) }}/{{ res.quantity }}
                  </div>
                  <input 
                    type="checkbox" 
                    class="hidden"
                    :value="res.id"
                    v-model="resResources"
                    :disabled="isResourceTaken(res.id)"
                  />
                  <div :class="cn(
                    'p-2 rounded-xl transition-colors',
                    isResourceTaken(res.id)
                      ? 'bg-gray-200 dark:bg-gray-700 text-gray-400'
                      : resResources.includes(res.id) 
                        ? 'bg-orange-600 text-white' 
                        : 'bg-gray-100 dark:bg-gray-800 group-hover:bg-orange-100 dark:group-hover:bg-orange-900/40'
                  )">
                    <component :is="getResourceIcon(res)" :size="18" />
                  </div>
                  <div class="text-center">
                    <span class="text-xs font-bold uppercase tracking-tight block">{{ res.name }}</span>
                    <span v-if="res.fixed_room_id" class="text-[9px] text-blue-500 font-bold uppercase tracking-tighter">Fixo nesta sala</span>
                  </div>
                  
                  <!-- Badge de Indisponível -->
                  <div v-if="isResourceTaken(res.id)" class="absolute inset-0 bg-white/60 dark:bg-gray-950/60 backdrop-blur-[1px] flex items-center justify-center rounded-2xl z-10 group/taken">
                    <div class="bg-red-600 text-white text-[10px] font-black px-3 py-1 rounded-full shadow-lg transform -rotate-12">
                      INDISPONÍVEL
                    </div>
                    
                    <!-- Tooltip de Detalhes -->
                    <div class="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-gray-900 text-white text-[10px] rounded-lg opacity-0 group-hover/taken:opacity-100 transition-opacity pointer-events-none z-20 shadow-xl">
                      <p class="font-bold mb-1">Em uso por:</p>
                      <p class="text-gray-300">{{ getResourceUsageInfo(res.id)?.user_name || 'Outro usuário' }}</p>
                      <p class="text-gray-400 mt-1 italic">Na sala: {{ getResourceUsageInfo(res.id)?.room_name || 'N/A' }}</p>
                      <div class="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-gray-900"></div>
                    </div>
                  </div>
                </label>
              </div>
            </div>

            <div class="space-y-3">
              <div class="flex justify-between items-center">
                <label class="text-sm font-black text-gray-400 uppercase tracking-widest">Convidados</label>
                <div class="flex items-center gap-2">
                  <span class="text-[10px] text-gray-400">Convidar todos</span>
                  <input type="checkbox" v-model="inviteAll" class="rounded border-gray-300 text-orange-600 focus:ring-orange-500" />
                </div>
              </div>

              <div v-if="!inviteAll" class="space-y-2">
                <div class="flex flex-wrap gap-2 mb-2">
                  <div 
                    v-for="userId in resParticipants" 
                    :key="userId"
                    class="flex items-center gap-1 bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 px-2 py-1 rounded-full text-xs font-bold"
                  >
                    {{ orgUsers.find(u => u.id === userId)?.name }}
                    <button @click="resParticipants = resParticipants.filter(id => id !== userId)" class="hover:text-orange-900">
                      <X :size="12" />
                    </button>
                  </div>
                </div>
                
                <div class="relative">
                  <select 
                    class="w-full p-3 bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl text-sm focus:ring-2 focus:ring-orange-500 outline-none appearance-none"
                    @change="(e: any) => { if(e.target.value) { resParticipants.push(Number(e.target.value)); e.target.value = ''; } }"
                  >
                    <option value="">Selecionar participante...</option>
                    <option 
                      v-for="u in orgUsers.filter(u => !resParticipants.includes(u.id))" 
                      :key="u.id" 
                      :value="u.id"
                    >
                      {{ u.name }} ({{ u.email }})
                    </option>
                  </select>
                  <div class="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                    <UserPlus :size="16" />
                  </div>
                </div>
              </div>
              <div class="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-xl flex items-center gap-3">
                <Users class="text-blue-600 dark:text-blue-400" :size="20" />
                <p class="text-xs text-blue-700 dark:text-blue-300 font-medium">Todos os membros da organização receberão um convite.</p>
              </div>

              <!-- Convidados Externos -->
              <div class="space-y-3 pt-4 border-t border-gray-100 dark:border-gray-800">
                <div class="flex items-center justify-between">
                  <label class="text-sm font-black text-gray-400 uppercase tracking-widest">Convidados Externos</label>
                  <span class="text-[10px] text-gray-400 italic">Receberão link e código</span>
                </div>
                
                <div v-if="guestNames.length > 0" class="flex flex-wrap gap-2 mb-3">
                  <div 
                    v-for="(name, idx) in guestNames" 
                    :key="idx"
                    class="flex items-center gap-2 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 px-3 py-1.5 rounded-xl text-xs font-bold border border-blue-100 dark:border-blue-800 animate-in fade-in zoom-in-95 duration-200"
                  >
                    <Mail :size="12" class="opacity-60" />
                    {{ name }}
                    <button @click="removeGuest(idx)" class="hover:text-red-500 transition-colors ml-1">
                      <X :size="14" />
                    </button>
                  </div>
                </div>

                <div class="flex gap-2 items-end">
                  <div class="flex-1">
                    <Input 
                      v-model="guestNamesInput" 
                      placeholder="Ex: joao@email.com ou Maria Silva" 
                      @keyup.enter.prevent="addGuest"
                      :icon="UserPlus"
                    />
                  </div>
                  <Button 
                    type="button" 
                    @click="addGuest" 
                    class="h-[42px] px-6 bg-gray-900 dark:bg-orange-600 text-white hover:bg-black dark:hover:bg-orange-700 transition-all shadow-lg shadow-gray-900/10 dark:shadow-orange-600/20"
                  >
                    <Plus :size="18" class="mr-2" />
                    Adicionar
                  </Button>
                </div>
              </div>
            </div>

            <div class="flex gap-3 pt-6">
              <Button variant="secondary" class="flex-1 h-12 font-bold" type="button" @click="showReservationModal = false" :disabled="submitting">
                Cancelar
              </Button>
              <Button 
                class="flex-1 h-12 bg-orange-600 hover:bg-orange-700 text-white font-black uppercase tracking-widest shadow-xl shadow-orange-600/20 hover:shadow-orange-600/40 transition-all hover:-translate-y-0.5 active:translate-y-0" 
                type="submit" 
                :disabled="submitting"
              >
                <Loader2 v-if="submitting" class="w-5 h-5 mr-2 animate-spin" />
                {{ submitting ? 'Reservando...' : 'Confirmar Reserva' }}
              </Button>
            </div>
          </form>
        </template>
      </Card>
    </div>
  </Teleport>
    
    <ConfirmModal 
      :show="!!reservationToDelete"
      title="Cancelar Reunião"
      message="Tem certeza que deseja cancelar esta reunião? Esta ação não pode ser desfeita."
      :loading="deleting"
      @confirm="confirmDelete"
      @cancel="reservationToDelete = null"
    />

  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, onUnmounted, computed } from 'vue';
import { Motion } from '@motionone/vue';
import { format } from 'date-fns';
import { 
  Search,
  Filter,
  ChevronDown,
  MapPin, 
  ChevronLeft, 
  Tv, 
  Monitor, 
  Coffee, 
  Wifi, 
  AirVent, 
  PenTool, 
  Box,
  Projector,
  Share2,
  Check,
  Speaker,
  Mic,
  Mail,
  Zap,
  Video,
  Globe,
  Building2,
  Trash2,
  Users,
  UserPlus,
  X,
  Plus,
  Loader2,
  Printer,
  Mouse,
  Keyboard,
  Headphones,
  Smartphone,
  Tablet,
  Laptop,
  HardDrive,
  Power,
  Lightbulb,
  Thermometer,
  Car,
  Bike,
  Briefcase,
  Calendar,
  Camera,
  Clock,
  Cloud,
  CreditCard,
  FileText,
  Folder,
  Gift,
  Heart,
  Home,
  Key,
  Lock,
  Music,
  Phone,
  Star,
  Tag,
  User as UserIcon,
  ShieldCheck,
  Copy
} from 'lucide-vue-next';
import { cn } from '@/src/lib/utils';
import { api } from '@/src/services/api';
import Button from './Button.vue';
import Card from './Card.vue';
import Input from './Input.vue';
import ConfirmModal from './ConfirmModal.vue';
import ErrorDisplay from './ErrorDisplay.vue';
import type { User, Room, Resource, Reservation } from '@/src/types';

const props = defineProps<{
  user: User;
  onNavigate: (page: string) => void;
}>();

// Estados reativos para armazenar dados do servidor
const rooms = ref<Room[]>([]);
const resources = ref<Resource[]>([]);
const reservations = ref<Reservation[]>([]);
const orgUsers = ref<User[]>([]);
const selectedRoom = ref<Room | null>(null);
const showReservationModal = ref(false);
const loading = ref(true);
const loadingMore = ref(false);
const submitting = ref(false);
const deleting = ref(false);
const reservationToDelete = ref<number | null>(null);
const createdReservation = ref<any>(null);

// Paginação e Filtros
const page = ref(1);
const totalPages = ref(1);
const limit = 9;
const search = ref('');
const filterType = ref('all');
const filterCapacity = ref(0);
const showFilters = ref(false);

// Estado do formulário de reserva
const resTitle = ref('');
const resDate = ref(format(new Date(), 'yyyy-MM-dd'));
const resStart = ref('09:00');
const resEnd = ref('10:00');
const resResources = ref<number[]>([]);
const resParticipants = ref<number[]>([]);
const resReminder = ref(15);
const inviteAll = ref(false);
const guestNamesInput = ref('');
const guestNames = ref<string[]>([]);

const addGuest = () => {
  if (guestNamesInput.value.trim()) {
    guestNames.value.push(guestNamesInput.value.trim());
    guestNamesInput.value = '';
  }
};

const removeGuest = (index: number) => {
  guestNames.value.splice(index, 1);
};
const resError = ref('');
const copiedId = ref<number | null>(null);
const copiedLinkId = ref<number | null>(null);

// Observa mudanças nos filtros para recarregar as salas com debounce para a busca
let searchTimeout: any = null;
watch(search, () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    page.value = 1;
    fetchRooms(true);
  }, 400);
});

watch([filterType, filterCapacity], () => {
  page.value = 1;
  fetchRooms(true);
});

// Observa mudanças no horário para remover recursos que ficaram indisponíveis e limpar erros
watch([resDate, resStart, resEnd], () => {
  resResources.value = resResources.value.filter(id => !isResourceTaken(id));
  
  // Validação em tempo real
  if (resStart.value && resEnd.value) {
    const start = new Date(`${resDate.value}T${resStart.value}:00`);
    const end = new Date(`${resDate.value}T${resEnd.value}:00`);
    if (start >= end) {
      resError.value = 'O horário de término deve ser posterior ao início';
    } else {
      resError.value = '';
    }
  }
});

let refreshInterval: any = null;

onMounted(() => {
  fetchData(); // Busca salas, recursos e reservas ao carregar
  window.addEventListener('app:data_change', handleDataChange);
  // Refresh every 30 seconds to update occupancy status as time passes
  refreshInterval = setInterval(fetchData, 30000);
});

onUnmounted(() => {
  window.removeEventListener('app:data_change', handleDataChange);
  if (refreshInterval) clearInterval(refreshInterval);
});

const handleDataChange = () => {
  console.log('[Salas] Dados alterados no servidor, atualizando disponibilidade...');
  fetchData();
};

// Busca todos os dados necessários para exibir a disponibilidade das salas
const fetchData = async () => {
  try {
    const now = format(new Date(), "yyyy-MM-dd'T'HH:mm:ss");
    const [resourcesData, reservationsData, usersData] = await Promise.all([
      api.get(`/resources?limit=1000&now=${now}`), // Busca todos os recursos para disponibilidade
      api.get('/reservations?limit=1000'), // Busca reservas recentes
      props.user.organization_id ? api.get('/organizations/members?limit=1000') : Promise.resolve([])
    ]);
    resources.value = resourcesData.data || resourcesData;
    reservations.value = reservationsData.data || reservationsData;
    const usersList = Array.isArray(usersData) ? usersData : (usersData.data || []);
    orgUsers.value = usersList.filter((u: User) => u.id !== props.user.id);
    
    // Busca salas separadamente para suportar paginação
    await fetchRooms(true);
  } catch (err) {
    console.error('Erro ao carregar dados das salas:', err);
  } finally {
    loading.value = false;
  }
};

const fetchRooms = async (reset = false) => {
  if (reset) {
    page.value = 1;
    loading.value = true;
  } else {
    loadingMore.value = true;
  }

  try {
    const params = new URLSearchParams({
      page: page.value.toString(),
      limit: limit.toString(),
      search: search.value,
      type: filterType.value,
      minCapacity: filterCapacity.value.toString()
    });

    const response = await api.get(`/rooms?${params.toString()}`);
    
    const data = Array.isArray(response) ? response : (response.data || []);
    
    if (reset) {
      rooms.value = data;
    } else {
      rooms.value = [...rooms.value, ...data];
    }
    
    totalPages.value = response.totalPages || 1;
  } catch (err) {
    console.error('Erro ao buscar salas:', err);
  } finally {
    loading.value = false;
    loadingMore.value = false;
  }
};

const loadMore = () => {
  if (page.value < totalPages.value) {
    page.value++;
    fetchRooms();
  }
};

// Calcula a disponibilidade de todas as salas de uma vez para otimizar
const roomsAvailability = computed(() => {
  const now = new Date();
  const today = format(now, 'yyyy-MM-dd');
  const availabilityMap = new Map();

  // Agrupa reservas por sala para evitar loops aninhados O(N*M)
  const reservationsByRoom = new Map();
  reservations.value.forEach(r => {
    if (!reservationsByRoom.has(r.room_id)) {
      reservationsByRoom.set(r.room_id, []);
    }
    reservationsByRoom.get(r.room_id).push(r);
  });

  rooms.value.forEach(room => {
    const roomReservations = reservationsByRoom.get(room.id) || [];
    const todayReservations = roomReservations.filter(r => 
      r.start_time.startsWith(today)
    );

    const currentReservation = todayReservations.find(r => {
      const start = new Date(r.start_time);
      const end = new Date(r.end_time);
      return now >= start && now <= end;
    });

    if (currentReservation) {
      availabilityMap.set(room.id, { 
        status: 'occupied', 
        label: 'Ocupada agora', 
        color: 'bg-red-500', 
        reservations: todayReservations,
        currentReservation
      });
    } else {
      availabilityMap.set(room.id, { status: 'available', label: 'Disponível', color: 'bg-emerald-500', reservations: todayReservations });
    }
  });

  return availabilityMap;
});

// Calcula a linha do tempo de todas as salas com resolução de 30 minutos
const roomsTimeline = computed(() => {
  const today = format(new Date(), 'yyyy-MM-dd');
  const timelineMap = new Map();

  // Agrupa reservas por sala
  const reservationsByRoom = new Map();
  reservations.value.forEach(r => {
    if (!r.start_time.startsWith(today)) return;
    if (!reservationsByRoom.has(r.room_id)) {
      reservationsByRoom.set(r.room_id, []);
    }
    reservationsByRoom.get(r.room_id).push(r);
  });

  rooms.value.forEach(room => {
    const roomReservations = (reservationsByRoom.get(room.id) || []).map(r => ({
      start: new Date(r.start_time).getTime(),
      end: new Date(r.end_time).getTime()
    }));

    const roomTimeline = Array.from({ length: 24 }, (_, i) => {
      const totalMinutes = (i * 30) + (8 * 60); // Começa às 08:00
      const slotStart = new Date(`${today}T00:00:00`);
      slotStart.setMinutes(totalMinutes);
      const slotStartTime = slotStart.getTime();
      
      const slotEnd = new Date(slotStart);
      slotEnd.setMinutes(slotEnd.getMinutes() + 30);
      const slotEndTime = slotEnd.getTime();

      // Verifica se está reservado
      const isReserved = roomReservations.some(r => slotStartTime < r.end && slotEndTime > r.start);
      return isReserved ? 'reserved' : 'available';
    });
    timelineMap.set(room.id, roomTimeline);
  });

  return timelineMap;
});

// Auxiliares para a linha do tempo
const getRoomTimeline = (roomId: number) => {
  return roomsTimeline.value.get(roomId) || Array(24).fill('available');
};

const getSlotTitle = (slotIdx: number) => {
  const totalMinutes = (slotIdx * 30) + (8 * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const time = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  return `Horário: ${time}`;
};

// Calcula o status de disponibilidade de uma sala específica no momento atual
const getRoomAvailability = (roomId: number) => {
  return roomsAvailability.value.get(roomId) || { status: 'available', label: 'Disponível', color: 'bg-emerald-500', reservations: [] };
};

// Retorna o ícone apropriado baseado no nome do recurso ou no ícone selecionado
const getResourceIcon = (resource: Resource) => {
  if (resource.icon) {
    const iconMap: Record<string, any> = {
      Tv, Monitor, Coffee, Wifi, AirVent, PenTool, Box, Projector, Speaker, Mic, Zap,
      Printer, Mouse, Keyboard, Headphones, Smartphone, Tablet, Laptop, HardDrive,
      Power, Lightbulb, Thermometer, Car, Bike, Briefcase, Calendar, Camera,
      Clock, Cloud, CreditCard, FileText, Folder, Gift, Heart, Home, Key, Lock,
      Mail, Music, Phone, Star, Tag, UserIcon
    };
    return iconMap[resource.icon] || Box;
  }

  const n = resource.name.toLowerCase();
  if (n.includes('tv')) return Tv;
  if (n.includes('projetor')) return Projector;
  if (n.includes('monitor')) return Monitor;
  if (n.includes('café') || n.includes('cafe')) return Coffee;
  if (n.includes('wifi') || n.includes('internet')) return Wifi;
  if (n.includes('ar') || n.includes('ventilação')) return AirVent;
  if (n.includes('quadro') || n.includes('caneta')) return PenTool;
  return Box;
};

// Filtra recursos baseados na sala selecionada (recursos fixos vs móveis)
const filteredResources = computed(() => {
  if (!selectedRoom.value) return [];
  return resources.value.filter(res => {
    // Se o recurso for fixo, só aparece na sala dele
    if (res.fixed_room_id) {
      return res.fixed_room_id === selectedRoom.value?.id;
    }
    // Recursos móveis (sejam de sala ou gerais) podem ser reservados em qualquer sala
    return true;
  });
});

// Retorna a quantidade disponível de um recurso no período selecionado
const getAvailableQuantity = (resourceId: number) => {
  if (!resDate.value || !resStart.value || !resEnd.value) {
    const res = resources.value.find(r => r.id === resourceId);
    return res?.quantity || 1;
  }

  const currentStart = new Date(`${resDate.value}T${resStart.value}:00`);
  const currentEnd = new Date(`${resDate.value}T${resEnd.value}:00`);

  if (isNaN(currentStart.getTime()) || isNaN(currentEnd.getTime())) {
    const res = resources.value.find(r => r.id === resourceId);
    return res?.quantity || 1;
  }

  const resource = resources.value.find(r => r.id === resourceId);
  const maxQuantity = resource?.quantity || 1;

  const usageCount = reservations.value.filter(r => {
    const rStart = new Date(r.start_time);
    const rEnd = new Date(r.end_time);
    const overlaps = (currentStart.getTime() < rEnd.getTime() && currentEnd.getTime() > rStart.getTime());
    if (!overlaps) return false;
    return r.resources && r.resources.some(res => res.id === resourceId);
  }).length;

  return Math.max(0, maxQuantity - usageCount);
};

// Verifica se um recurso está ocupado no período selecionado (considerando 30min de intervalo e quantidade disponível)
const isResourceTaken = (resourceId: number) => {
  return getAvailableQuantity(resourceId) <= 0;
};

// Retorna a reserva que está utilizando o recurso no momento selecionado (considerando buffer)
const getResourceUsageInfo = (resourceId: number) => {
  if (!resDate.value || !resStart.value || !resEnd.value) return null;

  const currentStart = new Date(`${resDate.value}T${resStart.value}:00`);
  const currentEnd = new Date(`${resDate.value}T${resEnd.value}:00`);

  if (isNaN(currentStart.getTime()) || isNaN(currentEnd.getTime())) return null;

  const bufferMs = 0; // Sem intervalo entre reuniões

  const resource = resources.value.find(r => r.id === resourceId);
  const maxQuantity = resource?.quantity || 1;

  const conflictingReservations = reservations.value.filter(r => {
    const rStart = new Date(r.start_time);
    const rEnd = new Date(r.end_time);
    const overlaps = (currentStart.getTime() < rEnd.getTime() + bufferMs && currentEnd.getTime() > rStart.getTime() - bufferMs);
    if (!overlaps) return false;
    return r.resources && r.resources.some(res => res.id === resourceId);
  });

  if (conflictingReservations.length >= maxQuantity) {
    return conflictingReservations[0]; // Retorna a primeira para o tooltip
  }
  return null;
};

// Abre o modal de reserva para a sala selecionada
const openReservationModal = (room: Room) => {
  // Se a sala estiver ocupada agora, não permitir abrir o modal se for para o mesmo horário
  // Mas o modal permite escolher qualquer horário, então deixamos abrir.
  selectedRoom.value = room;
  createdReservation.value = null;
  showReservationModal.value = true;
  resTitle.value = '';
  resResources.value = [];
  resParticipants.value = [];
  resReminder.value = 15;
  inviteAll.value = false;
  guestNames.value = [];
  guestNamesInput.value = '';
  resError.value = '';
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
    fetchData();
    // Emitir evento global para atualizar outros componentes
    window.dispatchEvent(new CustomEvent('app:data_change', { detail: { type: 'reservation_deleted' } }));
  } catch (err: any) {
    console.error('Erro ao cancelar reunião:', err);
    alert('Erro ao cancelar reunião: ' + (err.message || 'Sem permissão ou erro no servidor'));
  } finally {
    deleting.value = false;
  }
};

// Envia a nova reserva para o servidor
const handleCreateReservation = async () => {
  if (!selectedRoom.value) return;
  resError.value = '';
  submitting.value = true;

  const startTime = `${resDate.value}T${resStart.value}:00`;
  const endTime = `${resDate.value}T${resEnd.value}:00`;

  // Validação básica de horário
  const start = new Date(startTime);
  const end = new Date(endTime);
  if (start >= end) {
    resError.value = 'O horário de término deve ser posterior ao início';
    submitting.value = false;
    return;
  }

  // Verifica conflito na sala
  const conflict = reservations.value.find(r => {
    if (r.room_id !== selectedRoom.value?.id) return false;
    const rStart = new Date(r.start_time);
    const rEnd = new Date(r.end_time);
    
    // Conflito se houver sobreposição direta
    return (start < rEnd && end > rStart);
  });

  if (conflict) {
    const rStart = new Date(conflict.start_time);
    const rEnd = new Date(conflict.end_time);
    resError.value = `A sala já está reservada: ${format(rStart, 'HH:mm')} - ${format(rEnd, 'HH:mm')}`;
    submitting.value = false;
    return;
  }

  try {
    const res = await api.post('/reservations', {
      room_id: selectedRoom.value.id,
      start_time: startTime,
      end_time: endTime,
      title: resTitle.value,
      resource_ids: resResources.value,
      participant_ids: resParticipants.value,
      invite_all: inviteAll.value,
      reminder_minutes: resReminder.value,
      guest_names: guestNames.value
    });
    createdReservation.value = res;
    fetchData();
    // Emitir evento global para atualizar outros componentes
    window.dispatchEvent(new CustomEvent('app:data_change', { detail: { type: 'reservation_created' } }));
  } catch (err: any) {
    console.error('Erro ao criar reserva:', err);
    resError.value = err.message || 'Erro ao criar reserva';
  } finally {
    submitting.value = false;
  }
};

const getMeetingUrl = (id: number) => {
  return `${window.location.origin}/meeting/${id}`;
};

const copyLink = async (id: number) => {
  try {
    await navigator.clipboard.writeText(getMeetingUrl(id));
    copiedLinkId.value = id;
    setTimeout(() => {
      if (copiedLinkId.value === id) {
        copiedLinkId.value = null;
      }
    }, 2000);
  } catch (err) {
    console.error('Erro ao copiar link:', err);
  }
};

const closeModal = () => {
  showReservationModal.value = false;
  createdReservation.value = null;
};

// Compartilha a URL da sala copiando para o clipboard
const handleShareRoom = async (room: Room) => {
  const url = `${window.location.origin}/?room=${room.id}`;
  try {
    await navigator.clipboard.writeText(url);
    copiedId.value = room.id;
    setTimeout(() => {
      if (copiedId.value === room.id) {
        copiedId.value = null;
      }
    }, 2000);
  } catch (err) {
    console.error('Erro ao copiar para o clipboard:', err);
  }
};
</script>
