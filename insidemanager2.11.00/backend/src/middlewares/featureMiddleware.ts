import { Response, NextFunction } from 'express';
import { AuthRequest } from './authMiddleware'; 
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Middleware para verificar se o plano da empresa contratada 
 * permite o acesso a funcionalidades específicas (Feature Flags).
 */
export const verificarPermissaoPlano = (feature: 'permite_recorrencia' | 'permite_dashboard') => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (req.usuario?.perfil === 'admin') {
        return next();
      }

      const empresaId = req.usuario?.empresa_id;

      if (!empresaId) {
        return res.status(403).json({ erro: 'Usuário não vinculado a uma empresa para verificar permissões de plano.' });
      }

      const empresa = await prisma.empresa.findUnique({
        where: { id: BigInt(empresaId) },
        include: { 
          plano: true 
        }
      });

      if (!empresa || !empresa.plano) {
        return res.status(403).json({ 
          erro: 'Sua empresa não possui um plano de assinatura ativo para acessar esta funcionalidade.' 
        });
      }

      if (!empresa.plano[feature]) {
        const funcionalidadeNome = feature === 'permite_recorrencia' ? 'Agendamentos Recorrentes' : 'Dashboard de Métricas';
        
        return res.status(403).json({ 
          erro: `O seu plano atual (${empresa.plano.nome}) não inclui acesso à funcionalidade: ${funcionalidadeNome}.`,
          sugestao: 'Fale com o administrador do sistema para realizar um upgrade de plano.'
        });
      }

      next();
    } catch (error) {
      console.error('Erro no FeatureMiddleware:', error);
      res.status(500).json({ erro: 'Erro interno ao validar permissões do seu plano de assinatura.' });
    }
  };
};