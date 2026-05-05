import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import * as notificacaoService from '../services/notificacaoService';

export const listar = async (req: AuthRequest, res: Response) => {
  try {
    const usuarioId = req.usuario!.id;
    const empresaId = req.usuario!.empresa_id;

    if (!empresaId) return res.status(403).json({ erro: 'Empresa não identificada.' });

    const notificacoes = await notificacaoService.listarMinhasNotificacoes(usuarioId, empresaId);
    
    const formatadas = notificacoes.map(n => {
      let uiType = 'info';
      let title = 'Notificação';
      if (n.tipo === 'confirmacao' || n.tipo === 'aprovacao') {
        uiType = 'success';
        title = n.tipo === 'aprovacao' ? 'Reserva Aprovada' : 'Reserva Confirmada';
      } else if (n.tipo === 'cancelamento') {
        uiType = 'error';
        title = 'Reserva Cancelada';
      } else if (n.tipo === 'lembrete') {
        uiType = 'warning';
        title = 'Lembrete de Reunião';
      }

      return {
        id: Number(n.id),
        user_id: Number(n.usuario_id),
        title,
        message: n.mensagem,
        type: uiType,
        created_at: n.criado_em.toISOString(),
        is_read: n.lida ? 1 : 0
      };
    });
    
    res.status(200).json(formatadas);
  } catch (error: any) {
    res.status(500).json({ erro: error.message });
  }
};

export const marcarLida = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const usuarioId = req.usuario!.id;
    const empresaId = req.usuario!.empresa_id;

    if (!empresaId) return res.status(403).json({ erro: 'Empresa não identificada.' });

    const notificacao = await notificacaoService.marcarComoLida(id, usuarioId, empresaId);
    
    const resultado = JSON.parse(JSON.stringify(notificacao, (_, v) => typeof v === 'bigint' ? v.toString() : v));
    res.status(200).json({ mensagem: 'Notificação marcada como lida.', notificacao: resultado });
  } catch (error: any) {
    res.status(400).json({ erro: error.message });
  }
};

export const marcarTodasComoLidas = async (req: AuthRequest, res: Response) => {
  try {
    const usuarioId = req.usuario!.id;
    const empresaId = req.usuario!.empresa_id;

    if (!empresaId) return res.status(403).json({ erro: 'Empresa não identificada.' });

    await notificacaoService.marcarTodasComoLidas(usuarioId, empresaId);
    res.status(200).json({ mensagem: 'Todas as notificações foram marcadas como lidas.' });
  } catch (error: any) {
    res.status(500).json({ erro: error.message });
  }
};

export const excluir = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const usuarioId = req.usuario!.id;
    const empresaId = req.usuario!.empresa_id;

    if (!empresaId) return res.status(403).json({ erro: 'Empresa não identificada.' });

    await notificacaoService.excluirNotificacao(id, usuarioId, empresaId);
    res.status(200).json({ mensagem: 'Notificação excluída com sucesso.' });
  } catch (error: any) {
    res.status(400).json({ erro: error.message });
  }
};