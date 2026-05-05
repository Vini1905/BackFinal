import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import * as planoService from '../services/planoService';

// --- ADMIN ---
export const criar = async (req: AuthRequest, res: Response) => {
  try {
    const plano = await planoService.criarPlano(req.body);
    res.status(201).json(JSON.parse(JSON.stringify(plano, (_, v) => typeof v === 'bigint' ? v.toString() : v)));
  } catch (error: any) { 
    res.status(400).json({ erro: error.message }); 
  }
};

export const atualizar = async (req: AuthRequest, res: Response) => {
  try {
    const plano = await planoService.atualizarPlano(req.params.id, req.body);
    res.status(200).json(JSON.parse(JSON.stringify(plano, (_, v) => typeof v === 'bigint' ? v.toString() : v)));
  } catch (error: any) { 
    res.status(400).json({ erro: error.message }); 
  }
};

export const atribuirAdmin = async (req: AuthRequest, res: Response) => {
  try {
    const { empresa_id, plano_id } = req.body;
    await planoService.atribuirPlanoAdmin(empresa_id, plano_id);
    res.status(200).json({ mensagem: 'Plano atribuído com sucesso pelo Admin!' });
  } catch (error: any) { 
    res.status(400).json({ erro: error.message }); 
  }
};

// --- CLIENTE ---
export const listarDisponiveis = async (req: AuthRequest, res: Response) => {
  try {
    const planos = await planoService.listarPlanosVisiveis();
    res.status(200).json(JSON.parse(JSON.stringify(planos, (_, v) => typeof v === 'bigint' ? v.toString() : v)));
  } catch (error: any) { 
    res.status(500).json({ erro: error.message }); 
  }
};

export const escolher = async (req: AuthRequest, res: Response) => {
  try {
    const empresaId = req.usuario?.empresa_id;
    
    // 🔥 CORREÇÃO: Bloqueia a execução se a empresa for nula, resolvendo o erro do TypeScript
    if (!empresaId) {
      return res.status(403).json({ erro: 'Apenas usuários vinculados a uma empresa podem escolher planos.' });
    }

    const { plano_id } = req.body;
    await planoService.escolherPlanoCliente(empresaId.toString(), plano_id);
    res.status(200).json({ mensagem: 'Plano selecionado com sucesso! Aproveite.' });
  } catch (error: any) { 
    res.status(400).json({ erro: error.message }); 
  }
};