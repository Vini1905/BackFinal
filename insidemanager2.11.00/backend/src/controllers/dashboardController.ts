import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import * as dashboardService from '../services/dashboardService';

export const obterMetricas = async (req: AuthRequest, res: Response) => {
  try {
    const { perfil, empresa_id } = req.usuario!;

    // 1. Caso o usuário seja o ADMIN do SaaS (Dono da Plataforma)
    if (perfil === 'admin') {
      const metricasAdmin = await dashboardService.obterMetricasAdminSaaS();
      return res.json(metricasAdmin);
    }

    // 2. Caso o usuário seja o GESTOR de uma Empresa Cliente
    if (empresa_id) {
      const metricasGestor = await dashboardService.obterMetricasGestor(empresa_id);
      return res.json(metricasGestor);
    }

    res.status(403).json({ erro: 'Você não possui permissão para ver estas métricas.' });
  } catch (error: any) {
    console.error('[DashboardController] Erro:', error);
    res.status(500).json({ erro: error.message || 'Erro ao obter métricas.' });
  }
};