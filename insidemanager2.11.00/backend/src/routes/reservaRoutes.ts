import { Router } from 'express';
import * as reservaController from '../controllers/reservaController';
import { autenticarToken } from '../middlewares/authMiddleware';
import { autorizarPerfis } from '../middlewares/roleMiddleware';

const router = Router();

router.use(autenticarToken);

// ==========================================
// ROTAS GERAIS (Qualquer utilizador da empresa)
// ==========================================
router.post('/', reservaController.criar);

// 🔥 ROTA NOVA DE RECORRÊNCIA 🔥
router.post('/recorrentes', reservaController.criarRecorrente);

router.get('/minhas', reservaController.listarMinhas);
router.patch('/:id/cancelar', reservaController.cancelar); 
router.get('/recurso/:recursoId/agenda', reservaController.agendaDoRecurso);

// ==========================================
// ROTAS DE GESTÃO (Apenas Admin/Gestor da Empresa)
// ==========================================
router.get('/pendentes', autorizarPerfis(['admin', 'gestor']), reservaController.listarPendentes);
router.patch('/:id/decidir', autorizarPerfis(['admin', 'gestor']), reservaController.aprovarOuRejeitar);

export default router;