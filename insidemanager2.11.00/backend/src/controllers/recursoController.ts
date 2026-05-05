import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import * as recursoService from '../services/recursoService';

export const criarRecurso = async (req: AuthRequest, res: Response) => {
  try {
    const { empresa_id } = req.usuario!;
    const recurso = await recursoService.criarRecurso(req.body, empresa_id!);
    res.status(201).json(recurso);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao criar recurso' });
  }
};

export const listarRecursos = async (req: AuthRequest, res: Response) => {
  try {
    const { empresa_id } = req.usuario!;
    const recursos = await recursoService.listarRecursosDaEmpresa(empresa_id!);
    res.json(recursos);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao listar recursos' });
  }
};

// ==========================================
// 🚧 BLOQUEIO POR MANUTENÇÃO (Portado da V2)
// ==========================================
export const bloquearParaManutencao = async (req: AuthRequest, res: Response) => {
  try {
    const { empresa_id } = req.usuario!;
    const resultado = await recursoService.criarBloqueioManutencao(req.body, empresa_id!);
    
    res.status(201).json({
      mensagem: 'Recurso bloqueado para manutenção com sucesso.',
      detalhes: resultado
    });
  } catch (error: any) {
    console.error('[RecursoController] Erro no bloqueio:', error);
    res.status(500).json({ erro: error.message || 'Erro ao realizar bloqueio de manutenção.' });
  }
};