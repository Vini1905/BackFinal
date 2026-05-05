import { Router } from 'express';
import * as recursoController from '../controllers/recursoController';
import { autenticarToken } from '../middlewares/authMiddleware';
import { autorizarPerfis } from '../middlewares/roleMiddleware';

const router = Router();

// Rota pública para qualquer usuário logado
router.get('/', autenticarToken, recursoController.listarRecursos);

// Rota privada: Apenas ADMIN ou GESTOR podem criar novos recursos ou bloquear
router.post('/', autenticarToken, autorizarPerfis(['admin', 'gestor']), recursoController.criarRecurso);
router.post('/bloquear', autenticarToken, autorizarPerfis(['admin', 'gestor']), recursoController.bloquearParaManutencao);

export default router;