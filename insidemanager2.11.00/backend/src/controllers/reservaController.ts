import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import * as reservaService from '../services/reservaService';

export const criar = async (req: AuthRequest, res: Response) => {
  try {
    const usuarioId = req.usuario!.id;
    const empresaId = req.usuario!.empresa_id;

    if (!empresaId) return res.status(403).json({ erro: 'Empresa não identificada.' });

    const reserva = await reservaService.criarReserva(req.body, usuarioId, empresaId);
    
    const resultado = JSON.parse(JSON.stringify(reserva, (_, v) => typeof v === 'bigint' ? v.toString() : v));
    res.status(201).json(resultado);
  } catch (error: any) {
    res.status(400).json({ erro: error.message });
  }
};

// 🔥 Controlador para Agendamentos Recorrentes 🔥
export const criarRecorrente = async (req: AuthRequest, res: Response) => {
  try {
    const usuarioId = req.usuario!.id;
    const empresaId = req.usuario!.empresa_id;

    if (!empresaId) return res.status(403).json({ erro: 'Empresa não identificada.' });

    const resultado = await reservaService.criarReservaRecorrente(req.body, usuarioId, empresaId);
    
    const respostaTratada = JSON.parse(JSON.stringify(resultado, (_, v) => typeof v === 'bigint' ? v.toString() : v));
    res.status(201).json({ 
      mensagem: `Sucesso! Foram criadas ${resultado.total_reservas} reservas recorrentes.`, 
      dados: respostaTratada 
    });
  } catch (error: any) {
    res.status(400).json({ erro: error.message });
  }
};

// 🔥 ATUALIZADO: Agora recebe os filtros e a página da URL 🔥
export const listarMinhas = async (req: AuthRequest, res: Response) => {
  try {
    const usuarioId = req.usuario!.id;
    
    // Captura os query params (ex: ?page=1&limit=10&status=aprovada)
    const { status, data_inicio, data_fim, page, limit } = req.query;

    const filtros = {
      status: status as string,
      data_inicio: data_inicio as string,
      data_fim: data_fim as string,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 10
    };

    const reservas = await reservaService.listarMinhasReservas(usuarioId, filtros);
    
    const resultado = JSON.parse(JSON.stringify(reservas, (_, v) => typeof v === 'bigint' ? v.toString() : v));
    res.json(resultado);
  } catch (error: any) {
    res.status(500).json({ erro: error.message });
  }
};

// 🔥 ATUALIZADO: Agora recebe os filtros de página da URL 🔥
export const listarPendentes = async (req: AuthRequest, res: Response) => {
  try {
    const empresaId = req.usuario!.empresa_id;
    if (!empresaId) return res.status(403).json({ erro: 'Empresa não identificada.' });

    const { page, limit } = req.query;

    const filtros = {
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 10
    };

    const reservas = await reservaService.listarPendentes(empresaId, filtros);
    
    const resultado = JSON.parse(JSON.stringify(reservas, (_, v) => typeof v === 'bigint' ? v.toString() : v));
    res.json(resultado);
  } catch (error: any) {
    res.status(500).json({ erro: error.message });
  }
};

export const aprovarOuRejeitar = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { status, motivo } = req.body;
    
    const aprovadorId = req.usuario!.id;
    const empresaId = req.usuario!.empresa_id;

    if (!empresaId) return res.status(403).json({ erro: 'Empresa não identificada.' });

    const reserva = await reservaService.decidirReserva(id, aprovadorId, empresaId, status as 'aprovada' | 'rejeitada', motivo);
    
    const resultado = JSON.parse(JSON.stringify(reserva, (_, v) => typeof v === 'bigint' ? v.toString() : v));
    res.json({ mensagem: `Reserva ${status} com sucesso!`, reserva: resultado });
  } catch (error: any) {
    res.status(400).json({ erro: error.message });
  }
};

export const cancelar = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const usuarioId = req.usuario!.id;
    const empresaId = req.usuario!.empresa_id;

    if (!empresaId) return res.status(403).json({ erro: 'Empresa não identificada.' });

    const reserva = await reservaService.cancelarReserva(id, usuarioId, empresaId);
    
    const resultado = JSON.parse(JSON.stringify(reserva, (_, v) => typeof v === 'bigint' ? v.toString() : v));
    res.json({ mensagem: 'Reserva cancelada com sucesso.', reserva: resultado });
  } catch (error: any) {
    res.status(400).json({ erro: error.message });
  }
};

export const agendaDoRecurso = async (req: AuthRequest, res: Response) => {
  try {
    const { recursoId } = req.params;
    const empresaId = req.usuario!.empresa_id;

    if (!empresaId) return res.status(403).json({ erro: 'Empresa não identificada.' });

    const agenda = await reservaService.listarAgendaDoRecurso(recursoId, empresaId);
    
    const resultado = JSON.parse(JSON.stringify(agenda, (_, v) => typeof v === 'bigint' ? v.toString() : v));
    res.json(resultado);
  } catch (error: any) {
    res.status(500).json({ erro: error.message });
  }
};