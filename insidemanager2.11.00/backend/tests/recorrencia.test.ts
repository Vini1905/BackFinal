import request from 'supertest';
import app from '../src/app';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

describe('Módulo de Recorrência - Criação em Lote', () => {
  let token: string;
  let recursoId: string;
  let empresaId: string;

  beforeAll(async () => {
    const timestamp = Date.now();
    const email = `recorrente_${timestamp}@teste.com`;

    // 1. Setup rápido de Empresa/Login
    await request(app).post('/api/auth/registrar-empresa').send({
      nome_fantasia: 'Lab Recorrência',
      email: email,
      nome_gestor: 'Admin Recorrente',
      senha: 'senha123',
      cnpj: `88.888.888/${Math.floor(1000 + Math.random() * 9000)}-88`
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: email,
      senha: 'senha123'
    });
    
    token = loginRes.body.token;
    empresaId = loginRes.body.usuario.empresa_id;

    // 2. Criar Categoria/Local/Recurso para o teste
    const cat = await prisma.categoriaRecurso.create({ data: { nome: 'Auditórios', empresa_id: BigInt(empresaId) } });
    const loc = await prisma.local.create({ data: { nome: 'Bloco B', empresa_id: BigInt(empresaId) } });
    const rec = await prisma.recurso.create({
      data: {
        empresa_id: BigInt(empresaId),
        categoria_id: cat.id,
        local_id: loc.id,
        nome: 'Auditório Principal',
        codigo_patrimonio: `AUD-${timestamp}`
      }
    });
    recursoId = rec.id.toString();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('1. Deve criar uma série de reservas semanais (Ex: Segundas e Quartas)', async () => {
    const res = await request(app)
      .post('/api/reservas/recorrentes')
      .set('Authorization', `Bearer ${token}`)
      .send({
        recurso_id: recursoId,
        titulo: 'Aula de Programação',
        frequencia: 'semanal',
        dias_semana: [1, 3], // Segunda (1) e Quarta (3)
        hora_inicio: '19:00',
        hora_fim: '21:00',
        data_inicio_vigencia: '2026-06-01', // Uma segunda-feira
        data_fim_vigencia: '2026-06-15'     // 2 semanas = 4 reservas
      });

    expect(res.status).toBe(201);
    expect(res.body.mensagem).toMatch(/Sucesso/);
    // Validamos se o total_reservas retornado é o esperado (4 dias encontrados no período)
    expect(res.body.dados.total_reservas).toBeGreaterThanOrEqual(4);
  });

  it('2. Deve BLOQUEAR se houver conflito em QUALQUER um dos dias da série', async () => {
    // Tentamos criar a mesma série. O primeiro dia já deve dar conflito.
    const res = await request(app)
      .post('/api/reservas/recorrentes')
      .set('Authorization', `Bearer ${token}`)
      .send({
        recurso_id: recursoId,
        titulo: 'Aula Invasora',
        frequencia: 'semanal',
        dias_semana: [1],
        hora_inicio: '19:30',
        hora_fim: '20:30',
        data_inicio_vigencia: '2026-06-01',
        data_fim_vigencia: '2026-06-15'
      });

    expect(res.status).toBe(400);
    expect(res.body.erro).toMatch(/Conflito/);
  });
});