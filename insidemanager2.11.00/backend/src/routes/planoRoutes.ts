import { Router, Response, NextFunction } from 'express';
import * as planoController from '../controllers/planoController';

// 🔥 CORREÇÃO 1: Importando o nome exato que está no seu arquivo
import { autenticarToken, AuthRequest } from '../middlewares/authMiddleware';

const router = Router();

// Middleware rápido para garantir que quem está a criar o plano é o DONO do SaaS
const isAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (req.usuario?.perfil !== 'admin') {
    return res.status(403).json({ erro: 'Acesso negado. Apenas o administrador do SaaS pode realizar esta ação.' });
  }
  next();
};

// Exige que o usuário esteja logado para acessar qualquer rota abaixo
// 🔥 CORREÇÃO 2: Usando a função correta para blindar as rotas
router.use(autenticarToken);

// 👑 ROTAS DO ADMIN (Você)
router.post('/', isAdmin, planoController.criar);
router.put('/:id', isAdmin, planoController.atualizar);
router.post('/atribuir-manual', isAdmin, planoController.atribuirAdmin);

// 👤 ROTAS DO CLIENTE (Gestor da Empresa)
router.get('/disponiveis', planoController.listarDisponiveis);
router.post('/escolher', planoController.escolher);

export default router;