import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import * as userService from '../services/userService';

// ==========================================
// CONTROLADORES DE GESTÃO (Admin / Gestor)
// ==========================================

export const convidarColaborador = async (req: AuthRequest, res: Response) => {
  try {
    const autorId = req.usuario!.id;
    const autorPerfil = req.usuario!.perfil;
    const autorEmpresaId = req.usuario!.empresa_id;

    if (!autorEmpresaId) return res.status(403).json({ erro: 'Usuário sem empresa vinculada.' });

    const usuario = await userService.convidarColaborador(req.body, autorId, autorPerfil, autorEmpresaId);
    
    const resultado = JSON.parse(JSON.stringify(usuario, (_, v) => typeof v === 'bigint' ? v.toString() : v));
    delete resultado.senha_hash;

    res.status(201).json({ mensagem: 'Colaborador adicionado com sucesso!', usuario: resultado });
  } catch (error: any) {
    res.status(400).json({ erro: error.message });
  }
};

export const listarMeusColaboradores = async (req: AuthRequest, res: Response) => {
  try {
    const empresaId = req.usuario!.empresa_id;
    if (!empresaId) return res.status(403).json({ erro: 'Empresa não identificada.' });

    const usuarios = await userService.listarColaboradoresDaEmpresa(empresaId);
    const resultado = JSON.parse(JSON.stringify(usuarios, (_, v) => typeof v === 'bigint' ? v.toString() : v));

    res.status(200).json(resultado);
  } catch (error: any) {
    res.status(500).json({ erro: error.message });
  }
};

export const alterarStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { ativo } = req.body;
    
    const autorId = req.usuario!.id;
    const autorPerfil = req.usuario!.perfil;
    const autorEmpresaId = req.usuario!.empresa_id;

    if (!autorEmpresaId) return res.status(403).json({ erro: 'Empresa não identificada.' });
    if (typeof ativo !== 'boolean') return res.status(400).json({ erro: 'O campo "ativo" deve ser true ou false.' });

    await userService.alterarStatusColaborador(id, autorId, autorEmpresaId, autorPerfil, ativo);
    
    const statusMsg = ativo ? 'ativado' : 'desativado';
    res.status(200).json({ mensagem: `O usuário foi ${statusMsg} com sucesso!` });
  } catch (error: any) {
    res.status(403).json({ erro: error.message });
  }
};

// ==========================================
// CONTROLADORES DO USUÁRIO COMUM (Minha Conta)
// ==========================================

export const meuPerfil = async (req: AuthRequest, res: Response) => {
  try {
    const usuarioId = req.usuario!.id;
    const usuario = await userService.buscarMeuPerfil(usuarioId);
    const resultado = JSON.parse(JSON.stringify(usuario, (_, v) => typeof v === 'bigint' ? v.toString() : v));
    
    res.status(200).json(resultado);
  } catch (error: any) {
    res.status(404).json({ erro: error.message });
  }
};

export const atualizarPerfil = async (req: AuthRequest, res: Response) => {
  try {
    const usuarioId = req.usuario!.id;
    const usuarioAtualizado = await userService.atualizarMeuPerfil(usuarioId, req.body);
    const resultado = JSON.parse(JSON.stringify(usuarioAtualizado, (_, v) => typeof v === 'bigint' ? v.toString() : v));
    
    res.status(200).json({ mensagem: 'Perfil atualizado com sucesso!', usuario: resultado });
  } catch (error: any) {
    res.status(400).json({ erro: error.message });
  }
};