import request from 'supertest';
import app from '../src/app';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

describe('Fluxo de Bloqueio de Recursos e Notificações', () => {
  let tokenGestor: string;
  let tokenUsuario: string;
  let empresaId: bigint;
  let usuarioId: bigint;
  let recursoId: bigint;
  let reservaId: bigint;

  const emailGestor = `gestor_manutencao_${Date.now()}@teste.com`;
  const emailUsuario = `usuario_afetado_${Date.now()}@teste.com`;

  beforeAll(async () => {
    const senhaHash = await bcrypt.hash('senha123', 10);

    // 1. Criar Empresa
    const empresa = await prisma.empresa.create({
      data: {
        nome_fantasia: 'Empresa Manutenção Teste',
        cnpj: `00.000.000/${Math.floor(1000 + Math.random() * 9000)}-00`,
      }
    });
    empresaId = empresa.id;

    // 2. Criar Gestor e Usuário
    const gestor = await prisma.usuario.create({
      data: { empresa_id: empresaId, nome: 'Gestor', email: emailGestor, senha_hash: senhaHash, perfil: 'gestor' }
    });
    const usuario = await prisma.usuario.create({
      data: { empresa_id: empresaId, nome: 'Comum', email: emailUsuario, senha_hash: senhaHash, perfil: 'usuario' }
    });
    usuarioId = usuario.id;

    // 3. Criar Categoria e Local para o Recurso
    const categoria = await prisma.categoriaRecurso.create({ data: { empresa_id: empresaId, nome: 'Salas' } });
    const local = await prisma.local.create({ data: { empresa_id: empresaId, nome: 'Bloco A' } });

    // 4. Criar Recurso
    const recurso = await prisma.recurso.create({
      data: {
        empresa_id: empresaId,
        categoria_id: categoria.id,
        local_id: local.id,
        codigo_patrimonio: `SALA-${Date.now()}`,
        nome: 'Sala de Reuniões Principal',
        requer_aprovacao: false
      }
    });
    recursoId = recurso.id;

    // 5. Login do Gestor
    const resGestor = await request(app).post('/api/auth/login').send({ email: emailGestor, senha: 'senha123' });
    tokenGestor = resGestor.body.token;

    // 6. Login do Usuário
    const resUsuario = await request(app).post('/api/auth/login').send({ email: emailUsuario, senha: 'senha123' });
    tokenUsuario = resUsuario.body.token;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('1. O usuário comum deve conseguir criar uma reserva normal', async () => {
    // Reserva amanhã das 10h às 12h
    const amanha = new Date();
    amanha.setDate(amanha.getDate() + 1);
    
    const inicio = new Date(amanha.setHours(10, 0, 0, 0));
    const fim = new Date(amanha.setHours(12, 0, 0, 0));

    const res = await request(app)
      .post('/api/reservas')
      .set('Authorization', `Bearer ${tokenUsuario}`)
      .send({
        recurso_id: recursoId.toString(),
        titulo: 'Reunião de Vendas',
        data_inicio: inicio.toISOString(),
        data_fim: fim.toISOString()
      });

    expect(res.status).toBe(201);
    reservaId = BigInt(res.body.id);
  });

  it('2. O Gestor bloqueia a sala para manutenção no mesmo horário', async () => {
    // Bloqueio amanhã das 09h às 13h (cobre o horário da reserva)
    const amanha = new Date();
    amanha.setDate(amanha.getDate() + 1);
    
    const inicioBloqueio = new Date(amanha.setHours(9, 0, 0, 0));
    const fimBloqueio = new Date(amanha.setHours(13, 0, 0, 0));

    const res = await request(app)
      .post('/api/recursos/bloquear')
      .set('Authorization', `Bearer ${tokenGestor}`)
      .send({
        recurso_id: recursoId.toString(),
        data_inicio: inicioBloqueio.toISOString(),
        data_fim: fimBloqueio.toISOString(),
        motivo: 'Ar condicionado vazando água'
      });

    expect(res.status).toBe(201);
    expect(res.body.mensagem).toMatch(/canceladas/);
    expect(res.body.dados.total_reservas_canceladas).toBe(1); // Tem que ter afetado a nossa reserva do teste 1
  });

  it('3. O sistema deve ter cancelado a reserva automaticamente', async () => {
    const reserva = await prisma.reserva.findUnique({ where: { id: reservaId } });
    expect(reserva?.status).toBe('cancelada');
  });

  it('4. O sistema deve ter gerado uma notificação para o usuário afetado', async () => {
    const notificacoes = await prisma.notificacao.findMany({
      where: { usuario_id: usuarioId, reserva_id: reservaId }
    });

    expect(notificacoes.length).toBe(1);
    expect(notificacoes[0].tipo).toBe('cancelamento');
    expect(notificacoes[0].mensagem).toMatch(/Ar condicionado vazando água/);
  });

  it('5. O sistema deve bloquear NOVAS tentativas de reserva neste horário (Escudo)', async () => {
    const amanha = new Date();
    amanha.setDate(amanha.getDate() + 1);
    
    // Tenta reservar das 11h às 11:30 (dentro do bloqueio)
    const inicio = new Date(amanha.setHours(11, 0, 0, 0));
    const fim = new Date(amanha.setHours(11, 30, 0, 0));

    const res = await request(app)
      .post('/api/reservas')
      .set('Authorization', `Bearer ${tokenUsuario}`)
      .send({
        recurso_id: recursoId.toString(),
        titulo: 'Tentativa Invasora',
        data_inicio: inicio.toISOString(),
        data_fim: fim.toISOString()
      });

    expect(res.status).toBe(400); // Bad Request (Barrado)
    expect(res.body.erro).toMatch(/indisponível neste horário devido a um bloqueio/);
  });
});