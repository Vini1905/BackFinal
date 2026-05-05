import { PrismaClient } from '@prisma/client';
import { broadcastToUser } from './websocketService';

const prisma = new PrismaClient();

// Helpers para mapear tipo do banco para o UI Type
const mapTypeToUi = (tipo: string) => {
  if (tipo === 'confirmacao' || tipo === 'aprovacao') return 'success';
  if (tipo === 'cancelamento') return 'error';
  if (tipo === 'lembrete') return 'warning';
  return 'info';
};

const mapTypeToTitle = (tipo: string) => {
  if (tipo === 'aprovacao') return 'Reserva Aprovada';
  if (tipo === 'confirmacao') return 'Reserva Confirmada';
  if (tipo === 'cancelamento') return 'Reserva Cancelada';
  if (tipo === 'lembrete') return 'Lembrete de Reunião';
  return 'Notificação';
};

export const listarMinhasNotificacoes = async (usuarioId: string, empresaId: string) => {
  return await prisma.notificacao.findMany({
    where: {
      usuario_id: BigInt(usuarioId),
      empresa_id: BigInt(empresaId)
    },
    orderBy: { criado_em: 'desc' },
    include: { reserva: true }
  });
};

export const marcarComoLida = async (id: string, usuarioId: string, empresaId: string) => {
  return await prisma.notificacao.update({
    where: {
      id: BigInt(id),
      usuario_id: BigInt(usuarioId),
      empresa_id: BigInt(empresaId)
    },
    data: { lida: true }
  });
};

export const marcarTodasComoLidas = async (usuarioId: string, empresaId: string) => {
  return await prisma.notificacao.updateMany({
    where: {
      usuario_id: BigInt(usuarioId),
      empresa_id: BigInt(empresaId),
      lida: false
    },
    data: { lida: true }
  });
};

export const excluirNotificacao = async (id: string, usuarioId: string, empresaId: string) => {
  return await prisma.notificacao.delete({
    where: {
      id: BigInt(id),
      usuario_id: BigInt(usuarioId),
      empresa_id: BigInt(empresaId)
    }
  });
};

export const criarNotificacaoInterna = async (dados: any) => {
  const { usuario_id, usuarioId, empresa_id, empresaId, reserva_id, reservaId, tipo, canal, mensagem } = dados;
  const targetUserId = Number(usuario_id || usuarioId);
  const internalTipo = tipo || 'confirmacao';

  const notificacao = await prisma.notificacao.create({
    data: {
      usuario_id: BigInt(targetUserId),
      empresa_id: BigInt(empresa_id || empresaId),
      reserva_id: (reserva_id || reservaId) ? BigInt(reserva_id || reservaId) : null,
      tipo: internalTipo,
      canal: canal || 'push',
      mensagem
    }
  });

  // Envia via WebSocket em tempo real para o usuário alvo
  broadcastToUser(
    targetUserId,
    mapTypeToTitle(internalTipo),
    mensagem,
    mapTypeToUi(internalTipo)
  );

  return notificacao;
};

// ==========================================
// 🚧 NOTIFICAÇÃO DE MANUTENÇÃO (Portado da V2)
// ==========================================
export const notificarCancelamentoPorManutencao = async (dados: any) => {
  const { usuario_id, empresa_id, email, recursoNome, motivo, dataInicio } = dados;
  
  const mensagem = `Sinto muito! Sua reserva do recurso "${recursoNome}" em ${new Date(dataInicio).toLocaleString()} foi cancelada porque o recurso entrará em manutenção: ${motivo}`;

  // 1. Grava no banco de dados
  const notificacao = await prisma.notificacao.create({
    data: {
      usuario_id: BigInt(usuario_id),
      empresa_id: BigInt(empresa_id),
      reserva_id: dados.reserva_id ? BigInt(dados.reserva_id) : null,
      tipo: 'cancelamento',
      canal: 'email',
      mensagem
    }
  });

  // Envia WebSocket
  broadcastToUser(
    Number(usuario_id),
    'Reserva Cancelada',
    mensagem,
    'error'
  );

  // 2. Aqui dispararia o e-mail real (Ex: SendGrid/Mailtrap)
  console.log(`[E-mail enviado para ${email}]: ${mensagem}`);
};