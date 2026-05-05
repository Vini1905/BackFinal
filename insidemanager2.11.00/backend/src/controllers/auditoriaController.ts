import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import * as auditoriaService from '../services/auditoriaService';

export const listar = async (req: AuthRequest, res: Response) => {
  try {
    const empresaId = req.usuario!.empresa_id;

    if (!empresaId) return res.status(403).json({ erro: 'Empresa não identificada.' });

    // Captura os parâmetros de paginação da URL (ex: ?page=2&limit=50)
    const { page, limit } = req.query;
    
    // Converte para números, ou assume página 1 e limite 20 como padrão
    const paginaNum = page ? Number(page) : 1;
    const limiteNum = limit ? Number(limit) : 20;

    const resultadoLogs = await auditoriaService.listarLogsDaEmpresa(empresaId, paginaNum, limiteNum);
    
    // Converte os BigInts do banco para string para o JSON não quebrar
    const resultado = JSON.parse(JSON.stringify(resultadoLogs, (_, v) => typeof v === 'bigint' ? v.toString() : v));
    
    res.status(200).json(resultado);
  } catch (error: any) {
    res.status(500).json({ erro: error.message });
  }
};