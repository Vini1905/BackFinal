import rateLimit from 'express-rate-limit';

// 1. Limitador de Login (Proteção contra Brute-Force)
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5, // Limita a 5 tentativas erradas/certas por IP
  message: { erro: 'Muitas tentativas de login realizadas. Por favor, tente novamente em 15 minutos.' },
  standardHeaders: true, 
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test' 
});

// 2. Limitador de Cadastro (Proteção contra Bots/Spam)
export const registroLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 3, // Permite apenas 3 criações de empresa por IP a cada hora
  message: { erro: 'Limite de cadastros excedido para este IP. Tente novamente mais tarde.' },
  skip: () => process.env.NODE_ENV === 'test'
});

// 3. Limitador para Recuperação de Senha
export const recuperacaoLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 3, 
  message: { erro: 'Muitos pedidos de recuperação. Tente novamente em 1 hora.' },
  skip: () => process.env.NODE_ENV === 'test'
});