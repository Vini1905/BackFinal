import { Router } from 'express';
import authRoutes from './authRoutes';
import recursoRoutes from './recursoRoutes';
import configRoutes from './configRoutes';
import reservaRoutes from './reservaRoutes';
import userRoutes from './userRoutes';
import empresaRoutes from './empresaRoutes';
import notificacaoRoutes from './notificacaoRoutes';
import disponibilidadeRoutes from './disponibilidadeRoutes';
import dashboardRoutes from './dashboardRoutes';
import auditoriaRoutes from './auditoriaRoutes';
import anuncioRoutes from './anuncioRoutes';
import legacyRoutes from './legacyRoutes'; // <--- ADAPTER MÁGICA

const router = Router();

// Rota de Health Check
router.get('/health', (req, res) => {
  res.json({ status: 'ok', mensagem: 'API de Agendamentos operante!' });
});

// 🔥 Ativar Camada de Compatibilidade (Endpoints Antigos do Vue)
router.use('/', legacyRoutes);

// Registrando todos os módulos da aplicação
router.use('/auth', authRoutes);
router.use('/recursos', recursoRoutes);
router.use('/config', configRoutes);
router.use('/reservas', reservaRoutes);
router.use('/usuarios', userRoutes);
router.use('/empresas', empresaRoutes);
router.use('/notificacoes', notificacaoRoutes);
router.use('/disponibilidade', disponibilidadeRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/auditoria', auditoriaRoutes);
router.use('/anuncios', anuncioRoutes);

export default router;