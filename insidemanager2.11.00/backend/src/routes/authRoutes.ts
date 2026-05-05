import { Router } from 'express';
import * as authController from '../controllers/authController';
import { loginLimiter, registroLimiter, recuperacaoLimiter } from '../middlewares/rateLimitMiddleware';

const router = Router();

// ==========================================
// ROTAS PÚBLICAS (Protegidas por Rate Limit)
// ==========================================
router.post('/registrar-empresa', registroLimiter, authController.registrarEmpresa);
router.post('/login', loginLimiter, authController.login);
router.post('/esqueci-senha', recuperacaoLimiter, authController.esqueciSenha);
router.post('/redefinir-senha', authController.redefinirSenha);

export default router;