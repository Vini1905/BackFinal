import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import * as empresaService from '../services/empresaService';

export const listar = async (req: AuthRequest, res: Response) => {
  try {
    const empresas = await empresaService.listarTodasEmpresas();
    const resultado = JSON.parse(JSON.stringify(empresas, (_, v) => typeof v === 'bigint' ? v.toString() : v));
    res.status(200).json(resultado);
  } catch (error: any) {
    res.status(500).json({ erro: error.message });
  }
};

export const criar = async (req: AuthRequest, res: Response) => {
  try {
    const superAdminId = req.usuario!.id;
    const resultado = await empresaService.criarEmpresaPeloSuperAdmin(req.body, superAdminId);
    
    const dadosTratados = JSON.parse(JSON.stringify(resultado, (_, v) => typeof v === 'bigint' ? v.toString() : v));
    delete dadosTratados.admin_criado.senha_hash;

    res.status(201).json({ mensagem: 'Empresa cadastrada com sucesso!', dados: dadosTratados });
  } catch (error: any) {
    res.status(400).json({ erro: error.message });
  }
};

export const mudarStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { ativo } = req.body;
    
    if (typeof ativo !== 'boolean') return res.status(400).json({ erro: 'O campo "ativo" deve ser true ou false.' });

    await empresaService.alterarStatusEmpresa(id, ativo);
    res.status(200).json({ mensagem: `Status da empresa alterado para ${ativo ? 'Ativo' : 'Bloqueado'}.` });
  } catch (error: any) {
    res.status(400).json({ erro: error.message });
  }
};