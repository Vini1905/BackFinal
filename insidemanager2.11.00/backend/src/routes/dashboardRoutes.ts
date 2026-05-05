import { Router } from 'express';
import * as dashboardController from '../controllers/dashboardController';
import { autenticarToken, verificarAssinatura } from '../middlewares/authMiddleware';
import { verificarPermissaoPlano } from '../middlewares/featureMiddleware';

const router = Router();

// Dashboard Geral (Precisa ter assinatura ativa)
router.get('/metricas', 
  autenticarToken, 
  verificarAssinatura, 
  dashboardController.obterMetricas
);

// Dashboard Detalhado (Feature Flag controlada pelo plano)
router.get('/detalhado', 
  autenticarToken, 
  verificarAssinatura, 
  verificarPermissaoPlano('permite_dashboard'),
  dashboardController.obterMetricas
);

export default router;