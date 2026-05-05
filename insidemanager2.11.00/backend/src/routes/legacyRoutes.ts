import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { autenticarToken } from '../middlewares/authMiddleware';

import * as authService from '../services/authService';

const router = Router();
const prisma = new PrismaClient();

// ========================
// PUBLIC ROUTES
// ========================
router.post('/auth/register', async (req: any, res: any) => {
  try {
    // Adaptador: O frontend legado envia { name, email, password }
    // O novo fluxo espera { nome_fantasia, email, senha, ... }
    const { name, email, password } = req.body;
    
    const dadosSaaS = {
      nome_fantasia: `Empresa de ${name}`,
      razao_social: `Razão Social de ${name}`,
      cnpj: `TEMP-${Date.now()}`,
      email,
      nome_gestor: name,
      senha: password,
      telefone: ''
    };

    const resultado = await authService.registrarEmpresa(dadosSaaS);
    const { gestor, empresa } = resultado;

    // Gera o token (mantendo compatibilidade com o que o frontend espera)
    const jwt = require('jsonwebtoken');
    const JWT_SECRET = process.env.JWT_SECRET || 'sua_chave_secreta_super_segura_aqui';
    const token = jwt.sign(
      { 
        id: gestor.id.toString(), 
        perfil: gestor.perfil,
        empresa_id: empresa.id.toString()
      },
      JWT_SECRET,
      { expiresIn: '8h' }
    );
    
    res.json({ 
      token, 
      user: { 
        id: Number(gestor.id), 
        name: gestor.nome, 
        email: gestor.email, 
        whatsapp_number: gestor.telefone || '',
        whatsapp_notifications: gestor.sms_notifications || false,
        email_notifications: gestor.email_notifications || false,
        google_calendar_connected: gestor.google_calendar_connected || false,
        role: 'user',
        org_role: 'owner',
        organization_id: Number(empresa.id),
        organization_name: empresa.nome_fantasia,
        avatar_url: gestor.avatar_url
      } 
    });
  } catch (err: any) {
    console.error('Erro no registro legado:', err);
    res.status(400).json({ error: err.message });
  }
});

router.post('/auth/signup', async (req: any, res: any) => {
  try {
    const { name, email, password, telefone, whatsapp_number } = req.body;
    const tel = whatsapp_number || telefone || '';
    const user = await authService.registrarUsuario({ 
      nome: name, 
      email, 
      password, 
      telefone: tel 
    });
    
    // Gera o token para login imediato
    const jwt = require('jsonwebtoken');
    const JWT_SECRET = process.env.JWT_SECRET || 'sua_chave_secreta_super_segura_aqui';
    const token = jwt.sign(
      { 
        id: user.id.toString(), 
        perfil: user.perfil,
        empresa_id: null 
      },
      JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      token,
      user: {
        id: Number(user.id),
        name: user.nome,
        email: user.email,
        whatsapp_number: user.telefone || '',
        whatsapp_notifications: user.sms_notifications || false,
        email_notifications: user.email_notifications || false,
        google_calendar_connected: user.google_calendar_connected || false,
        role: 'user',
        org_role: 'member',
        organization_id: null,
        organization_name: '',
        avatar_url: user.avatar_url
      }
    });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/auth/login', async (req: any, res: any) => {
  try {
    const { email, password } = req.body;
    const loginResult = await authService.login(email, password);
    
    // Busca usuário com a organização ativa atual
    const user = await prisma.usuario.findUnique({ 
      where: { id: BigInt(loginResult.usuario.id) },
      include: { 
        vinculos: {
          include: { empresa: true }
        }
      }
    });

    if (!user) return res.status(404).json({ error: 'Usuário não encontrado.' });

    // Pega a organização ativa ou a primeira do vínculo
    const activeOrgId = user.organizacao_ativa_id || (user.vinculos.length > 0 ? user.vinculos[0].empresa_id : null);
    const activeVinculo = user.vinculos.find(v => v.empresa_id === activeOrgId);
    const activeEmpresa = activeVinculo?.empresa;

    res.json({
      token: loginResult.token,
      user: {
        id: Number(user.id),
        name: user.nome,
        email: user.email,
        whatsapp_number: user.telefone || '',
        whatsapp_notifications: user.sms_notifications || false,
        email_notifications: user.email_notifications || false,
        google_calendar_connected: user.google_calendar_connected || false,
        role: user.perfil === 'admin' ? 'admin' : 'user',
        org_role: (activeVinculo?.cargo === 'admin' ? 'moderator' : activeVinculo?.cargo) || 'member',
        organization_id: activeOrgId ? Number(activeOrgId) : null,
        organization_name: activeEmpresa?.nome_fantasia || '',
        avatar_url: user.avatar_url
      }
    });
  } catch (err: any) {
    res.status(401).json({ error: err.message });
  }
});

router.post('/auth/forgot-password', async (req: any, res: any) => {
  try {
    const { email } = req.body;
    const user = await prisma.usuario.findUnique({ where: { email } });
    if (!user) {
      return res.json({ message: 'Se o e-mail existir, um link de recuperação foi enviado.' });
    }
    console.log(`[RECUPERAÇÃO DE SENHA] Token fictício gerado para ${email}: RESET_TOKEN_123`);
    res.json({ message: 'Instruções enviadas para seu e-mail.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/auth/reset-password', async (req: any, res: any) => {
  try {
    const { email, token, newPassword } = req.body;
    const user = await prisma.usuario.findUnique({ where: { email } });
    if (!user) return res.status(404).json({ error: 'Usuário não encontrado.' });
    
    // Require token to exist to simulate real token usage
    if (!token) return res.status(400).json({ error: 'Token inválido.' });

    const senhaHash = await authService.hashPassword(newPassword);
    
    await prisma.usuario.update({
      where: email,
      data: { senha_hash: senhaHash }
    });
    
    res.json({ message: 'Senha redefinida com sucesso!' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});


// Aplica autenticação em todas as rotas legadas
router.use(autenticarToken);

// ========================
// RECURSOS (Antigos Resources/Itens)
// ========================
router.get('/resources', async (req: any, res) => {
  const empresaId = req.usuario.empresa_id;
  if (!empresaId) return res.json([]);
  
  const recursos = await prisma.recurso.findMany({
    where: { empresa_id: BigInt(empresaId) },
    include: { categoria: true }
  });

  const parsed = recursos
    .filter(r => r.categoria && !r.categoria.nome.toLowerCase().includes('sala'))
    .map(r => {
      let meta: any = {};
      try {
        if (r.imagem_url) meta = JSON.parse(r.imagem_url);
      } catch (e) {}

      return {
        id: r.id.toString(),
        name: r.nome,
        description: r.descricao || '',
        icon: meta.icon || 'Box',
        is_room_resource: meta.is_room_resource || 0,
        fixed_room_id: meta.fixed_room_id || null,
        owner_id: meta.owner_id || null,
        owner_name: meta.owner_name || '',
        status: r.status === 'disponivel' ? 'available' : 'unavailable'
      };
    });
  res.json(parsed);
});

router.post('/resources', async (req: any, res) => {
  const empresaId = req.usuario.empresa_id;
  const { name, description, icon, quantity, is_room_resource, fixed_room_id, owner_id, owner_name, status } = req.body;
  const qtd = quantity ? Number(quantity) : 1;

  let categoria = await prisma.categoriaRecurso.findFirst({ where: { nome: 'Equipamento', empresa_id: BigInt(empresaId) } });
  if (!categoria) {
    categoria = await prisma.categoriaRecurso.create({ data: { nome: 'Equipamento', empresa_id: BigInt(empresaId) } });
  }

  let localPadrao = await prisma.local.findFirst({ where: { nome: 'Geral', empresa_id: BigInt(empresaId) } });
  if (!localPadrao) {
    localPadrao = await prisma.local.create({ data: { nome: 'Geral', empresa_id: BigInt(empresaId) } });
  }

  const ids: number[] = [];
  const metaJson = JSON.stringify({
    icon: icon || 'Box',
    is_room_resource: is_room_resource !== undefined ? is_room_resource : 1,
    fixed_room_id: fixed_room_id || null,
    owner_id: owner_id || null,
    owner_name: owner_name || ''
  });

  for (let i = 0; i < qtd; i++) {
    const result = await prisma.recurso.create({
      data: {
        empresa_id: BigInt(empresaId),
        categoria_id: categoria.id,
        local_id: localPadrao.id,
        codigo_patrimonio: `RES-${Date.now()}-${i}`,
        nome: qtd > 1 ? `${name} ${i + 1}` : name,
        descricao: description,
        imagem_url: metaJson,
        status: status === 'unavailable' ? 'manutencao' : 'disponivel',
        requer_aprovacao: false
      }
    });
    ids.push(Number(result.id));
  }

  res.status(201).json({ success: true, ids, id: ids[0] }); // Retornar id único por compatibilidade
});

router.delete('/resources/:id', async (req: any, res) => {
  await prisma.recurso.delete({ where: { id: BigInt(req.params.id) } });
  res.json({ success: true });
});

// ========================
// ROOMS (Novas Salas Físicas/Virtuais)
// ========================
router.get('/rooms', async (req: any, res) => {
  const empresaId = req.usuario.empresa_id;
  if (!empresaId) return res.json([]);
  
  const salas = await prisma.sala.findMany({
    where: { empresa_id: BigInt(empresaId) },
    include: { local: true }
  });

  const parsed = salas.map(s => ({
    id: s.id.toString(),
    name: s.nome,
    capacity: s.capacidade || s.local?.capacidade || 0,
    location: s.local?.nome || 'S/ Local',
    description: s.descricao || '',
    image_url: s.imagem_url || '',
    type: s.tipo,
    google_meet_url: s.google_meet_url || ''
  }));
  res.json(parsed);
});

router.post('/rooms', async (req: any, res) => {
  const empresaId = req.usuario.empresa_id;
  const { name, capacity, location, description, type, image_url, google_meet_url } = req.body;

  let local = await prisma.local.findFirst({ where: { nome: location || 'Online', empresa_id: BigInt(empresaId) } });
  if (!local) {
    local = await prisma.local.create({
      data: { nome: location || 'Online', capacidade: capacity || 0, empresa_id: BigInt(empresaId) }
    });
  }

  const result = await prisma.sala.create({
    data: {
      empresa_id: BigInt(empresaId),
      local_id: local.id,
      nome: name,
      descricao: description,
      capacidade: capacity ? Number(capacity) : 0,
      tipo: type || 'physical',
      imagem_url: image_url,
      google_meet_url: google_meet_url,
      requer_aprovacao: false,
    }
  });

  res.status(201).json({ id: Number(result.id) });
});

router.put('/rooms/:id', async (req: any, res) => {
  try {
    const { name, description, image_url, capacity, location, google_meet_url } = req.body;
    const empresaId = req.usuario.empresa_id;

    let local = await prisma.local.findFirst({ 
      where: { nome: location || 'Online', empresa_id: BigInt(empresaId) } 
    });

    if (!local) {
      local = await prisma.local.create({
        data: { nome: location || 'Online', capacidade: capacity || 0, empresa_id: BigInt(empresaId) }
      });
    } else {
      // Update capacity if it changed
      await prisma.local.update({
        where: { id: local.id },
        data: { capacidade: capacity || 0 }
      });
    }

    await prisma.sala.update({
      where: { id: BigInt(req.params.id) },
      data: { 
        nome: name, 
        descricao: description, 
        imagem_url: image_url,
        google_meet_url: google_meet_url,
        capacidade: capacity ? Number(capacity) : 0,
        local_id: local.id
      }
    });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/resources/:id', async (req: any, res) => {
  try {
    const { name, description, icon, is_room_resource, fixed_room_id, owner_id, owner_name, status } = req.body;
    
    const metaJson = JSON.stringify({
      icon: icon || 'Box',
      is_room_resource: is_room_resource !== undefined ? is_room_resource : 1,
      fixed_room_id: fixed_room_id || null,
      owner_id: owner_id || null,
      owner_name: owner_name || ''
    });

    await prisma.recurso.update({
      where: { id: BigInt(req.params.id) },
      data: { 
        nome: name, 
        descricao: description,
        imagem_url: metaJson,
        status: status === 'unavailable' ? 'manutencao' : 'disponivel'
      }
    });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});


router.delete('/rooms/:id', async (req: any, res) => {
  await prisma.sala.delete({ where: { id: BigInt(req.params.id) } });
  res.json({ success: true });
});

router.delete('/resources/:id', async (req: any, res) => {
  await prisma.recurso.delete({ where: { id: BigInt(req.params.id) } });
  res.json({ success: true });
});

// ========================
// RESERVATIONS (Reservas)
// ========================
router.post('/reservations', async (req: any, res) => {
  try {
    const { room_id, start_time, end_time, title, resource_ids, link_virtual } = req.body;
    const inicio = new Date(start_time);
    const fim = new Date(end_time);

    if (!room_id) return res.status(400).json({ error: 'ID da sala é obrigatório.' });

    // CONFLICT CHECK (Important!)
    // O room_id agora pode ser uma Sala ou um Recurso (pelo fluxo legado)
    // Mas a prioridade agora é verificar na tabela Sala
    const todosRecursos = (resource_ids || []).map((id: any) => BigInt(id));
    
    // Verifica conflito na nova estrutura (Sala + Recursos Adicionais)
    const conflito = await prisma.reserva.findFirst({
      where: {
        OR: [
          { sala_id: BigInt(room_id) },
          { recurso_id: { in: todosRecursos } },
          { recursos_adicionais: { some: { recurso_id: { in: [...todosRecursos, BigInt(room_id)] } } } }
        ],
        status: { in: ['pendente', 'aprovada'] },
        AND: [
          { data_inicio: { lt: fim } },
          { data_fim: { gt: inicio } }
        ]
      }
    });

    if (conflito) {
      return res.status(400).json({ error: 'Um dos recursos ou a sala já possui uma reserva para este horário.' });
    }


  const result = await prisma.reserva.create({
    data: {
      empresa_id: BigInt(req.usuario.empresa_id),
      usuario_id: BigInt(req.usuario.id),
      sala_id: BigInt(room_id),
      data_inicio: inicio,
      data_fim: fim,
      titulo: title,
      link_virtual: link_virtual,
      status: 'aprovada',
      recursos_adicionais: resource_ids && resource_ids.length > 0 ? {
        create: resource_ids.map((id: any) => ({ recurso_id: BigInt(id) }))
      } : undefined
    }
  });
    res.status(201).json({ id: result.id.toString() });
  } catch (error: any) {
    console.error('Erro ao criar reserva:', error);
    res.status(500).json({ error: error.message });
  }
});


router.get('/reservations', async (req: any, res) => {
  const empresaId = req.usuario.empresa_id;
  if (!empresaId) return res.json([]);
  
  const reservas = await prisma.reserva.findMany({
    where: { empresa_id: BigInt(empresaId) },
    include: { sala: true, recurso: true, usuario: true, recursos_adicionais: { include: { recurso: true } } }
  });

  const parsed = reservas.map(r => ({
    id: Number(r.id),
    room_id: Number(r.sala_id || r.recurso_id),
    user_id: Number(r.usuario_id),
    start_time: r.data_inicio.toISOString(),
    end_time: r.data_fim.toISOString(),
    title: r.titulo,
    room_name: r.sala?.nome || r.recurso?.nome || 'Item removido',
    user_name: r.usuario?.nome || 'Usuário removido',
    link_virtual: r.link_virtual || '',
    resources: r.recursos_adicionais?.map(ra => ({ id: Number(ra.recurso_id), name: ra.recurso?.nome })) || []
  }));
  res.json(parsed);
});

router.delete('/reservations/:id', async (req: any, res) => {
  try {
    await prisma.reservaRecurso.deleteMany({ where: { reserva_id: BigInt(req.params.id) } });
    await prisma.reserva.delete({ where: { id: BigInt(req.params.id) } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ========================
// USERS E ORGANIZATIONS
// ========================
router.get('/users', async (req: any, res) => {
  if (!req.usuario?.empresa_id) return res.json([]);
  const users = await prisma.usuario.findMany({
    where: { 
      vinculos: { 
        some: { 
          empresa_id: BigInt(req.usuario.empresa_id) 
        } 
      }, 
      ativo: true 
    }
  });
  res.json(users.map(u => ({ 
    id: Number(u.id), 
    name: u.nome, 
    email: u.email, 
    role: u.perfil === 'admin' ? 'admin' : 'user'
  })));
});

router.delete('/users/:id', async (req: any, res) => {
  await prisma.usuario.update({ where: { id: BigInt(req.params.id) }, data: { ativo: false } });
  res.json({ success: true });
});

router.get('/organizations', async (req: any, res) => {
  const orgs = await prisma.empresa.findMany({ where: { ativo: true } });
  res.json(orgs.map(o => ({ 
    id: Number(o.id), 
    name: o.nome_fantasia, 
    code: o.cnpj || '',
    description: o.descricao || '',
    logo_url: o.logo_url || '',
    banner_url: o.banner_url || '',
    primary_color: o.primary_color || '#ea580c'
  })));
});

router.get('/organizations/my', async (req: any, res) => {
  try {
    const activeOrgId = req.usuario.empresa_id;
    if(!activeOrgId) return res.status(404).json({error: 'Sem org ativa'});
    
    const emp = await prisma.empresa.findUnique({ where: { id: BigInt(activeOrgId) } });
    if(!emp) return res.status(404).json({error: 'Sem org'});
    
    res.json({ 
      id: Number(emp.id), 
      name: emp.nome_fantasia, 
      code: emp.cnpj,
      description: emp.descricao || '',
      logo_url: emp.logo_url || '',
      banner_url: emp.banner_url || '',
      primary_color: emp.primary_color || '#ea580c'
    });
  } catch (error: any) {
    console.error('Erro em organizations/my:', error);
    res.status(500).json({ error: error.message });
  }
});

router.put('/organizations/my', async (req: any, res) => {
  if (!req.usuario?.empresa_id) return res.status(403).json({ error: 'Não autorizado' });
  const { name, description, logo_url, banner_url, primary_color } = req.body;
  
  await prisma.empresa.update({ 
    where: { id: BigInt(req.usuario.empresa_id) },
    data: { 
      nome_fantasia: name,
      descricao: description,
      logo_url,
      banner_url,
      primary_color
    }
  });
  res.json({ success: true });
});

router.get('/organizations/list', async (req: any, res) => {
  const user = await prisma.usuario.findUnique({
    where: { id: BigInt(req.usuario.id) },
    include: {
      vinculos: {
        include: { empresa: true }
      }
    }
  });

  if (!user) return res.json([]);
  
  const orgs = user.vinculos.map(v => ({ 
    id: Number(v.empresa.id), 
    name: v.empresa.nome_fantasia,
    logo_url: v.empresa.logo_url || '',
    role: v.cargo === 'admin' ? 'moderator' : v.cargo
  }));
  res.json(orgs);
});

router.get('/organizations/members', async (req: any, res) => {
  if (!req.usuario?.empresa_id) return res.json([]);
  const members = await prisma.usuario.findMany({
    where: { 
      vinculos: { 
        some: { 
          empresa_id: BigInt(req.usuario.empresa_id) 
        } 
      }, 
      ativo: true 
    },
    include: {
      vinculos: {
        where: { empresa_id: BigInt(req.usuario.empresa_id) }
      }
    }
  });
  res.json(members.map(m => ({
    id: Number(m.id),
    name: m.nome,
    email: m.email,
    org_role: (m.vinculos[0]?.cargo === 'admin' ? 'moderator' : m.vinculos[0]?.cargo) || 'member',
    avatar_url: m.avatar_url || null
  })));
});

router.post('/organizations/join', async (req: any, res) => {
  try {
    const { code } = req.body; 
    const emp = await prisma.empresa.findUnique({ where: { cnpj: code } });
    if (!emp) return res.status(404).json({ error: 'Organização não encontrada.' });
    
    // Cria o vínculo se não existir
    await prisma.usuarioEmpresa.upsert({
      where: {
        usuario_id_empresa_id: {
          usuario_id: BigInt(req.usuario.id),
          empresa_id: emp.id
        }
      },
      update: {}, // Não rebaixa o cargo se já existir vínculo
      create: {
        usuario_id: BigInt(req.usuario.id),
        empresa_id: emp.id,
        cargo: 'member'
      }
    });

    // Torna ativa
    await prisma.usuario.update({
      where: { id: BigInt(req.usuario.id) },
      data: { organizacao_ativa_id: emp.id }
    });

    res.json({ 
      organization: { 
        id: emp.id.toString(), 
        name: emp.nome_fantasia, 
        code: emp.cnpj 
      } 
    });
  } catch (error: any) {
    console.error('Erro ao entrar na organização:', error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/organizations', async (req: any, res) => {
  try {
    const { name, description } = req.body;
    const result = await prisma.empresa.create({
      data: {
        nome_fantasia: name,
        descricao: description,
        cnpj: `ORG-${Date.now()}`
      }
    });
    
    // Vincula o criador como gestor nesta empresa
    await prisma.usuarioEmpresa.create({
      data: {
        usuario_id: BigInt(req.usuario.id),
        empresa_id: result.id,
        cargo: 'owner'
      }
    });

    // Define como ativa
    await prisma.usuario.update({
      where: { id: BigInt(req.usuario.id) },
      data: { organizacao_ativa_id: result.id }
    });

    res.status(201).json({ 
      id: result.id.toString(), 
      name: result.nome_fantasia, 
      code: result.cnpj 
    });
  } catch (error: any) {
    console.error('Erro ao criar organização:', error);
    res.status(500).json({ error: error.message });
  }
});


router.post('/organizations/switch', async (req: any, res) => {
  const { organization_id } = req.body;
  
  // Verifica se o usuário pertence a esta org
  const vinculo = await prisma.usuarioEmpresa.findUnique({
    where: {
      usuario_id_empresa_id: {
        usuario_id: BigInt(req.usuario.id),
        empresa_id: BigInt(organization_id)
      }
    }
  });

  if (!vinculo) {
    return res.status(403).json({ error: 'Você não faz parte desta organização.' });
  }

  await prisma.usuario.update({
    where: { id: BigInt(req.usuario.id) },
    data: { organizacao_ativa_id: BigInt(organization_id) }
  });

  // Notifica a mudança de organização
  try {
    await notificacaoService.criarNotificacaoInterna({
      usuario_id: req.usuario.id,
      empresa_id: organization_id,
      tipo: 'confirmacao',
      canal: 'push',
      mensagem: `Você entrou na organização. Sincronização e painel prontos!`
    });
  } catch(e) { console.error(e); }

  res.json({ success: true });
});

router.post('/organizations/leave', async (req: any, res) => {
  try {
    const { action, newOwnerId } = req.body;
    const usuarioId = BigInt(req.usuario.id);
    const empresaId = req.usuario.empresa_id ? BigInt(req.usuario.empresa_id) : null;

    if (!empresaId) return res.status(400).json({ error: 'Nenhuma organização ativa.' });

    if (action === 'transfer' && newOwnerId) {
      await prisma.$transaction([
        prisma.usuarioEmpresa.update({
          where: { usuario_id_empresa_id: { usuario_id: usuarioId, empresa_id: empresaId } },
          data: { cargo: 'member' }
        }),
        prisma.usuarioEmpresa.update({
          where: { usuario_id_empresa_id: { usuario_id: BigInt(newOwnerId), empresa_id: empresaId } },
          data: { cargo: 'owner' }
        })
      ]);
    }

    await prisma.usuarioEmpresa.delete({
      where: {
        usuario_id_empresa_id: {
          usuario_id: usuarioId,
          empresa_id: empresaId
        }
      }
    });

    // Limpa org ativa
    await prisma.usuario.update({
      where: { id: usuarioId },
      data: { organizacao_ativa_id: null }
    });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/organizations/members/:userId/role', async (req: any, res: any) => {
  try {
    const { role } = req.body;
    const empresaId = req.usuario.empresa_id;

    if (!empresaId) return res.status(400).json({ error: 'Organização ativa obrigatória.' });

    // Mapeia moderator (frontend) para admin (backend)
    const dbCargo = role === 'moderator' ? 'admin' : role;
    const perfil = role === 'owner' || role === 'moderator' ? 'gestor' : 'usuario';

    await prisma.$transaction([
      prisma.usuario.update({
        where: { id: BigInt(req.params.userId) },
        data: { perfil }
      }),
      prisma.usuarioEmpresa.update({
        where: {
          usuario_id_empresa_id: {
            usuario_id: BigInt(req.params.userId),
            empresa_id: BigInt(empresaId)
          }
        },
        data: { cargo: dbCargo as any }
      })
    ]);

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/organizations/members/:userId', async (req: any, res) => {
  await prisma.usuarioEmpresa.delete({
    where: {
      usuario_id_empresa_id: {
        usuario_id: BigInt(req.params.userId),
        empresa_id: BigInt(req.usuario.empresa_id)
      }
    }
  });
  res.json({ success: true });
});

// ==========================================
// DELETE ORGANIZATION (Admin ou Dono)
// ==========================================
router.delete('/organizations/:id', async (req: any, res: any) => {
  try {
    const orgId = BigInt(req.params.id);
    
    // Verifica se o usuário é dono da org ou admin global
    const vinculo = await prisma.usuarioEmpresa.findUnique({
      where: {
        usuario_id_empresa_id: {
          usuario_id: BigInt(req.usuario.id),
          empresa_id: orgId
        }
      }
    });

    if (!vinculo && req.usuario.perfil !== 'admin') {
      return res.status(403).json({ error: 'Sem permissão para deletar esta organização.' });
    }

    if (vinculo && vinculo.cargo !== 'owner' && req.usuario.perfil !== 'admin') {
      return res.status(403).json({ error: 'Apenas o dono ou um administrador pode deletar a organização.' });
    }

    // Remove todos os vínculos de membros desta org
    await prisma.usuarioEmpresa.deleteMany({
      where: { empresa_id: orgId }
    });

    // Limpa a organizacao_ativa_id dos usuários que tinham esta como ativa
    await prisma.usuario.updateMany({
      where: { organizacao_ativa_id: orgId },
      data: { organizacao_ativa_id: null }
    });

    // Desativa a empresa (soft delete)
    await prisma.empresa.update({
      where: { id: orgId },
      data: { ativo: false }
    });

    res.json({ success: true, message: 'Organização deletada com sucesso.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

import * as notificacaoService from '../services/notificacaoService';

// ==========================================
// NOTIFICAÇÕES
// ==========================================
router.get('/notifications', async (req: any, res: any) => {
  try {
    if (!req.usuario?.empresa_id) return res.json([]);
    const notificacoes = await notificacaoService.listarMinhasNotificacoes(
      req.usuario.id,
      req.usuario.empresa_id
    );
    // Adapta para o frontend
    res.json(notificacoes.map((n: any) => {
      let uiType = 'info';
      let title = 'Notificação';
      if (n.tipo === 'confirmacao' || n.tipo === 'aprovacao') {
        uiType = 'success';
        title = n.tipo === 'aprovacao' ? 'Reserva Aprovada' : 'Reserva Confirmada';
      } else if (n.tipo === 'cancelamento') {
        uiType = 'error';
        title = 'Reserva Cancelada';
      } else if (n.tipo === 'lembrete') {
        uiType = 'warning';
        title = 'Lembrete de Reunião';
      }

      return {
        id: Number(n.id),
        title: title,
        message: n.mensagem,
        type: uiType,
        is_read: n.lida ? 1 : 0,
        created_at: n.criado_em.toISOString()
      };
    }));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/notifications/read-all', async (req: any, res: any) => {
  try {
    if (!req.usuario?.empresa_id) return res.json({ success: true });
    
    // Como notificacaoService tem apenas 'marcarComoLida' individual, faremos no Prisma direto
    await prisma.notificacao.updateMany({
      where: {
        usuario_id: BigInt(req.usuario.id),
        empresa_id: BigInt(req.usuario.empresa_id),
        lida: false
      },
      data: { lida: true }
    });
    
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/notifications/:id/read', async (req: any, res: any) => {
  try {
    if (!req.usuario?.empresa_id) return res.json({ success: true });
    
    await notificacaoService.marcarComoLida(
      req.params.id,
      req.usuario.id,
      req.usuario.empresa_id
    );
    
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/notifications/:id', async (req: any, res: any) => {
  try {
    if (!req.usuario?.empresa_id) return res.status(403).json({ error: 'Não autorizado' });
    
    await prisma.notificacao.delete({
      where: {
        id: BigInt(req.params.id),
        usuario_id: BigInt(req.usuario.id),
        empresa_id: BigInt(req.usuario.empresa_id)
      }
    });
    
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// AUTH ME
// ==========================================
router.get('/auth/me', async (req: any, res: any) => {
  try {
    const user = await prisma.usuario.findUnique({ 
      where: { id: BigInt(req.usuario.id) }, 
      include: { 
        vinculos: {
          where: { empresa_id: req.usuario.empresa_id ? BigInt(req.usuario.empresa_id) : undefined },
          include: { empresa: true }
        }
      }
    });
    
    if(!user) return res.status(404).json({error: 'não achei'});
    
    // Pega o vínculo ativo baseado no que está no token (extraído pelo middleware)
    const activeVinculo = user.vinculos.find(v => Number(v.empresa_id) === Number(req.usuario.empresa_id));
    
    res.json({
      id: Number(user.id),
      name: user.nome,
      email: user.email,
      whatsapp_number: user.telefone || '',
      whatsapp_notifications: user.sms_notifications || false,
      email_notifications: user.email_notifications || false,
      google_calendar_connected: user.google_calendar_connected || false,
      role: user.perfil === 'admin' ? 'admin' : 'user',
      org_role: (activeVinculo?.cargo === 'admin' ? 'moderator' : activeVinculo?.cargo) || 'member',
      organization_id: req.usuario.empresa_id ? Number(req.usuario.empresa_id) : null,
      organization_name: activeVinculo?.empresa ? activeVinculo.empresa.nome_fantasia : '',
      avatar_url: user.avatar_url
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/profile', async (req: any, res: any) => {
  try {
    const { password, name, avatar_url, whatsapp_number, whatsapp_notifications, email_notifications, google_calendar_connected } = req.body;
    
    const updateData: any = {};
    if (password) updateData.senha_hash = await authService.hashPassword(password);
    if (name) updateData.nome = name;
    if (avatar_url) updateData.avatar_url = avatar_url;
    if (whatsapp_number !== undefined) updateData.telefone = whatsapp_number;
    if (whatsapp_notifications !== undefined) updateData.sms_notifications = Boolean(Number(whatsapp_notifications));
    if (email_notifications !== undefined) updateData.email_notifications = Boolean(Number(email_notifications));
    if (google_calendar_connected !== undefined) updateData.google_calendar_connected = Boolean(Number(google_calendar_connected));

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ error: 'Nenhum dado válido para atualizar.' });
    }
    
    await prisma.usuario.update({
      where: { id: BigInt(req.usuario.id) },
      data: updateData
    });
    
    res.json({ success: true, message: 'Perfil atualizado com sucesso.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
