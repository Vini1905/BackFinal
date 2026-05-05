import { Router } from 'express';
import * as notificacaoController from '../controllers/notificacaoController';
import { autenticarToken } from '../middlewares/authMiddleware';

const router = Router();

// Todas as rotas de notificação exigem que o utilizador esteja logado
router.use(autenticarToken);

// O utilizador pede para ver as suas notificações
router.get('/', notificacaoController.listar);

// Marcar todas como lidas
router.post('/read-all', notificacaoController.marcarTodasComoLidas);

// Marcar uma como lida (Frontend espera POST /:id/read)
router.post('/:id/read', notificacaoController.marcarLida);

// Excluir uma notificação
router.delete('/:id', notificacaoController.excluir);

export default router;