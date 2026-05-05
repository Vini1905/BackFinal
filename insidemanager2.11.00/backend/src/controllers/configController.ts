import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import * as configService from '../services/configService';

// ==========================================
// CATEGORIAS
// ==========================================

export const criarCategoria = async (req: AuthRequest, res: Response) => {
  try {
    const empresaId = req.usuario!.empresa_id;
    if (!empresaId) return res.status(403).json({ erro: 'Empresa não identificada.' });

    const categoria = await configService.criarCategoria(req.body, empresaId);
    
    const resultado = JSON.parse(JSON.stringify(categoria, (_, v) => typeof v === 'bigint' ? v.toString() : v));
    res.status(201).json(resultado);
  } catch (error: any) {
    res.status(400).json({ erro: error.message });
  }
};

export const listarCategorias = async (req: AuthRequest, res: Response) => {
  try {
    const empresaId = req.usuario!.empresa_id;
    if (!empresaId) return res.status(403).json({ erro: 'Empresa não identificada.' });

    const categorias = await configService.listarCategorias(empresaId);
    
    const resultado = JSON.parse(JSON.stringify(categorias, (_, v) => typeof v === 'bigint' ? v.toString() : v));
    res.status(200).json(resultado);
  } catch (error: any) {
    res.status(500).json({ erro: error.message });
  }
};

// ==========================================
// LOCAIS
// ==========================================

export const criarLocal = async (req: AuthRequest, res: Response) => {
  try {
    const empresaId = req.usuario!.empresa_id;
    if (!empresaId) return res.status(403).json({ erro: 'Empresa não identificada.' });

    const local = await configService.criarLocal(req.body, empresaId);
    
    const resultado = JSON.parse(JSON.stringify(local, (_, v) => typeof v === 'bigint' ? v.toString() : v));
    res.status(201).json(resultado);
  } catch (error: any) {
    res.status(400).json({ erro: error.message });
  }
};

export const listarLocais = async (req: AuthRequest, res: Response) => {
  try {
    const empresaId = req.usuario!.empresa_id;
    if (!empresaId) return res.status(403).json({ erro: 'Empresa não identificada.' });

    const locais = await configService.listarLocais(empresaId);
    
    const resultado = JSON.parse(JSON.stringify(locais, (_, v) => typeof v === 'bigint' ? v.toString() : v));
    res.status(200).json(resultado);
  } catch (error: any) {
    res.status(500).json({ erro: error.message });
  }
};