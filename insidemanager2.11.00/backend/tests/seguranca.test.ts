import request from 'supertest';
import app from '../src/app';

describe('Módulo de Segurança - Rate Limit (Anti-Spam e Brute Force)', () => {
  // Guardamos o ambiente original para não estragar os outros testes
  const envOriginal = process.env.NODE_ENV;

  beforeAll(() => {
    // Enganamos o limitador fazendo-o achar que estamos em ambiente de produção
    process.env.NODE_ENV = 'production';
  });

  afterAll(() => {
    // Restauramos a variável para os próximos testes passarem livres pelo bloqueio
    process.env.NODE_ENV = envOriginal;
  });

  it('1. Deve bloquear tentativas excessivas de Login (Proteção Brute Force)', async () => {
    // O nosso limite é 5. Vamos disparar 5 tentativas erradas propositadamente.
    for (let i = 0; i < 5; i++) {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'hacker_bruteforce@teste.com', senha: 'senha_aleatoria' });
      
      // Esperamos 401 (Não autorizado), o importante é provar que a requisição passou do limitador
      expect(res.status).toBe(401); 
    }

    // 🔥 A 6ª REQUISIÇÃO TEM QUE EXPLODIR NA BARREIRA! 🔥
    const resBloqueada = await request(app)
      .post('/api/auth/login')
      .send({ email: 'hacker_bruteforce@teste.com', senha: 'senha_aleatoria' });

    // 429 = Too Many Requests (Limite Excedido)
    expect(resBloqueada.status).toBe(429);
    expect(resBloqueada.body.erro).toMatch(/Muitas tentativas/i);
  });

  it('2. Deve bloquear criação excessiva de contas (Proteção Anti-Spam)', async () => {
    const timestamp = Date.now(); // Usamos o tempo atual para garantir dados únicos

    // O limite de criação de contas é 3 por hora.
    for (let i = 0; i < 3; i++) {
      const res = await request(app)
        .post('/api/auth/registrar-empresa')
        .send({
          nome_fantasia: `Empresa Spam ${i}`,
          email: `spam_${timestamp}_${i}@teste.com`, // Email nunca vai se repetir no banco!
          nome_gestor: 'Robô Spammer',
          senha: 'senhaSegura123',
          cnpj: `${Math.floor(10 + Math.random() * 89)}.${Math.floor(100 + Math.random() * 899)}.000/000${i}-00` // CNPJ único
        });
      
      // Aqui a requisição passa normalmente e cria a empresa (201)
      expect(res.status).toBe(201);
    }

    // 🔥 A 4ª TENTATIVA DE CRIAR EMPRESA TEM QUE SER BARRADA 🔥
    const resBloqueada = await request(app)
      .post('/api/auth/registrar-empresa')
      .send({
        nome_fantasia: 'Empresa Spam 4',
        email: `spam_${timestamp}_4@teste.com`,
        nome_gestor: 'Robô Spammer',
        senha: 'senhaSegura123',
        cnpj: `99.999.000/0004-00`
      });

    expect(resBloqueada.status).toBe(429);
    expect(resBloqueada.body.erro).toMatch(/Limite de cadastros/i);
  });
});