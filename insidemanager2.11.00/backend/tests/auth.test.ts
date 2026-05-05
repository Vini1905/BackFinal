import request from 'supertest';
import app from '../src/app'; // <-- APONTANDO PARA O SEU APP.TS
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Geramos dados aleatórios para não dar erro de "Email ou CNPJ já existe" ao rodar o teste várias vezes seguidas
const timestamp = Date.now();
const testEmail = `gestor_${timestamp}@teste.com`;
const testCnpj = `00.000.000/${Math.floor(1000 + Math.random() * 9000)}-00`;

describe('Fluxo de Autenticação e Onboarding', () => {
  
  // No final de todos os testes, desligamos o banco para o Jest conseguir fechar a "janela"
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('1. Deve registrar uma nova Empresa e um Gestor com sucesso', async () => {
    const res = await request(app)
      .post('/api/auth/registrar-empresa')
      .send({
        nome_fantasia: 'Empresa Teste Automático',
        email: testEmail,
        nome_gestor: 'Robô do Jest',
        senha: 'senhaSegura123',
        cnpj: testCnpj
      });
    
    expect(res.status).toBe(201);
    expect(res.body.mensagem).toBe('Empresa registrada com sucesso!');
    expect(res.body.dados).toHaveProperty('empresa');
    expect(res.body.dados).toHaveProperty('gestor');
  });

  it('2. Deve fazer login com sucesso e retornar o Token JWT', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: testEmail,
        senha: 'senhaSegura123'
      });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.usuario.email).toBe(testEmail);
    expect(res.body.usuario.perfil).toBe('gestor');
  });

  it('3. Deve rejeitar login com senha incorreta', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: testEmail,
        senha: 'senha_errada'
      });

    expect(res.status).toBe(401);
    expect(res.body.erro).toBe('Credenciais inválidas.'); // Ajuste a mensagem se no seu service estiver diferente
  });
});