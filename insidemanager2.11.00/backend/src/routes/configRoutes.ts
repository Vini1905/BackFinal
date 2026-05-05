import { Router } from 'express';
import * as configController from '../controllers/configController';
import { autenticarToken } from '../middlewares/authMiddleware';
import { autorizarPerfis } from '../middlewares/roleMiddleware';

const router = Router();

// Todas as rotas de config exigem login
router.use(autenticarToken);

// ==========================================
// CATEGORIAS
// ==========================================
// Qualquer usuário logado pode listar (para ver no app)
router.get('/categorias', configController.listarCategorias);

// Apenas Admin e Gestor podem criar
router.post('/categorias', autorizarPerfis(['admin', 'gestor']), configController.criarCategoria);


// ==========================================
// LOCAIS
// ==========================================
// Qualquer usuário logado pode listar
router.get('/locais', configController.listarLocais);

// Apenas Admin e Gestor podem criar
router.post('/locais', autorizarPerfis(['admin', 'gestor']), configController.criarLocal);

export default router;