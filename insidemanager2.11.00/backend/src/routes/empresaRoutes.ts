import { Router } from 'express';
import * as empresaController from '../controllers/empresaController';
import { autenticarToken } from '../middlewares/authMiddleware';
import { autorizarPerfis } from '../middlewares/roleMiddleware';

const router = Router();

// Proteção global da rota
router.use(autenticarToken);
router.use(autorizarPerfis(['admin'])); // <-- MÁXIMA SEGURANÇA! Só o dono do SaaS entra.

router.get('/', empresaController.listar);
router.post('/', empresaController.criar);
router.patch('/:id/status', empresaController.mudarStatus);

export default router;