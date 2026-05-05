import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface AuthRequest extends Request {
  usuario?: { 
    id: string; 
    perfil: string; 
    empresa_id: string | null;
  };
}

// ==========================================
// 1. VERIFICAÇÃO DO TOKEN DE LOGIN
// ==========================================
export const autenticarToken = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'] || req.headers['Authorization']; // Case insensivity
  const token = Array.isArray(authHeader) ? authHeader[0].split(' ')[1] : authHeader?.split(' ')[1];

  if (!token) return res.status(401).json({ erro: 'Token não fornecido.' });

  try {
    const JWT_SECRET = process.env.JWT_SECRET || 'sua_chave_secreta_super_segura_aqui';
    const decodificado = jwt.verify(token, JWT_SECRET) as { id: string, perfil: string };
    
    // 🔥 BUSCA DINÂMICA DA ORGANIZAÇÃO ATIVA 🔥
    const usuarioNoBanco = await prisma.usuario.findUnique({
      where: { id: BigInt(decodificado.id) },
      select: { organizacao_ativa_id: true, perfil: true }
    });

    if (!usuarioNoBanco) {
      return res.status(404).json({ erro: 'Usuário não encontrado.' });
    }

    req.usuario = {
      id: decodificado.id,
      perfil: usuarioNoBanco.perfil,
      empresa_id: usuarioNoBanco.organizacao_ativa_id ? usuarioNoBanco.organizacao_ativa_id.toString() : null
    };

    next();
  } catch (error) {
    console.error('[AuthMiddleware] Erro:', error);
    return res.status(403).json({ erro: 'Token inválido ou expirado.' });
  }
};

// ==========================================
// 2. VERIFICAÇÃO DE ASSINATURA / PLANO (SaaS - Portado da V2)
// ==========================================
export const verificarAssinatura = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (req.usuario?.perfil === 'admin') return next();

    const empresaId = req.usuario?.empresa_id;
    
    if (!empresaId) {
      return res.status(403).json({ erro: 'Usuário sem empresa vinculada.' });
    }

    const empresa = await prisma.empresa.findUnique({
      where: { id: BigInt(empresaId) },
      select: { validade_plano: true, ativo: true }
    });

    if (!empresa || !empresa.ativo) {
      return res.status(403).json({ erro: 'Empresa desativada ou não encontrada.' });
    }

    if (empresa.validade_plano === null) {
      return next();
    }

    const hoje = new Date();
    if (hoje > empresa.validade_plano) {
      return res.status(402).json({ 
        erro: 'Plano Expirado. O gestor da empresa precisa renovar a assinatura para continuar utilizando o sistema.',
        codigo_erro: 'PAYMENT_REQUIRED'
      });
    }

    next();
  } catch (error) {
    res.status(500).json({ erro: 'Erro interno ao verificar a assinatura da empresa.' });
  }
};