const API_URL = 'http://localhost:3000/api';
let token = '';

const api = async (endpoint, options = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  
  const res = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText || 'Erro desconhecido');
  return data;
};

async function runTests() {
  console.log('--- INICIANDO TESTES DO BACKEND ---');
  let errors = 0;
  
  const email = `teste_${Date.now()}@exemplo.com`;
  const pass = '123456';
  
  const runTest = async (name, testFn) => {
    try {
      await testFn();
      console.log(`✅ SUCESSO: ${name}`);
    } catch (err) {
      console.log(`❌ ERRO: ${name}`);
      console.log(`   Motivo: ${err.message}`);
      errors++;
    }
  };

  // 1. Register e Login
  await runTest('Registro de Conta/Org (/auth/register)', async () => {
    const data = await api('/auth/register', { method: 'POST', body: { name: 'E2E Test', email, password: pass } });
    if (!data.token) throw new Error('Token não retornado');
    token = data.token;
  });

  await runTest('Login da Conta (/auth/login)', async () => {
    const data = await api('/auth/login', { method: 'POST', body: { email, password: pass } });
    if (!data.token) throw new Error('Token não retornado');
    token = data.token; // Update token just in case
  });

  // 2. Profile
  await runTest('Busca de Perfil (/auth/me)', async () => {
    const data = await api('/auth/me');
    if (data.email !== email) throw new Error('Email retornado não confere');
  });

  await runTest('Edição de Perfil (/profile)', async () => {
    await api('/profile', { method: 'PUT', body: { whatsapp_number: '11999999999', whatsapp_notifications: 1 } });
    const me = await api('/auth/me');
    if (me.whatsapp_number !== '11999999999') throw new Error('WhatsApp não foi salvo corretamente');
  });

  // 3. Orgs
  await runTest('Minha Organização (/organizations/my)', async () => {
    const data = await api('/organizations/my');
    if (!data.name) throw new Error('Org não retornou dados');
  });

  let newOrgId = '';
  await runTest('Criar Organização Extra (/organizations)', async () => {
    const data = await api('/organizations', { method: 'POST', body: { name: 'Org Extra', description: 'Test' } });
    newOrgId = data.id;
  });

  await runTest('Trocar de Organização (/organizations/switch)', async () => {
    await api('/organizations/switch', { method: 'POST', body: { organization_id: newOrgId } });
    const tokenData = await api('/auth/login', { method: 'POST', body: { email, password: pass } });
    token = tokenData.token;
  });

  // 4. Recursos e Salas
  let roomId = '';
  await runTest('Criar Sala (/rooms)', async () => {
    const data = await api('/rooms', { method: 'POST', body: { name: 'Sala de Teste', capacity: 10, location: 'SP', type: 'physical' } });
    roomId = data.id;
  });

  await runTest('Listar Salas (/rooms)', async () => {
    const data = await api('/rooms');
    if (data.length === 0) throw new Error('Sala não foi listada');
  });

  let resourceId = '';
  await runTest('Criar Recurso Extra (/resources)', async () => {
    const data = await api('/resources', { method: 'POST', body: { name: 'Projetor', description: '4K', icon: 'Box' } });
    resourceId = data.id;
  });

  // 5. Reservas
  let reservationId = '';
  await runTest('Criar Reserva (/reservations)', async () => {
    const data = await api('/reservations', { method: 'POST', body: { 
      room_id: roomId, 
      start_time: new Date(Date.now() + 10000).toISOString(),
      end_time: new Date(Date.now() + 3600000).toISOString(),
      title: 'Reunião E2E',
      resource_ids: [resourceId]
    }});
    reservationId = data.id;
  });

  await runTest('Tratar Conflito de Reserva (/reservations)', async () => {
    try {
      await api('/reservations', { method: 'POST', body: { 
        room_id: roomId, 
        start_time: new Date(Date.now() + 10000).toISOString(),
        end_time: new Date(Date.now() + 3600000).toISOString(),
        title: 'Reunião Conflitante',
      }});
      throw new Error('A API permitiu conflito de horários!');
    } catch (err) {
      if (err.message === 'A API permitiu conflito de horários!') throw err;
      // Esperado falhar! Sucesso.
    }
  });

  await runTest('Listar Reservas (/reservations)', async () => {
    const data = await api('/reservations');
    if (data.length === 0) throw new Error('Reserva não foi listada');
  });

  await runTest('Listar Notificações (/notifications)', async () => {
    const data = await api('/notifications');
    if (!Array.isArray(data)) throw new Error('Não retornou um array');
  });

  // 6. Limpeza
  await runTest('Deletar Reserva (/reservations/:id)', async () => {
    await api(`/reservations/${reservationId}`, { method: 'DELETE' });
  });

  console.log('--- TESTES FINALIZADOS ---');
  if (errors > 0) {
    console.log(`❌ ${errors} teste(s) falharam. Verifique os logs acima.`);
  } else {
    console.log('🚀 TODOS OS TESTES PASSARAM COM SUCESSO! 100% FUNCIONAL!');
  }
}

runTests();
