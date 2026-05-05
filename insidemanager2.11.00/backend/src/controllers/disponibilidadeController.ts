import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import * as disponibilidadeService from '../services/disponibilidadeService';

export const recursoLivres = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { data } = req.query; // Pega a data da URL: ?data=2026-03-25
    const empresaId = req.usuario!.empresa_id;

    if (!data || typeof data !== 'string') return res.status(400).json({ erro: 'O parâmetro "data" (YYYY-MM-DD) é obrigatório.' });
    if (!empresaId) return res.status(403).json({ erro: 'Empresa não identificada.' });

    const slotsLivres = await disponibilidadeService.disponibilidadeRecurso(id, empresaId, data);
    res.status(200).json({ data, recurso_id: id, horarios_livres: slotsLivres });
  } catch (error: any) {
    res.status(500).json({ erro: error.message });
  }
};

export const usuarioLivres = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { data } = req.query;
    const empresaId = req.usuario!.empresa_id;

    if (!data || typeof data !== 'string') return res.status(400).json({ erro: 'O parâmetro "data" (YYYY-MM-DD) é obrigatório.' });
    if (!empresaId) return res.status(403).json({ erro: 'Empresa não identificada.' });

    const slotsLivres = await disponibilidadeService.disponibilidadeUsuario(id, empresaId, data);
    res.status(200).json({ data, usuario_id: id, horarios_livres: slotsLivres });
  } catch (error: any) {
    res.status(500).json({ erro: error.message });
  }
};

export const horarioComum = async (req: AuthRequest, res: Response) => {
  try {
    const { recurso_id, usuarios_ids, data } = req.body;
    const empresaId = req.usuario!.empresa_id;

    if (!data) return res.status(400).json({ erro: 'A "data" é obrigatória.' });
    if (!recurso_id || !Array.isArray(usuarios_ids)) return res.status(400).json({ erro: 'recurso_id e um array de usuarios_ids são obrigatórios.' });
    if (!empresaId) return res.status(403).json({ erro: 'Empresa não identificada.' });

    const slotsLivres = await disponibilidadeService.encontrarHorarioComum(recurso_id, usuarios_ids, empresaId, data);
    res.status(200).json({ data, horarios_comuns_livres: slotsLivres });
  } catch (error: any) {
    res.status(500).json({ erro: error.message });
  }
}; 