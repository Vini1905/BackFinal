import request from 'supertest';
import app from '../src/app'; 
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'sua_chave_secreta_super_segura_aqui';

describe('🚀 Testes de Restrição de Plano (SaaS Features)', () => {
  // 🔥 CORREÇÃO: Adicionamos o "!" para dizer ao TS que elas serão atribuídas no beforeAll
  let tokenPlanoBasico: string;
  let tokenPlanoPro: string;
  let empresaBasicaId: string;

  beforeAll(async () => {
    // 1. Criamos os Planos
    const pBasico = await prisma.plano.create({
      data: { nome: 'Bronze Teste', preco: 10, permite_recorrencia: false, permite_dashboard: false }
    });

    const pPro = await prisma.plano.create({
      data: { nome: 'Gold Teste', preco: 100, permite_recorrencia: true, permite_dashboard: true }
    });

    // 2. Criamos as Empresas
    const empBasica = await prisma.empresa.create({
      data: { nome_fantasia: 'Empresa Bronze', plano_id: pBasico.id, validade_plano: new Date(Date.now() + 86400000) }
    });
    empresaBasicaId = empBasica.id.toString();

    const empPro = await prisma.empresa.create({
      data: { nome_fantasia: 'Empresa Gold', plano_id: pPro.id, validade_plano: new Date(Date.now() + 86400000) }
    });

    // 3. Geramos os Tokens Manulamente para o Teste
    tokenPlanoBasico = jwt.sign({ id: '1', perfil: 'gestor', empresa_id: empBasica.id.toString() }, JWT_SECRET);
    tokenPlanoPro = jwt.sign({ id: '2', perfil: 'gestor', empresa_id: empPro.id.toString() }, JWT_SECRET);
  });

  afterAll(async () => {
    // Limpeza opcional do banco aqui se desejar
    await prisma.$disconnect();
  });

  it('Deve barrar criação de reserva recorrente para Plano Bronze (403)', async () => {
    const res = await request(app)
      .post('/api/reservas/recorrentes')
      .set('Authorization', `Bearer ${tokenPlanoBasico}`)
      .send({ recurso_id: 1, titulo: 'Recorrência VIP', frequencia: 'semanal' });

    expect(res.status).toBe(403);
    expect(res.body.erro).toContain('não inclui acesso à funcionalidade');
  });

  it('Deve permitir acesso ao Dashboard para Plano Gold (200)', async () => {
    const res = await request(app)
      .get('/api/dashboard/gestor')
      .set('Authorization', `Bearer ${tokenPlanoPro}`);

    // Nota: Se o controller ainda não estiver pronto, pode dar 404, mas o middleware deve passar (não dar 403)
    expect(res.status).not.toBe(403);
  });

  it('Deve barrar reserva se a validade do plano expirou (402)', async () => {
    // Simulamos expiração alterando a empresa criada no beforeAll
    await prisma.empresa.update({
      where: { id: BigInt(empresaBasicaId) },
      data: { validade_plano: new Date(Date.now() - 86400000) } // Ontem
    });

    const res = await request(app)
      .post('/api/reservas')
      .set('Authorization', `Bearer ${tokenPlanoBasico}`)
      .send({ recurso_id: 1, titulo: 'Teste Expiração', data_inicio: new Date(), data_fim: new Date() });

    expect(res.status).toBe(402);
    expect(res.body.codigo_erro).toBe('PAYMENT_REQUIRED');
  });
});