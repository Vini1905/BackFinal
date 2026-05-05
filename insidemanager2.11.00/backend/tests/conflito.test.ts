import request from 'supertest';
import app from '../src/app';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

describe('Módulo de Reservas - Testes de Stress de Conflito', () => {
  let token: string;
  let recursoId: string;
  let empresaId: string;

  beforeAll(async () => {
    const timestamp = Date.now();
    const email = `admin_conflito_${timestamp}@teste.com`;

    // 1. Setup de Empresa/Login
    await request(app).post('/api/auth/registrar-empresa').send({
      nome_fantasia: 'Lab Anti-Conflito',
      email: email,
      nome_gestor: 'Security Bot',
      senha: 'senha123',
      cnpj: `77.777.777/${Math.floor(1000 + Math.random() * 9000)}-77`
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: email,
      senha: 'senha123'
    });
    
    token = loginRes.body.token;
    empresaId = loginRes.body.usuario.empresa_id;

    // 2. Criar infraestrutura mínima (Categoria, Local e Recurso)
    const cat = await prisma.categoriaRecurso.create({ data: { nome: 'Salas VIP', empresa_id: BigInt(empresaId) } });
    const loc = await prisma.local.create({ data: { nome: 'Andar 10', empresa_id: BigInt(empresaId) } });
    const rec = await prisma.recurso.create({
      data: {
        empresa_id: BigInt(empresaId),
        categoria_id: cat.id,
        local_id: loc.id,
        nome: 'Sala de Vidro',
        codigo_patrimonio: `VID-${timestamp}`
      }
    });
    recursoId = rec.id.toString();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('1. Deve criar a reserva "Mestra" (Das 14h às 15h)', async () => {
    const res = await request(app)
      .post('/api/reservas')
      .set('Authorization', `Bearer ${token}`)
      .send({
        recurso_id: recursoId,
        titulo: 'Reserva Mestra',
        data_inicio: '2026-07-10T14:00:00Z',
        data_fim: '2026-07-10T15:00:00Z'
      });

    expect(res.status).toBe(201);
  });

  it('2. ERRO: Início igual (Tentar reservar 14h às 14h30)', async () => {
    const res = await request(app)
      .post('/api/reservas')
      .set('Authorization', `Bearer ${token}`)
      .send({
        recurso_id: recursoId,
        titulo: 'Conflito Início Igual',
        data_inicio: '2026-07-10T14:00:00Z',
        data_fim: '2026-07-10T14:30:00Z'
      });

    expect(res.status).toBe(400);
    expect(res.body.erro).toMatch(/ocupado|possui uma reserva/);
  });

  it('3. ERRO: Sobreposição no meio (Tentar reservar 14h45 às 15h30)', async () => {
    const res = await request(app)
      .post('/api/reservas')
      .set('Authorization', `Bearer ${token}`)
      .send({
        recurso_id: recursoId,
        titulo: 'Conflito Sobreposição Meio',
        data_inicio: '2026-07-10T14:45:00Z',
        data_fim: '2026-07-10T15:30:00Z'
      });

    expect(res.status).toBe(400);
  });

  it('4. ERRO: Envelope (Tentar reservar 13h30 às 15h30 - Englobando a mestra)', async () => {
    const res = await request(app)
      .post('/api/reservas')
      .set('Authorization', `Bearer ${token}`)
      .send({
        recurso_id: recursoId,
        titulo: 'Conflito Envelope',
        data_inicio: '2026-07-10T13:30:00Z',
        data_fim: '2026-07-10T15:30:00Z'
      });

    expect(res.status).toBe(400);
  });

  it('5. SUCESSO: Reserva adjacente (Começar exatamente quando a outra termina: 15h às 16h)', async () => {
    const res = await request(app)
      .post('/api/reservas')
      .set('Authorization', `Bearer ${token}`)
      .send({
        recurso_id: recursoId,
        titulo: 'Reserva Adjacente Livre',
        data_inicio: '2026-07-10T15:00:00Z',
        data_fim: '2026-07-10T16:00:00Z'
      });

    expect(res.status).toBe(201); // Deve permitir, pois a anterior acabou às 15h
  });
});