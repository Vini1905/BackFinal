import { Request, Response } from 'express';
import * as authService from '../services/authService';

export const registrarEmpresa = async (req: Request, res: Response) => {
  try {
    const resultado = await authService.registrarEmpresa(req.body);
    
    // Converte os BigInts para string para não dar erro no JSON
    const dadosTratados = JSON.parse(JSON.stringify(resultado, (_, v) => typeof v === 'bigint' ? v.toString() : v));
    delete dadosTratados.gestor.senha_hash; // Remove a hash da senha por segurança

    res.status(201).json({ mensagem: 'Empresa registrada com sucesso!', dados: dadosTratados });
  } catch (error: any) {
    res.status(400).json({ erro: error.message });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, senha } = req.body;
    
    if (!email || !senha) return res.status(400).json({ erro: 'E-mail e senha são obrigatórios.' });

    const resultado = await authService.login(email, senha);
    res.status(200).json(resultado);
  } catch (error: any) {
    res.status(401).json({ erro: error.message });
  }
};

export const esqueciSenha = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    
    if (!email) return res.status(400).json({ erro: 'O e-mail é obrigatório.' });

    const resultado = await authService.solicitarRecuperacaoSenha(email);
    res.status(200).json(resultado);
  } catch (error: any) {
    res.status(400).json({ erro: error.message });
  }
};

export const redefinirSenha = async (req: Request, res: Response) => {
  try {
    const { id, token, nova_senha } = req.body;

    if (!id || !token || !nova_senha) {
      return res.status(400).json({ erro: 'ID, token e a nova senha são obrigatórios.' });
    }

    if (nova_senha.length < 6) {
      return res.status(400).json({ erro: 'A nova senha deve ter pelo menos 6 caracteres.' });
    }

    const resultado = await authService.redefinirSenha(id, token, nova_senha);
    res.status(200).json(resultado);
  } catch (error: any) {
    res.status(400).json({ erro: error.message });
  }
};