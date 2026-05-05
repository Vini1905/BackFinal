import { Router } from 'express';
import * as auditoriaController from '../controllers/auditoriaController';
import { autenticarToken } from '../middlewares/authMiddleware';
import { autorizarPerfis } from '../middlewares/roleMiddleware';

const router = Router();

// Exige login
router.use(autenticarToken);

// Exige cargo de chefia
router.use(autorizarPerfis(['admin', 'gestor']));

// GET /api/auditoria
router.get('/', auditoriaController.listar);

export default router;