import request from 'supertest';
import app from '../src/app';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

describe('Módulo de Reservas - Regras de Negócio', () => {
  let token: string;
  let recursoId: string;
  let empresaId: string;

  // Prepara o ambiente: Empresa, Gestor, Login e um Recurso (Sala)
  beforeAll(async () => {
    const timestamp = Date.now();
    const email = `test_reserva_${timestamp}@teste.com`;
    const cnpj = `99.999.999/${Math.floor(1000 + Math.random() * 9000)}-99`;

    // 1. Criar empresa/gestor
    await request(app).post('/api/auth/registrar-empresa').send({
      nome_fantasia: 'Lab de Testes',
      email: email,
      nome_gestor: 'Tester',
      senha: 'senha123',
      cnpj: cnpj
    });

    // 2. Fazer login
    const loginRes = await request(app).post('/api/auth/login').send({
      email: email,
      senha: 'senha123'
    });
    
    token = loginRes.body.token;
    empresaId = loginRes.body.usuario.empresa_id;

    // 3. Criar Categoria e Local via Prisma (para garantir que existem)
    const cat = await prisma.categoriaRecurso.create({
      data: { nome: 'Salas', empresa_id: BigInt(empresaId) }
    });
    const loc = await prisma.local.create({
      data: { nome: 'Sede Central', empresa_id: BigInt(empresaId) }
    });

    // 4. Criar o Recurso (A Sala)
    const rec = await request(app)
      .post('/api/recursos')
      .set('Authorization', `Bearer ${token}`)
      .send({
        categoria_id: Number(cat.id),
        local_id: Number(loc.id),
        codigo_patrimonio: `SAL-${timestamp}`,
        nome: 'Sala de Guerra'
      });
    
    recursoId = rec.body.id;
  });

  afterAll(async () => {
    // Limpa a conexão com o banco para o Jest encerrar graciosamente
    await prisma.$disconnect();
  });

  it('1. Deve criar a primeira reserva com sucesso', async () => {
    const res = await request(app)
      .post('/api/reservas')
      .set('Authorization', `Bearer ${token}`)
      .send({
        recurso_id: recursoId,
        titulo: 'Reunião de Alinhamento',
        data_inicio: '2026-05-20T10:00:00Z',
        data_fim: '2026-05-20T11:00:00Z'
      });

    expect(res.status).toBe(201);
  });

  it('2. Deve BLOQUEAR a segunda reserva no mesmo horário (Conflito)', async () => {
    const res = await request(app)
      .post('/api/reservas')
      .set('Authorization', `Bearer ${token}`)
      .send({
        recurso_id: recursoId,
        titulo: 'Tentativa de Invasão',
        data_inicio: '2026-05-20T10:30:00Z', // Conflito proposital
        data_fim: '2026-05-20T11:30:00Z'
      });

    expect(res.status).toBe(400);
    
    // ✅ CORREÇÃO DO ERRO: 
    // Usamos uma Expressão Regular para verificar se o erro contém uma das palavras esperadas.
    // Isso evita o erro de "expressão nula" do TypeScript.
    expect(res.body.erro).toMatch(/ocupado|possui uma reserva/);
  });

  it('3. Deve listar as reservas do usuário com paginação', async () => {
    const res = await request(app)
      .get('/api/reservas/minhas?page=1&limit=10')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('meta');
    expect(res.body.dados).toBeInstanceOf(Array);
  });
});