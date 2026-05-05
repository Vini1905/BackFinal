<template>
  <div class="max-w-7xl mx-auto p-4 md:p-8 space-y-8">
    <div class="flex items-center gap-3">
      <Settings class="text-orange-600" :size="32" />
      <h1 class="text-3xl font-black tracking-tighter text-gray-900 dark:text-white">Painel Administrativo</h1>
    </div>

    <div class="flex border-b dark:border-gray-800 overflow-x-auto">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        @click="activeTab = tab.id as TabId"
        :class="cn(
          'px-6 py-3 font-bold text-sm transition-all border-b-2 capitalize whitespace-nowrap',
          activeTab === tab.id 
            ? 'border-orange-600 text-orange-600 bg-orange-50 dark:bg-orange-900/20' 
            : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
        )"
      >
        {{ tab.label }}
      </button>
    </div>

    <div v-if="loading" class="p-8 text-center dark:text-gray-400">Carregando painel...</div>

    <div v-else class="grid grid-cols-1 gap-8">
      <!-- Search Bar -->
      <div v-if="activeTab !== 'announcements'" class="flex flex-col md:flex-row gap-4 items-end">
        <div class="relative flex-1 max-w-md">
          <Search class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" :size="20" />
          <input
            v-if="currentPagination"
            v-model="currentPagination.search"
            type="text"
            placeholder="Pesquisar..."
            class="w-full pl-10 pr-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none transition-all dark:text-white"
          />
        </div>
        
        <div v-if="activeTab === 'reservations' && currentPagination" class="w-full md:w-48">
          <Input label="Filtrar por Data" type="date" v-model="(currentPagination as any).date" />
        </div>
      </div>

      <!-- Resource History Modal -->
      <Teleport to="body">
        <div v-if="showHistoryModal" class="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
          <Card class="w-full max-w-2xl p-6 dark:bg-gray-900 overflow-hidden flex flex-col max-h-[80vh]">
            <div class="flex justify-between items-center mb-6">
              <div class="flex items-center gap-3">
                <div class="p-2 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded-lg">
                  <History :size="20" />
                </div>
                <div>
                  <h3 class="text-xl font-bold dark:text-white">Histórico: {{ selectedResourceForHistory?.name }}</h3>
                  <p class="text-xs text-gray-500 dark:text-gray-400">Registros de utilização do recurso</p>
                </div>
              </div>
              <button @click="showHistoryModal = false" class="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                <X :size="24" />
              </button>
            </div>

            <div v-if="loadingHistory" class="py-20 text-center dark:text-gray-400">Buscando histórico...</div>
            <div v-else-if="resourceHistory.length === 0" class="py-20 text-center border-2 border-dashed dark:border-gray-800 rounded-2xl">
              <History :size="48" class="mx-auto text-gray-300 mb-4" />
              <p class="text-gray-500">Nenhum registro de uso encontrado para este recurso.</p>
            </div>
            <div v-else class="overflow-y-auto flex-1 pr-2 custom-scrollbar">
              <div class="space-y-3">
                <div v-for="(entry, idx) in resourceHistory" :key="idx" class="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-gray-100 dark:border-gray-700 flex justify-between items-center group hover:border-orange-500 transition-all">
                  <div class="space-y-1">
                    <div class="flex items-center gap-2">
                      <span class="text-sm font-bold dark:text-white">{{ entry.title }}</span>
                      <span class="text-[10px] px-2 py-0.5 bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300 rounded-full font-black uppercase tracking-widest">Reserva</span>
                    </div>
                    <div class="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                      <div class="flex items-center gap-1.5">
                        <Users :size="12" class="text-orange-500" /> {{ entry.user_name }}
                      </div>
                      <div class="flex items-center gap-1.5">
                        <MapPin :size="12" class="text-orange-500" /> {{ entry.room_name }}
                      </div>
                    </div>
                  </div>
                  <div class="text-right">
                    <div class="text-sm font-mono font-bold text-gray-900 dark:text-white">{{ safeFormat(entry.start_time, 'dd/MM/yyyy') }}</div>
                    <div class="text-[10px] text-gray-500 font-medium">{{ safeFormat(entry.start_time, 'HH:mm') }} - {{ safeFormat(entry.end_time, 'HH:mm') }}</div>
                  </div>
                </div>
              </div>
            </div>

            <div class="mt-6 pt-6 border-t dark:border-gray-800 flex justify-end">
              <Button @click="showHistoryModal = false">Fechar Histórico</Button>
            </div>
          </Card>
        </div>
      </Teleport>

      <!-- Organizations Tab (Global Admin Only) -->
      <div v-if="activeTab === 'organizations'" class="space-y-6">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card v-for="org in organizations" :key="org.id" class="p-6 dark:bg-gray-900 border-none shadow-xl hover:shadow-2xl transition-all group">
            <div class="flex items-start justify-between mb-4">
              <div class="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-xl text-orange-600 group-hover:scale-110 transition-transform">
                <Building2 :size="24" />
              </div>
              <div class="flex flex-col items-end">
                <span class="text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">Código</span>
                <span class="font-mono font-bold text-orange-600">{{ org.code }}</span>
              </div>
            </div>
            
            <h3 class="text-xl font-black tracking-tight dark:text-white mb-2">{{ org.name }}</h3>
            <p class="text-sm text-gray-500 dark:text-gray-400 line-clamp-2 mb-6 h-10">
              {{ org.description || 'Sem descrição disponível.' }}
            </p>

            <div class="flex items-center gap-2 pt-4 border-t dark:border-gray-800">
              <Button @click="accessOrganization(org.id)" class="w-full gap-2" variant="secondary">
                <Globe :size="16" /> Acessar Organização
              </Button>
            </div>
          </Card>
        </div>

        <div v-if="organizations.length === 0" class="py-20 text-center border-2 border-dashed dark:border-gray-800 rounded-3xl">
          <Building2 :size="48" class="mx-auto text-gray-300 mb-4" />
          <p class="text-gray-500">Nenhuma organização cadastrada no sistema.</p>
        </div>
      </div>

      <!-- Rooms Tab -->
      <div v-if="activeTab === 'rooms'" class="space-y-6">
        <Card class="p-6 dark:bg-gray-900 border-none shadow-xl">
          <div class="flex items-center justify-between mb-6">
            <div class="flex items-center gap-2">
              <div class="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg text-orange-600">
                <Layout :size="20" />
              </div>
              <h3 class="text-xl font-bold dark:text-white">Cadastrar Nova Sala</h3>
            </div>
            <div v-if="isTypeSelected" class="flex items-center gap-2">
              <span :class="cn(
                'px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest',
                roomForm.type === 'physical' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
              )">
                {{ roomForm.type === 'physical' ? 'Física' : 'Virtual' }}
              </span>
              <button @click="startRoomCreation" class="text-xs text-orange-600 hover:underline font-bold">Alterar</button>
            </div>
          </div>
          
          <div v-if="!isTypeSelected" class="py-20 flex flex-col items-center justify-center text-center border-2 border-dashed dark:border-gray-800 rounded-2xl">
            <div class="p-4 bg-orange-50 dark:bg-orange-900/10 rounded-full mb-6 text-orange-600">
              <Plus :size="40" />
            </div>
            <p class="text-gray-500 dark:text-gray-400 mb-6 max-w-sm">Clique no botão abaixo para iniciar o cadastro de uma nova sala física ou virtual no sistema.</p>
            <Button @click="startRoomCreation" size="lg" class="px-10">
              Começar Agora
            </Button>
          </div>

          <form v-else @submit.prevent="handleAddRoom" class="space-y-6">
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Input label="Nome da Sala" v-model="roomForm.name" placeholder="Ex: Sala de Reunião A" :error="roomErrors.name" required />
              
              <template v-if="roomForm.type === 'physical'">
                <Input label="Capacidade Máxima" type="number" v-model.number="roomForm.capacity" placeholder="Ex: 10" :error="roomErrors.capacity" required />
                <Input label="Localização / Bloco" v-model="roomForm.location" placeholder="Ex: 3º Andar, Ala Sul" :error="roomErrors.location" required />
              </template>
              
              <template v-else>
                <Input label="Plataforma" v-model="roomForm.location" placeholder="Ex: Google Meet, Zoom, Teams" :error="roomErrors.location" required />
                <Input label="Link da Reunião" v-model="roomForm.google_meet_url" placeholder="https://meet.google.com/abc-defg-hij" :error="roomErrors.google_meet_url" required />
              </template>

              <Input v-if="roomForm.type === 'physical'" label="Link Google Meet (Opcional)" v-model="roomForm.google_meet_url" placeholder="https://meet.google.com/..." :error="roomErrors.google_meet_url" />
            </div>
            
            <div class="space-y-2">
              <label class="text-sm font-medium text-gray-700 dark:text-gray-300">Imagem da Sala</label>
              <div class="flex flex-col md:flex-row gap-4">
                <div class="flex-1">
                  <Input v-model="roomForm.image_url" placeholder="URL da imagem ou faça upload..." :error="roomErrors.image_url" />
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-xs text-gray-400 font-bold uppercase">Ou</span>
                  <label class="cursor-pointer flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-all text-sm font-bold">
                    <Upload :size="16" /> Upload Local
                    <input type="file" class="hidden" accept="image/*" @change="handleFileUpload($event, 'create')" />
                  </label>
                </div>
              </div>
              <div v-if="roomForm.image_url" class="mt-2 relative w-32 h-20 rounded-lg overflow-hidden border dark:border-gray-800">
                <img :src="roomForm.image_url" class="w-full h-full object-cover" referrerPolicy="no-referrer" loading="lazy" />
                <button @click="roomForm.image_url = ''" class="absolute top-1 right-1 bg-black/50 text-white p-1 rounded-full hover:bg-black">
                  <Trash2 :size="12" />
                </button>
              </div>
            </div>
            
            <Input label="Descrição Detalhada" v-model="roomForm.description" placeholder="Descreva os diferenciais desta sala..." :error="roomErrors.description" />

            <div v-if="roomForm.type === 'physical'" class="space-y-3">
              <label class="text-sm font-medium text-gray-700 dark:text-gray-300">Recursos da Sala</label>
              <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                <div 
                  v-for="res in allResources" 
                  :key="res.id"
                  @click="roomForm.resource_ids.includes(res.id) ? roomForm.resource_ids = roomForm.resource_ids.filter(id => id !== res.id) : roomForm.resource_ids.push(res.id)"
                  :class="cn(
                    'flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all',
                    roomForm.resource_ids.includes(res.id) 
                      ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20' 
                      : 'border-gray-100 dark:border-gray-800 hover:border-orange-200'
                  )"
                >
                  <component :is="getIconComponent(res.icon || 'Box')" :size="18" :class="roomForm.resource_ids.includes(res.id) ? 'text-orange-600' : 'text-gray-400'" />
                  <div class="flex-1 min-w-0">
                    <p class="text-sm font-bold truncate dark:text-white" :class="roomForm.resource_ids.includes(res.id) ? 'text-orange-900' : 'text-gray-700'">{{ res.name }}</p>
                    <p v-if="res.fixed_room_name && !roomForm.resource_ids.includes(res.id)" class="text-[10px] text-gray-400 truncate">Fixo: {{ res.fixed_room_name }}</p>
                  </div>
                  <button 
                    type="button"
                    @click.stop="activeTab = 'resources'; startEditResource(res)"
                    class="p-1.5 hover:bg-orange-200 dark:hover:bg-orange-800 rounded-lg text-gray-400 hover:text-orange-600 transition-colors"
                    title="Editar Recurso"
                  >
                    <Settings :size="14" />
                  </button>
                </div>
              </div>
              <p v-if="allResources.length === 0" class="text-sm text-gray-500 italic">Nenhum recurso cadastrado.</p>
            </div>

            <ErrorDisplay :error="roomGeneralError" context="admin" />

            <div class="flex justify-end">
              <Button type="submit" class="w-full md:w-auto px-8 flex items-center justify-center gap-2 h-12 shadow-lg shadow-orange-200 dark:shadow-none">
                <Plus :size="20" /> Confirmar Cadastro
              </Button>
            </div>
          </form>
        </Card>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card v-for="room in rooms" :key="room.id" class="flex flex-col hover:shadow-lg transition-all dark:bg-gray-900 border-none shadow-md group overflow-hidden">
            <div class="h-32 w-full overflow-hidden">
              <img :src="room.image_url || DEFAULT_PLACEHOLDER" :alt="room.name" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" referrerPolicy="no-referrer" loading="lazy" />
            </div>
            
            <div class="p-5 flex-1 flex flex-col justify-between">
              <div>
                <div class="flex justify-between items-start mb-3">
                  <h4 class="font-black text-lg dark:text-white tracking-tight">{{ room.name }}</h4>
                  <div class="flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
                    <button @click="openEditModal(room)" class="text-gray-500 dark:text-gray-400 hover:text-orange-600 p-2 rounded-xl hover:bg-orange-50 dark:hover:bg-orange-900/20 transition-all">
                      <Settings :size="18" />
                    </button>
                    <button @click="handleDeleteRoom(room.id)" class="text-gray-500 dark:text-gray-400 hover:text-red-500 p-2 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 transition-all">
                      <Trash2 :size="18" />
                    </button>
                  </div>
                </div>
                <div class="space-y-2 mb-4">
                  <div class="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                    <MapPin :size="14" class="text-orange-500" /> {{ room.location }}
                  </div>
                  <div class="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                    <Users :size="14" class="text-orange-500" /> Até {{ room.capacity }} pessoas
                  </div>
                </div>
                <p v-if="room.description" class="text-xs text-gray-500 dark:text-gray-400 leading-relaxed border-t dark:border-gray-800 pt-3 italic">{{ room.description }}</p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <!-- Edit Room Modal -->
      <Teleport to="body">
        <div v-if="showTypeSelectionModal" class="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
          <Card class="w-full max-w-md p-8 text-center">
            <h3 class="text-2xl font-black tracking-tighter mb-2 dark:text-white">Tipo de Sala</h3>
            <p class="text-gray-500 dark:text-gray-400 mb-8">Selecione o formato da sala que deseja cadastrar</p>
            
            <div class="grid grid-cols-2 gap-4">
              <button 
                @click="selectRoomType('physical')"
                class="flex flex-col items-center gap-4 p-6 rounded-2xl border-2 border-gray-100 dark:border-gray-800 hover:border-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900/20 transition-all group"
              >
                <div class="p-4 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded-2xl group-hover:bg-orange-600 group-hover:text-white transition-colors">
                  <Building2 :size="32" />
                </div>
                <span class="font-bold dark:text-white">Física</span>
              </button>

              <button 
                @click="selectRoomType('virtual')"
                class="flex flex-col items-center gap-4 p-6 rounded-2xl border-2 border-gray-100 dark:border-gray-800 hover:border-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900/20 transition-all group"
              >
                <div class="p-4 bg-purple-100 dark:bg-purple-900/30 text-purple-600 rounded-2xl group-hover:bg-orange-600 group-hover:text-white transition-colors">
                  <Globe :size="32" />
                </div>
                <span class="font-bold dark:text-white">Virtual</span>
              </button>
            </div>

            <button @click="showTypeSelectionModal = false" class="mt-8 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 font-bold">
              Cancelar
            </button>
          </Card>
        </div>

        <div v-if="showEditModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <Card class="w-full max-w-2xl p-6 dark:bg-gray-900">
            <div class="flex justify-between items-center mb-6">
              <h3 class="text-xl font-bold dark:text-white">Editar Sala: {{ editingRoom?.name }}</h3>
              <button @click="showEditModal = false" class="text-gray-500 dark:text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                <Trash2 :size="24" class="rotate-45" />
              </button>
            </div>

            <form @submit.prevent="handleUpdateRoom" class="space-y-6">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Input label="Nome da Sala" v-model="editForm.name" :error="editErrors.name" required />
                
                <template v-if="editForm.type === 'physical'">
                  <Input label="Capacidade Máxima" type="number" v-model.number="editForm.capacity" :error="editErrors.capacity" required />
                  <Input label="Localização / Bloco" v-model="editForm.location" :error="editErrors.location" required />
                </template>
                
                <template v-else>
                  <Input label="Plataforma" v-model="editForm.location" :error="editErrors.location" required />
                  <Input label="Link da Reunião" v-model="editForm.google_meet_url" :error="editErrors.google_meet_url" required />
                </template>

                <Input v-if="editForm.type === 'physical'" label="Link Google Meet (Opcional)" v-model="editForm.google_meet_url" :error="editErrors.google_meet_url" />
              </div>
              
              <div class="space-y-2">
                <label class="text-sm font-medium text-gray-700 dark:text-gray-300">Imagem da Sala</label>
                <div class="flex flex-col md:flex-row gap-4">
                  <div class="flex-1">
                    <Input v-model="editForm.image_url" placeholder="URL da imagem ou faça upload..." :error="editErrors.image_url" />
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="text-xs text-gray-400 font-bold uppercase">Ou</span>
                    <label class="cursor-pointer flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-all text-sm font-bold">
                      <Upload :size="16" /> Upload Local
                      <input type="file" class="hidden" accept="image/*" @change="handleFileUpload($event, 'edit')" />
                    </label>
                  </div>
                </div>
                <div v-if="editForm.image_url" class="mt-2 relative w-32 h-20 rounded-lg overflow-hidden border dark:border-gray-800">
                  <img :src="editForm.image_url" class="w-full h-full object-cover" referrerPolicy="no-referrer" loading="lazy" />
                  <button @click="editForm.image_url = ''" class="absolute top-1 right-1 bg-black/50 text-white p-1 rounded-full hover:bg-black">
                    <Trash2 :size="12" />
                  </button>
                </div>
              </div>

              <Input label="Descrição Detalhada" v-model="editForm.description" :error="editErrors.description" />

              <div v-if="editForm.type === 'physical'" class="space-y-3">
                <label class="text-sm font-medium text-gray-700 dark:text-gray-300">Recursos da Sala</label>
                <div class="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-48 overflow-y-auto p-1">
                  <div 
                    v-for="res in allResources" 
                    :key="res.id"
                    @click="editForm.resource_ids.includes(res.id) ? editForm.resource_ids = editForm.resource_ids.filter(id => id !== res.id) : editForm.resource_ids.push(res.id)"
                    :class="cn(
                      'flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all',
                      editForm.resource_ids.includes(res.id) 
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20' 
                        : 'border-gray-100 dark:border-gray-800 hover:border-orange-200'
                    )"
                  >
                    <component :is="getIconComponent(res.icon || 'Box')" :size="18" :class="editForm.resource_ids.includes(res.id) ? 'text-orange-600' : 'text-gray-400'" />
                    <div class="flex-1 min-w-0">
                      <p class="text-sm font-bold truncate dark:text-white" :class="editForm.resource_ids.includes(res.id) ? 'text-orange-900' : 'text-gray-700'">{{ res.name }}</p>
                      <p v-if="res.fixed_room_name && res.fixed_room_id !== editingRoom?.id && !editForm.resource_ids.includes(res.id)" class="text-[10px] text-gray-400 truncate">Fixo: {{ res.fixed_room_name }}</p>
                    </div>
                    <button 
                      type="button"
                      @click.stop="activeTab = 'resources'; startEditResource(res); showEditModal = false"
                      class="p-1.5 hover:bg-orange-200 dark:hover:bg-orange-800 rounded-lg text-gray-400 hover:text-orange-600 transition-colors"
                      title="Editar Recurso"
                    >
                      <Settings :size="14" />
                    </button>
                  </div>
                </div>
                <p v-if="allResources.length === 0" class="text-sm text-gray-500 italic">Nenhum recurso cadastrado.</p>
              </div>

              <ErrorDisplay :error="editGeneralError" context="admin" />

              <div class="flex gap-3 justify-end">
                <Button variant="secondary" type="button" @click="showEditModal = false">Cancelar</Button>
                <Button type="submit">Salvar Alterações</Button>
              </div>
            </form>
          </Card>
        </div>
      </Teleport>

      <!-- Resources Tab -->
      <div v-if="activeTab === 'resources'" class="space-y-6">
        <Card class="p-6 dark:bg-gray-900 border-none shadow-xl">
          <div class="flex items-center justify-between mb-6">
            <div class="flex items-center gap-2">
              <div class="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg text-orange-600">
                <Layers :size="20" />
              </div>
              <h3 class="text-xl font-bold dark:text-white">{{ editingResource ? 'Editar Recurso' : 'Cadastrar Novo Recurso' }}</h3>
            </div>
            <Button v-if="editingResource" variant="secondary" size="sm" @click="cancelEditResource">
              Cancelar Edição
            </Button>
          </div>

          <form @submit.prevent="editingResource ? handleUpdateResource() : handleAddResource()" class="space-y-6">
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Input label="Nome do Recurso" v-model="resForm.name" placeholder="Ex: Projetor Epson" required />
              <Input label="Descrição Curta" v-model="resForm.description" placeholder="Ex: Conexão HDMI/VGA" />
              <div class="relative space-y-2">
                <Input 
                  label="Responsável (Usuário)" 
                  v-model="resForm.owner_name" 
                  placeholder="Busque por nome ou email..." 
                  @input="searchUsers(resForm.owner_name)"
                  @focus="showUserResults = userSearchResults.length > 0"
                />
                <div v-if="showUserResults" class="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-2xl overflow-hidden">
                  <div 
                    v-for="user in userSearchResults" 
                    :key="user.id"
                    @click="selectUser(user)"
                    class="p-3 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer flex items-center gap-3 border-b border-gray-100 dark:border-gray-700 last:border-0"
                  >
                    <div class="w-8 h-8 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center text-orange-600 overflow-hidden">
                      <img v-if="user.avatar_url" :src="user.avatar_url" class="w-full h-full object-cover" />
                      <UserIcon v-else :size="16" />
                    </div>
                    <div>
                      <p class="text-sm font-bold dark:text-white">{{ user.name }}</p>
                      <p class="text-[10px] text-gray-500">{{ user.email }}</p>
                    </div>
                  </div>
                </div>
              </div>
              <Input label="Quantidade a Criar" type="number" v-model.number="resForm.quantity" min="1" required />
              
              <div class="space-y-2">
                <label class="text-sm font-medium text-gray-700 dark:text-gray-300">Tipo de Recurso</label>
                <select 
                  v-model="resForm.is_room_resource"
                  class="w-full p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:ring-2 focus:ring-orange-500 outline-none transition-all"
                >
                  <option :value="1">Para Salas de Reunião</option>
                  <option :value="0">Uso Geral (Não para salas)</option>
                </select>
              </div>

              <div v-if="resForm.is_room_resource === 1" class="space-y-2">
                <label class="text-sm font-medium text-gray-700 dark:text-gray-300">Sala Fixa (Opcional)</label>
                <select 
                  v-model="resForm.fixed_room_id"
                  class="w-full p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:ring-2 focus:ring-orange-500 outline-none transition-all"
                >
                  <option :value="null">Nenhuma (Recurso Móvel)</option>
                  <option v-for="room in rooms" :key="room.id" :value="room.id">{{ room.name }}</option>
                </select>
              </div>
            </div>

            <div class="space-y-3">
              <label class="text-sm font-medium text-gray-700 dark:text-gray-300">Selecione um Ícone</label>
              <div class="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-12 gap-2">
                <button
                  v-for="item in availableIcons"
                  :key="item.name"
                  type="button"
                  @click="resForm.icon = item.name"
                  :class="cn(
                    'p-3 rounded-xl border-2 transition-all flex items-center justify-center',
                    resForm.icon === item.name 
                      ? 'border-orange-600 bg-orange-50 text-orange-600 dark:bg-orange-900/20' 
                      : 'border-gray-100 dark:border-gray-800 text-gray-400 hover:border-gray-200 dark:hover:border-gray-700'
                  )"
                >
                  <component :is="item.icon" :size="20" />
                </button>
              </div>
            </div>

            <div class="flex justify-end">
              <Button type="submit" class="w-full md:w-auto px-8 flex items-center justify-center gap-2 h-12 shadow-lg shadow-orange-200 dark:shadow-none">
                <component :is="editingResource ? Settings : Plus" :size="20" /> 
                {{ editingResource ? 'Salvar Alterações' : 'Adicionar Recurso' }}
              </Button>
            </div>
          </form>
        </Card>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card v-for="res in resources" :key="res.id" class="p-5 flex flex-col dark:bg-gray-900 border-none shadow-md group">
            <div class="flex justify-between items-start mb-4">
              <div class="flex items-center gap-4">
                <div class="p-3 bg-gray-100 dark:bg-gray-800 rounded-xl text-gray-600 dark:text-gray-400">
                  <component :is="getIconComponent(res.icon || 'Box')" :size="24" />
                </div>
                <div>
                  <div class="flex items-center gap-2">
                    <h4 class="font-bold dark:text-white">{{ res.name }}</h4>
                    <span :class="cn(
                      'px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest',
                      res.status === 'unavailable' ? 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400' :
                      res.is_in_use ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                    )">
                      {{ res.status === 'unavailable' ? 'Indisponível' : res.is_in_use ? 'Em Uso' : 'Disponível' }}
                    </span>
                  </div>
                  <p class="text-sm text-gray-500 dark:text-gray-400">{{ res.description }}</p>
                  <p v-if="res.owner_name" class="text-[10px] text-orange-600 font-bold mt-1">Usuário: {{ res.owner_name }}</p>
                </div>
              </div>
              <div class="flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
                <button @click="openResourceHistory(res)" class="text-gray-500 dark:text-gray-400 hover:text-blue-500 p-2 rounded-xl hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all" title="Histórico de Uso">
                  <History :size="18" />
                </button>
                <button @click="startEditResource(res)" class="text-gray-500 dark:text-gray-400 hover:text-orange-600 p-2 rounded-xl hover:bg-orange-50 dark:hover:bg-orange-900/20 transition-all" title="Editar">
                  <Settings :size="18" />
                </button>
                <button @click="handleDeleteResource(res.id)" class="text-gray-500 dark:text-gray-400 hover:text-red-500 p-2 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 transition-all" title="Excluir">
                  <Trash2 :size="18" />
                </button>
              </div>
            </div>
            <div class="flex items-center justify-between text-[10px] font-black uppercase tracking-widest pt-4 border-t dark:border-gray-800">
              <div class="flex items-center gap-2 text-gray-500">
                <Layers :size="12" /> Qtd: <span class="text-orange-600">{{ res.quantity || 1 }}</span>
              </div>
              <div v-if="res.is_room_resource" class="flex items-center gap-2 text-blue-600">
                <MapPin :size="12" /> {{ res.fixed_room_id ? 'Fixo: ' + res.fixed_room_name : 'Sala de Reunião' }}
              </div>
              <div v-else class="text-purple-600 flex items-center gap-2">
                <Box :size="12" /> Uso Geral
              </div>
            </div>
          </Card>
        </div>
      </div>

      <!-- Users Tab -->
      <Card v-if="activeTab === 'users'" class="overflow-hidden dark:bg-gray-900">
        <table class="w-full text-left">
          <thead class="bg-gray-50 dark:bg-gray-800 border-b dark:border-gray-700">
            <tr>
              <th class="px-6 py-3 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Nome</th>
              <th class="px-6 py-3 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">E-mail</th>
              <th class="px-6 py-3 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Cargo</th>
              <th class="px-6 py-3 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Ações</th>
            </tr>
          </thead>
          <tbody class="divide-y dark:divide-gray-800">
            <tr v-for="u in users" :key="u.id" class="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
              <td class="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white">
                <div class="flex items-center gap-3">
                  <div class="w-8 h-8 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center text-orange-600 text-[10px] font-bold overflow-hidden border border-orange-200 dark:border-orange-800">
                    <img v-if="u.avatar_url" :src="u.avatar_url" class="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    <span v-else>{{ u.name.charAt(0).toUpperCase() }}</span>
                  </div>
                  {{ u.name }}
                </div>
              </td>
              <td class="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">{{ u.email }}</td>
              <td class="px-6 py-4 text-sm">
                <span :class="cn(
                  'px-2 py-1 rounded-full text-[10px] font-bold uppercase',
                  u.role === 'admin' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300'
                )">
                  {{ u.role }}
                </span>
              </td>
              <td class="px-6 py-4 text-sm">
                <button v-if="u.role !== 'admin'" @click="handleDeleteUser(u.id)" class="text-red-500 hover:underline">Excluir</button>
              </td>
            </tr>
          </tbody>
        </table>
      </Card>

      <!-- All Reservations Tab -->
      <div v-if="activeTab === 'reservations'" class="space-y-4">
        <Card class="overflow-hidden dark:bg-gray-900 border-none shadow-xl">
          <div class="overflow-x-auto">
            <table class="w-full text-left">
              <thead class="bg-gray-50 dark:bg-gray-800 border-b dark:border-gray-700">
                <tr>
                  <th class="px-6 py-3 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Título</th>
                  <th class="px-6 py-3 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Usuário</th>
                  <th class="px-6 py-3 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Sala</th>
                  <th class="px-6 py-3 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Horário</th>
                  <th class="px-6 py-3 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Lembrete</th>
                  <th class="px-6 py-3 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Ações</th>
                </tr>
              </thead>
              <tbody class="divide-y dark:divide-gray-800">
                <tr v-for="r in reservations" :key="r.id" class="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                  <td class="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white">{{ r.title }}</td>
                  <td class="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                    <div class="flex items-center gap-2">
                      <div class="w-6 h-6 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center overflow-hidden border dark:border-gray-700">
                        <img v-if="r.user_avatar_url" :src="r.user_avatar_url" class="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        <span v-else class="text-[10px]">{{ (r.user_name || '?').charAt(0).toUpperCase() }}</span>
                      </div>
                      {{ r.user_name || 'Usuário removido' }}
                    </div>
                  </td>
                  <td class="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">{{ r.room_name || 'Sala removida' }}</td>
                  <td class="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                    {{ safeFormat(r.start_time, 'dd/MM HH:mm') }} - {{ safeFormat(r.end_time, 'HH:mm') }}
                  </td>
                  <td class="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                    <div v-if="r.reminder_minutes" class="flex items-center gap-1.5">
                      <Bell :size="12" class="text-orange-500" />
                      {{ r.reminder_minutes }} min
                    </div>
                    <span v-else class="text-gray-300 dark:text-gray-700">-</span>
                  </td>
                  <td class="px-6 py-4 text-sm">
                    <button @click="handleDeleteReservation(r.id)" class="text-red-500 hover:text-red-700 font-bold transition-colors">Cancelar</button>
                  </td>
                </tr>
                <tr v-if="reservations.length === 0">
                  <td colspan="5" class="px-6 py-12 text-center text-gray-500 dark:text-gray-400 italic">
                    Nenhuma reserva encontrada com os filtros aplicados.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <!-- Announcements Tab -->
      <div v-if="activeTab === 'announcements'" class="space-y-6">
        <Card class="p-6 dark:bg-gray-900 border-none shadow-xl max-w-2xl mx-auto">
          <div class="flex items-center gap-2 mb-6">
            <div class="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg text-orange-600">
              <Bell :size="20" />
            </div>
            <h3 class="text-xl font-bold dark:text-white">Enviar Anúncio Global</h3>
          </div>

          <form @submit.prevent="handleSendAnnouncement" class="space-y-4">
            <Input label="Título do Anúncio" v-model="announcementForm.title" placeholder="Ex: Manutenção Programada" required />
            
            <div class="space-y-2">
              <label class="text-sm font-medium text-gray-700 dark:text-gray-300">Mensagem</label>
              <textarea 
                v-model="announcementForm.message"
                class="w-full p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:ring-2 focus:ring-orange-500 outline-none transition-all min-h-[120px]"
                placeholder="Descreva o anúncio em detalhes..."
                required
              ></textarea>
            </div>

            <div class="space-y-2">
              <label class="text-sm font-medium text-gray-700 dark:text-gray-300">Tipo de Alerta</label>
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button 
                  v-for="type in (['info', 'success', 'warning', 'error'] as const)" 
                  :key="type"
                  type="button"
                  @click="announcementForm.type = type"
                  :class="cn(
                    'px-3 py-2 rounded-lg text-xs font-bold capitalize border transition-all',
                    announcementForm.type === type 
                      ? 'bg-orange-600 text-white border-orange-600' 
                      : 'bg-white dark:bg-gray-800 text-gray-500 border-gray-200 dark:border-gray-700 hover:border-orange-600'
                  )"
                >
                  {{ type }}
                </button>
              </div>
            </div>

            <Button type="submit" class="w-full" :disabled="announcementLoading">
              {{ announcementLoading ? 'Enviando...' : 'Enviar para Todos' }}
            </Button>
          </form>
        </Card>
      </div>

      <!-- Pagination Controls -->
      <div v-if="activeTab !== 'announcements' && currentPagination && currentPagination.totalPages > 1" class="flex items-center justify-center gap-4 pt-8 border-t dark:border-gray-800">
        <Button 
          variant="secondary" 
          size="sm" 
          :disabled="currentPagination.page === 1"
          @click="changePage(-1)"
        >
          Anterior
        </Button>
        <span class="text-sm font-bold dark:text-white">
          Página {{ currentPagination.page }} de {{ currentPagination.totalPages }}
        </span>
        <Button 
          variant="secondary" 
          size="sm" 
          :disabled="currentPagination.page === currentPagination.totalPages"
          @click="changePage(1)"
        >
          Próxima
        </Button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch, onUnmounted } from 'vue';
import { format, parseISO, startOfDay, isSameDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
  Settings, 
  Plus, 
  Trash2, 
  MapPin, 
  Users, 
  Info, 
  Layers, 
  Layout, 
  Search,
  Tv,
  Monitor,
  Coffee,
  Wifi,
  AirVent,
  PenTool,
  Box,
  Projector,
  Speaker,
  Mic,
  Wind,
  Zap,
  Upload,
  Image as ImageIcon,
  Building2,
  Video,
  Globe,
  History,
  Bell,
  X,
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
  Mail,
  Music,
  Phone,
  Star,
  Tag,
  User as UserIcon
} from 'lucide-vue-next';
import { cn } from '@/src/lib/utils';
import { compressImage } from '@/src/lib/image-utils';
import { api } from '@/src/services/api';
import Button from './Button.vue';
import Card from './Card.vue';
import Input from './Input.vue';
import ErrorDisplay from './ErrorDisplay.vue';
import type { Room, Resource, User, Reservation } from '@/src/types';

const props = defineProps<{
  user: User;
}>();

// Definição dos tipos de abas disponíveis
type TabId = 'rooms' | 'resources' | 'users' | 'reservations' | 'announcements' | 'organizations';

// Estados reativos para controle da interface e dados
const activeTab = ref<TabId>('rooms');
const loading = ref(true);

const rooms = ref<Room[]>([]);
const resources = ref<Resource[]>([]);
const users = ref<User[]>([]);
const reservations = ref<Reservation[]>([]);
const organizations = ref<any[]>([]);
const tabs = computed(() => {
  const t = [
    { id: 'rooms', label: 'Salas' },
    { id: 'resources', label: 'Recursos' },
    { id: 'reservations', label: 'Reservas' }
  ];
  
  // Apenas admin global vê aba de usuários globais e anúncios globais
  if (props.user.role === 'admin') {
    t.push({ id: 'organizations', label: 'Organizações' });
    t.push({ id: 'users', label: 'Usuários' });
    t.push({ id: 'announcements', label: 'Anúncios' });
  }
  
  return t;
});

// Estado para anúncios
const announcementForm = ref({ title: '', message: '', type: 'info' as 'info' | 'success' | 'warning' | 'error' });
const announcementLoading = ref(false);

const handleSendAnnouncement = async () => {
  if (!announcementForm.value.title || !announcementForm.value.message) return;
  
  announcementLoading.value = true;
  try {
    await api.post('/admin/announce', announcementForm.value);
    alert('Anúncio enviado com sucesso para todos os usuários!');
    announcementForm.value = { title: '', message: '', type: 'info' };
  } catch (err) {
    alert('Erro ao enviar anúncio.');
  } finally {
    announcementLoading.value = false;
  }
};

// Pagination and Search State
const pagination = ref({
  rooms: { page: 1, limit: 12, totalPages: 1, search: '' },
  resources: { page: 1, limit: 12, totalPages: 1, search: '' },
  users: { page: 1, limit: 20, totalPages: 1, search: '' },
  reservations: { page: 1, limit: 20, totalPages: 1, search: '', date: '' },
  organizations: { page: 1, limit: 12, totalPages: 1, search: '' }
});

const currentPagination = computed(() => {
  if (activeTab.value === 'announcements') return null;
  return pagination.value[activeTab.value as keyof typeof pagination.value];
});

// Constante para imagem de placeholder padrão
const DEFAULT_PLACEHOLDER = 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=1000';

// Formatação segura de datas para exibição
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

const fetchTabData = async (tabOverride?: TabId) => {
  const tab = tabOverride || activeTab.value;
  if (tab === 'announcements') return;
  
  loading.value = true;
  try {
    const p = pagination.value[tab as keyof typeof pagination.value];
    const params = new URLSearchParams({
      page: p.page.toString(),
      limit: p.limit.toString(),
      search: p.search || ''
    });

    if (tab === 'reservations' && (p as any).date) {
      params.append('date', (p as any).date);
    }

    if (tab === 'resources') {
      const now = new Date().toISOString().split('.')[0];
      params.append('now', now);
    }

    let endpoint = '';
    switch (tab) {
      case 'rooms': endpoint = '/rooms'; break;
      case 'resources': endpoint = '/resources'; break;
      case 'users': endpoint = '/users'; break;
      case 'reservations': endpoint = '/reservations'; break;
      case 'organizations': endpoint = '/organizations'; break;
    }

    const response = await api.get(`${endpoint}?${params.toString()}`);
    
    // Handle both paginated and non-paginated responses
    const data = response.data || response;
    const totalPages = response.totalPages || 1;

    switch (tab) {
      case 'rooms': rooms.value = data; break;
      case 'resources': resources.value = data; break;
      case 'users': users.value = data; break;
      case 'reservations': reservations.value = data; break;
      case 'organizations': organizations.value = data; break;
    }
    
    pagination.value[tab as keyof typeof pagination.value].totalPages = totalPages;
  } catch (err) {
    console.error(`Erro ao buscar dados da aba ${tab}:`, err);
  } finally {
    loading.value = false;
  }
};

const fetchAdminData = async () => {
  await fetchTabData();
};

// Debounce para busca
let searchTimeout: any = null;
const handleSearch = () => {
  if (searchTimeout) clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    const p = currentPagination.value;
    if (p) {
      p.page = 1;
      fetchTabData();
    }
  }, 500);
};

const changePage = (delta: number) => {
  const p = currentPagination.value;
  if (!p) return;
  
  const newPage = p.page + delta;
  if (newPage >= 1 && newPage <= p.totalPages) {
    p.page = newPage;
    fetchTabData();
  }
};

// Watchers para busca e troca de aba
watch(activeTab, (newTab) => {
  if (newTab !== 'announcements') {
    fetchTabData();
  }
}, { immediate: true });

// Watch para busca do currentPagination
watch(() => currentPagination.value?.search, () => handleSearch());
watch(() => (currentPagination.value as any)?.date, () => handleSearch());

const accessOrganization = async (orgId: number) => {
  try {
    await api.post('/organizations/switch', { organization_id: orgId });
    window.location.reload(); // Recarrega para aplicar as permissões e contexto da nova org
  } catch (err) {
    alert('Erro ao acessar organização');
  }
};

// Função para tratar o upload de imagem local
const handleFileUpload = (e: Event, mode: 'create' | 'edit') => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async (event) => {
    const rawBase64 = event.target?.result as string;
    try {
      // Comprime a imagem da sala antes de enviar
      const compressed = await compressImage(rawBase64, 1200, 800, 0.7);
      if (mode === 'create') roomForm.value.image_url = compressed;
      else editForm.value.image_url = compressed;
    } catch (err) {
      console.error('Erro ao comprimir imagem:', err);
      if (mode === 'create') roomForm.value.image_url = rawBase64;
      else editForm.value.image_url = rawBase64;
    }
  };
  reader.readAsDataURL(file);
};

// Formulários reativos para criação de salas e recursos
const roomForm = ref({ name: '', capacity: 0, location: '', description: '', image_url: '', google_meet_url: '', type: 'physical' as 'physical' | 'virtual', resource_ids: [] as number[] });
const roomErrors = ref({ name: '', capacity: '', location: '', description: '', image_url: '', google_meet_url: '' });
const roomGeneralError = ref('');
const resForm = ref({ 
  name: '', 
  description: '', 
  icon: 'Box', 
  quantity: 1, 
  fixed_room_id: null as number | null,
  owner_id: props.user?.id || null as number | null,
  owner_name: props.user?.name || '',
  is_room_resource: 1, // 1 for room, 0 for general
  status: 'available'
});
const userSearchResults = ref<User[]>([]);
const isSearchingUsers = ref(false);
const showUserResults = ref(false);

const searchUsers = async (query: string) => {
  if (!query || query.length < 2) {
    userSearchResults.value = [];
    showUserResults.value = false;
    return;
  }
  
  isSearchingUsers.value = true;
  try {
    const response = await api.get(`/users?search=${query}&limit=5`);
    const data = Array.isArray(response) ? response : (response.data?.data || response.data || []);
    userSearchResults.value = data;
    showUserResults.value = userSearchResults.value.length > 0;
  } catch (err) {
    console.error('Erro ao buscar usuários:', err);
  } finally {
    isSearchingUsers.value = false;
  }
};

const selectUser = (user: User) => {
  resForm.value.owner_id = user.id;
  resForm.value.owner_name = user.name;
  showUserResults.value = false;
};
const editingResource = ref<Resource | null>(null);

const startEditResource = (res: Resource) => {
  editingResource.value = res;
  resForm.value = {
    name: res.name,
    description: res.description || '',
    icon: res.icon || 'Box',
    quantity: res.quantity || 1,
    fixed_room_id: res.fixed_room_id || null,
    owner_id: res.owner_id || null,
    owner_name: res.owner_name || '',
    is_room_resource: res.is_room_resource !== undefined ? res.is_room_resource : 1,
    status: res.status || 'available'
  };
};

const cancelEditResource = () => {
  editingResource.value = null;
  resForm.value = { 
    name: '', 
    description: '', 
    icon: 'Box', 
    quantity: 1, 
    fixed_room_id: null,
    owner_id: props.user?.id || null,
    owner_name: props.user?.name || '',
    is_room_resource: 1,
    status: 'available'
  };
  userSearchResults.value = [];
  showUserResults.value = false;
};

const handleUpdateResource = async () => {
  if (!editingResource.value) return;
  try {
    await api.put(`/resources/${editingResource.value.id}`, resForm.value);
    alert('Recurso atualizado com sucesso!');
    cancelEditResource();
    fetchAdminData();
  } catch (err) {
    alert('Erro ao atualizar recurso');
  }
};

const resourceHistory = ref<any[]>([]);
const showHistoryModal = ref(false);
const selectedResourceForHistory = ref<Resource | null>(null);
const loadingHistory = ref(false);

const openResourceHistory = async (res: Resource) => {
  selectedResourceForHistory.value = res;
  showHistoryModal.value = true;
  loadingHistory.value = true;
  try {
    resourceHistory.value = await api.get(`/resources/${res.id}/history`);
  } catch (err) {
    console.error('Erro ao buscar histórico:', err);
  } finally {
    loadingHistory.value = false;
  }
};

// Controle do popup de seleção de tipo de sala
const showTypeSelectionModal = ref(false);
const isTypeSelected = ref(false);

const allResources = ref<Resource[]>([]);
const fetchAllResources = async () => {
  try {
    const response = await api.get('/resources?limit=1000');
    allResources.value = response.data || response;
  } catch (err) {
    console.error('Erro ao buscar todos os recursos:', err);
  }
};

const startRoomCreation = async () => {
  await fetchAllResources();
  showTypeSelectionModal.value = true;
  isTypeSelected.value = false;
  roomForm.value = { name: '', capacity: 0, location: '', description: '', image_url: '', google_meet_url: '', type: 'physical', resource_ids: [] };
};

const selectRoomType = (type: 'physical' | 'virtual') => {
  roomForm.value.type = type;
  isTypeSelected.value = true;
  showTypeSelectionModal.value = false;
};

// Ícones disponíveis para recursos
const availableIcons = [
  { name: 'Tv', icon: Tv },
  { name: 'Monitor', icon: Monitor },
  { name: 'Coffee', icon: Coffee },
  { name: 'Wifi', icon: Wifi },
  { name: 'AirVent', icon: AirVent },
  { name: 'PenTool', icon: PenTool },
  { name: 'Box', icon: Box },
  { name: 'Projector', icon: Projector },
  { name: 'Speaker', icon: Speaker },
  { name: 'Mic', icon: Mic },
  { name: 'Wind', icon: Wind },
  { name: 'Zap', icon: Zap },
  { name: 'Printer', icon: Printer },
  { name: 'Mouse', icon: Mouse },
  { name: 'Keyboard', icon: Keyboard },
  { name: 'Headphones', icon: Headphones },
  { name: 'Smartphone', icon: Smartphone },
  { name: 'Tablet', icon: Tablet },
  { name: 'Laptop', icon: Laptop },
  { name: 'HardDrive', icon: HardDrive },
  { name: 'Power', icon: Power },
  { name: 'Lightbulb', icon: Lightbulb },
  { name: 'Thermometer', icon: Thermometer },
  { name: 'Car', icon: Car },
  { name: 'Bike', icon: Bike },
  { name: 'Briefcase', icon: Briefcase },
  { name: 'Calendar', icon: Calendar },
  { name: 'Camera', icon: Camera },
  { name: 'Clock', icon: Clock },
  { name: 'Cloud', icon: Cloud },
  { name: 'CreditCard', icon: CreditCard },
  { name: 'FileText', icon: FileText },
  { name: 'Folder', icon: Folder },
  { name: 'Gift', icon: Gift },
  { name: 'Heart', icon: Heart },
  { name: 'Home', icon: Home },
  { name: 'Key', icon: Key },
  { name: 'Lock', icon: Lock },
  { name: 'Mail', icon: Mail },
  { name: 'Music', icon: Music },
  { name: 'Phone', icon: Phone },
  { name: 'Star', icon: Star },
  { name: 'Tag', icon: Tag },
  { name: 'UserIcon', icon: UserIcon }
];

// Função para obter o componente do ícone pelo nome
const getIconComponent = (iconName: string) => {
  const found = availableIcons.find(i => i.name === iconName);
  return found ? found.icon : Box;
};

// Estados para edição de sala
const showEditModal = ref(false);
const editingRoom = ref<Room | null>(null);
const editForm = ref({ name: '', capacity: 0, location: '', description: '', image_url: '', google_meet_url: '', type: 'physical' as 'physical' | 'virtual', resource_ids: [] as number[] });
const editErrors = ref({ name: '', capacity: '', location: '', description: '', image_url: '', google_meet_url: '' });
const editGeneralError = ref('');

onMounted(() => {
  // fetchTabData is called by the immediate watcher on activeTab
  window.addEventListener('app:data_change', () => fetchTabData());
});

onUnmounted(() => {
  window.removeEventListener('app:data_change', () => fetchTabData());
});

// Criação de uma nova sala
const handleAddRoom = async () => {
  // Limpa erros anteriores
  roomErrors.value = { name: '', capacity: '', location: '', description: '', image_url: '', google_meet_url: '' };
  roomGeneralError.value = '';

  // Validação client-side
  let hasError = false;
  if (!roomForm.value.name.trim()) {
    roomErrors.value.name = 'O nome da sala é obrigatório';
    hasError = true;
  }
  
  if (roomForm.value.type === 'physical') {
    if (!roomForm.value.capacity || roomForm.value.capacity <= 0) {
      roomErrors.value.capacity = 'A capacidade deve ser maior que zero';
      hasError = true;
    }
    if (!roomForm.value.location.trim()) {
      roomErrors.value.location = 'A localização é obrigatória';
      hasError = true;
    }
  }
  
  if (hasError) return;

  try {
    await api.post('/rooms', roomForm.value);
    alert('Sala adicionada com sucesso!');
    roomForm.value = { name: '', capacity: 0, location: '', description: '', image_url: '', google_meet_url: '', type: 'physical', resource_ids: [] };
    isTypeSelected.value = false;
    fetchAdminData(); // Atualiza a lista após adicionar
  } catch (err: any) { 
    roomGeneralError.value = 'Erro ao adicionar sala: ' + (err.message || 'Erro desconhecido');
    console.error(err); 
  }
};

// Edição de sala
const openEditModal = async (room: Room) => {
  editingRoom.value = room;
  await fetchAllResources();
  
  // Encontra recursos fixos para esta sala
  const fixedResourceIds = allResources.value
    .filter(r => r.fixed_room_id === room.id)
    .map(r => r.id);

  editForm.value = { 
    name: room.name, 
    capacity: room.capacity, 
    location: room.location, 
    description: room.description || '', 
    image_url: room.image_url || '',
    google_meet_url: room.google_meet_url || '',
    type: room.type || 'physical',
    resource_ids: fixedResourceIds
  };
  editErrors.value = { name: '', capacity: '', location: '', description: '', image_url: '', google_meet_url: '' };
  editGeneralError.value = '';
  showEditModal.value = true;
};

const handleUpdateRoom = async () => {
  if (!editingRoom.value) return;

  // Limpa erros anteriores
  editErrors.value = { name: '', capacity: '', location: '', description: '', image_url: '', google_meet_url: '' };
  editGeneralError.value = '';

  // Validação client-side
  let hasError = false;
  if (!editForm.value.name.trim()) {
    editErrors.value.name = 'O nome da sala é obrigatório';
    hasError = true;
  }
  
  if (editForm.value.type === 'physical') {
    if (!editForm.value.capacity || editForm.value.capacity <= 0) {
      editErrors.value.capacity = 'A capacidade deve ser maior que zero';
      hasError = true;
    }
    if (!editForm.value.location.trim()) {
      editErrors.value.location = 'A localização é obrigatória';
      hasError = true;
    }
  }
  
  if (hasError) return;

  try {
    await api.put(`/rooms/${editingRoom.value.id}`, editForm.value);
    alert('Sala atualizada com sucesso!');
    showEditModal.value = false;
    fetchAdminData();
  } catch (err: any) {
    editGeneralError.value = 'Erro ao atualizar sala: ' + (err.message || 'Erro desconhecido');
    console.error(err);
  }
};

// Exclusão de uma sala existente
const handleDeleteRoom = async (id: number) => {
  console.log('handleDeleteRoom chamado com ID:', id);
  if (!confirm('Tem certeza que deseja excluir esta sala?')) return;
  try {
    console.log('Enviando requisição DELETE para /rooms/' + id);
    const response = await api.delete(`/rooms/${id}`);
    console.log('Resposta da exclusão:', response);
    alert('Sala excluída com sucesso!');
    fetchAdminData();
  } catch (err: any) { 
    console.error('Erro na exclusão da sala:', err);
    alert('Erro ao excluir sala: ' + err.message);
  }
};

// Criação de um novo recurso (ex: Projetor, TV)
const handleAddResource = async () => {
  try {
    await api.post('/resources', resForm.value);
    alert('Recurso adicionado com sucesso!');
    resForm.value = { name: '', description: '', icon: 'Box', quantity: 1, fixed_room_id: null, owner_id: props.user?.id || null, owner_name: props.user?.name || '', is_room_resource: 1, status: 'available' };
    fetchAdminData();
  } catch (err: any) { 
    alert('Erro ao adicionar recurso: ' + err.message);
    console.error(err); 
  }
};

// Exclusão de um recurso
const handleDeleteResource = async (id: number) => {
  console.log('handleDeleteResource chamado com ID:', id);
  if (!confirm('Tem certeza que deseja excluir este recurso?')) return;
  try {
    console.log('Enviando requisição DELETE para /resources/' + id);
    const response = await api.delete(`/resources/${id}`);
    console.log('Resposta da exclusão:', response);
    alert('Recurso excluído com sucesso!');
    fetchAdminData();
  } catch (err: any) { 
    console.error('Erro na exclusão do recurso:', err);
    alert('Erro ao excluir recurso: ' + err.message);
  }
};

// Cancelamento de qualquer reserva (Ação de Admin)
const handleDeleteReservation = async (id: number) => {
  console.log('handleDeleteReservation chamado com ID:', id);
  if (!confirm('Tem certeza que deseja cancelar esta reserva?')) return;
  try {
    console.log('Enviando requisição DELETE para /reservations/' + id);
    const response = await api.delete(`/reservations/${id}`);
    console.log('Resposta do cancelamento:', response);
    alert('Reserva cancelada com sucesso!');
    fetchAdminData();
  } catch (err: any) { 
    console.error('Erro no cancelamento da reserva:', err);
    alert('Erro ao cancelar reserva: ' + err.message);
  }
};

// Exclusão de um usuário do sistema
const handleDeleteUser = async (id: number) => {
  console.log('handleDeleteUser chamado com ID:', id);
  if (!confirm('Tem certeza que deseja excluir este usuário?')) return;
  try {
    console.log('Enviando requisição DELETE para /users/' + id);
    const response = await api.delete(`/users/${id}`);
    console.log('Resposta da exclusão:', response);
    alert('Usuário excluído com sucesso!');
    fetchAdminData();
  } catch (err: any) { 
    console.error('Erro na exclusão do usuário:', err);
    alert('Erro ao excluir usuário: ' + err.message);
  }
};
</script>
