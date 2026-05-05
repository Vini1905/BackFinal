import { Response, NextFunction } from 'express';
import { AuthRequest } from './authMiddleware';

export const autorizarPerfis = (perfisPermitidos: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const usuario = req.usuario;

    if (!usuario || !perfisPermitidos.includes(usuario.perfil)) {
      return res.status(403).json({ 
        erro: `Acesso negado. Seu perfil (${usuario?.perfil || 'Nulo'}) não tem permissão.` 
      });
    }

    next();
  };
};