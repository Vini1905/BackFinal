import { PrismaClient } from '@prisma/client';
import * as notificacaoService from './notificacaoService';

const prisma = new PrismaClient();

export const criarRecurso = async (dados: any, empresaId: string) => {
  const { categoria_id, local_id, codigo_patrimonio, nome, descricao, requer_aprovacao, imagem_url, google_meet_url } = dados;

  return await prisma.recurso.create({
    data: {
      empresa_id: BigInt(empresaId), // <-- A MÁGICA DO SAAS AQUI
      categoria_id: Number(categoria_id),
      local_id: Number(local_id),
      codigo_patrimonio,
      nome,
      descricao,
      requer_aprovacao,
      imagem_url,
      google_meet_url
    }
  });
};

export const listarRecursosDaEmpresa = async (empresaId: string) => {
  return await prisma.recurso.findMany({
    where: { empresa_id: BigInt(empresaId) }, // Filtra apenas os recursos desta empresa!
    include: {
      categoria: true,
      local: true
    }
  });
};

// ==========================================
// 🚧 LÓGICA DE BLOQUEIO / MANUTENÇÃO (Portado da V2)
// ==========================================
export const criarBloqueioManutencao = async (dados: any, empresaId: string) => {
  const { recurso_id, data_inicio, data_fim, motivo } = dados;
  const rid = BigInt(recurso_id);
  const eid = BigInt(empresaId);
  const inicio = new Date(data_inicio);
  const fim = new Date(data_fim);

  // 1. Registra o bloqueio na tabela nova (BloqueioRecurso)
  const bloqueio = await prisma.bloqueioRecurso.create({
    data: {
      recurso_id: rid,
      empresa_id: eid,
      data_inicio: inicio,
      data_fim: fim,
      motivo
    }
  });

  // 2. Busca todas as reservas que esbarram nesse período de bloqueio
  const reservasAfetadas = await prisma.reserva.findMany({
    where: {
      recurso_id: rid,
      status: { in: ['aprovada', 'pendente'] },
      OR: [
        { data_inicio: { lt: fim }, data_fim: { gt: inicio } } 
      ]
    },
    include: { usuario: true, recurso: true }
  });

  // 3. Cancela as reservas e dispara as notificações
  const promises = reservasAfetadas.map(reserva => {
    
    notificacaoService.notificarCancelamentoPorManutencao({
      usuario_id: reserva.usuario_id,
      empresa_id: reserva.empresa_id,
      reserva_id: reserva.id,
      email: reserva.usuario.email,
      recursoNome: reserva.recurso.nome,
      motivo: motivo,
      dataInicio: reserva.data_inicio
    });

    return prisma.reserva.update({
      where: { id: reserva.id },
      data: { status: 'cancelada' }
    });
  });

  await Promise.all(promises);

  return {
    bloqueio,
    total_reservas_canceladas: reservasAfetadas.length
  };
};