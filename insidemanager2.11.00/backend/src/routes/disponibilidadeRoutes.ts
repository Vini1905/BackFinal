import { Router } from 'express';
import * as disponibilidadeController from '../controllers/disponibilidadeController';
import { autenticarToken } from '../middlewares/authMiddleware';

const router = Router();

// Todas exigem login
router.use(autenticarToken);

// Ex: GET /api/disponibilidade/recurso/5?data=2026-03-25
router.get('/recurso/:id', disponibilidadeController.recursoLivres);

// Ex: GET /api/disponibilidade/usuario/12?data=2026-03-25
router.get('/usuario/:id', disponibilidadeController.usuarioLivres);

// Ex: POST /api/disponibilidade/comum
// Body: { "recurso_id": "5", "usuarios_ids": ["12", "15"], "data": "2026-03-25" }
router.post('/comum', disponibilidadeController.horarioComum);

export default router;