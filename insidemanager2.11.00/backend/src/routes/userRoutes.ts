import { Router } from 'express';
import * as userController from '../controllers/userController';
import { autenticarToken } from '../middlewares/authMiddleware';
import { autorizarPerfis } from '../middlewares/roleMiddleware';

const router = Router();

// Todas as rotas deste arquivo exigem que o usuário esteja logado
router.use(autenticarToken);

// ==========================================
// ROTAS DE GESTÃO (Apenas Admin e Gestor)
// ==========================================
router.post('/convidar', autorizarPerfis(['admin', 'gestor']), userController.convidarColaborador);
router.get('/equipe', autorizarPerfis(['admin', 'gestor']), userController.listarMeusColaboradores);
router.patch('/:id/status', autorizarPerfis(['admin', 'gestor']), userController.alterarStatus);

// ==========================================
// ROTAS DO USUÁRIO COMUM (Qualquer logado)
// ==========================================
// Aqui NÃO usamos o autorizarPerfis, pois todo mundo tem direito de ver/editar o próprio perfil
router.get('/meu-perfil', userController.meuPerfil);
router.put('/meu-perfil', userController.atualizarPerfil);

export default router;