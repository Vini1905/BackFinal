import { PrismaClient } from '@prisma/client';
// 🔥 IMPORTAÇÃO DO SERVIÇO DE NOTIFICAÇÕES 🔥
import * as notificacaoService from './notificacaoService';

const prisma = new PrismaClient();

// ==========================================
// INTERFACE DE FILTROS E PAGINAÇÃO
// ==========================================
interface FiltrosReserva {
  status?: string;
  data_inicio?: string;
  data_fim?: string;
  page?: number;
  limit?: number;
}

// ==========================================
// FUNÇÕES AUXILIARES (DATAS E TEMPO)
// ==========================================

const gerarDatasRecorrentes = (dataInicio: Date, dataFim: Date, frequencia: string, diasSemana?: number[]) => {
  const datas: Date[] = [];
  let atual = new Date(dataInicio);
  atual.setHours(0, 0, 0, 0);

  const fim = new Date(dataFim);
  fim.setHours(23, 59, 59, 999);

  while (atual <= fim) {
    if (frequencia === 'diario') {
      datas.push(new Date(atual));
    } else if (frequencia === 'semanal' && diasSemana && diasSemana.includes(atual.getDay())) {
      datas.push(new Date(atual));
    } else if (frequencia === 'mensal' && atual.getDate() === dataInicio.getDate()) {
      datas.push(new Date(atual));
    }
    atual.setDate(atual.getDate() + 1);
  }
  return datas;
};

// ==========================================
// RESERVAS NORMAIS E RECORRENTES
// ==========================================

export const criarReserva = async (dados: any, usuarioId: string, empresaId: string) => {
  const { recurso_id, titulo, descricao, data_inicio, data_fim, resource_ids } = dados;

  const inicio = new Date(data_inicio);
  const fim = new Date(data_fim);

  if (inicio >= fim) throw new Error('A data de início deve ser anterior à data de fim.');

  const todosRecursos = [BigInt(recurso_id), ...(resource_ids || []).map((id: any) => BigInt(id))];

  const conflito = await prisma.reserva.findFirst({
    where: {
      OR: [
        { recurso_id: { in: todosRecursos } },
        { recursos_adicionais: { some: { recurso_id: { in: todosRecursos } } } }
      ],
      status: { in: ['pendente', 'aprovada'] },
      AND: [
        { data_inicio: { lt: fim } },
        { data_fim: { gt: inicio } }
      ]
    },
    include: { recurso: true }
  });

  if (conflito) {
    const nomeRecurso = conflito.recurso_id === BigInt(recurso_id) ? conflito.recurso.nome : "Um dos recursos adicionais";
    throw new Error(`O recurso "${nomeRecurso}" já possui uma reserva para o horário selecionado.`);
  }

  const recurso = await prisma.recurso.findUnique({ where: { id: BigInt(recurso_id) } });
  if (!recurso) throw new Error('Recurso não encontrado.');
  if (recurso.empresa_id !== BigInt(empresaId)) throw new Error('Recurso não pertence à sua empresa.');

  const statusInicial = recurso.requer_aprovacao ? 'pendente' : 'aprovada';

  const novaReserva = await prisma.reserva.create({
    data: {
      empresa_id: BigInt(empresaId),
      usuario_id: BigInt(usuarioId),
      recurso_id: BigInt(recurso_id),
      titulo,
      descricao,
      data_inicio: inicio,
      data_fim: fim,
      status: statusInicial as any,
      recursos_adicionais: resource_ids && resource_ids.length > 0 ? {
        create: resource_ids.map((id: number | string) => ({
          recurso_id: BigInt(id)
        }))
      } : undefined
    },
    include: {
      recursos_adicionais: { include: { recurso: true } }
    }
  });

  await prisma.historicoReserva.create({
    data: {
      empresa_id: BigInt(empresaId),
      reserva_id: novaReserva.id,
      usuario_id: BigInt(usuarioId),
      acao: 'criou',
      status_novo: statusInicial
    }
  });

  // Notificação para o usuário
  await notificacaoService.criarNotificacaoInterna({
    empresa_id: BigInt(empresaId),
    usuario_id: BigInt(usuarioId),
    reserva_id: novaReserva.id,
    tipo: 'confirmacao',
    mensagem: `Sua reserva "${titulo}" foi criada com sucesso${recurso.requer_aprovacao ? ' e aguarda aprovação' : ''}.`
  });

  return novaReserva;
};

export const criarReservaRecorrente = async (dados: any, usuarioId: string, empresaId: string) => {
  const { 
    recurso_id, titulo, descricao, frequencia, dias_semana, 
    hora_inicio, hora_fim, data_inicio_vigencia, data_fim_vigencia 
  } = dados;

  const recurso = await prisma.recurso.findUnique({ where: { id: BigInt(recurso_id) } });
  if (!recurso || recurso.empresa_id !== BigInt(empresaId)) throw new Error('Recurso não encontrado na sua empresa.');

  const dtInicioVigencia = new Date(data_inicio_vigencia);
  const dtFimVigencia = new Date(data_fim_vigencia);

  const datasGeradas = gerarDatasRecorrentes(dtInicioVigencia, dtFimVigencia, frequencia, dias_semana);

  if (datasGeradas.length === 0) throw new Error('Nenhuma data válida encontrada para esta regra de recorrência.');
  if (datasGeradas.length > 60) throw new Error('O limite máximo é de 60 reservas recorrentes por agendamento.');

  const reservasParaCriar: any[] = [];
  const statusInicial = recurso.requer_aprovacao ? 'pendente' : 'aprovada';

  for (const dataBase of datasGeradas) {
    const [hInicio, mInicio] = hora_inicio.split(':');
    const [hFim, mFim] = hora_fim.split(':');

    const dtReservaInicio = new Date(dataBase);
    dtReservaInicio.setHours(Number(hInicio), Number(mInicio), 0, 0);

    const dtReservaFim = new Date(dataBase);
    dtReservaFim.setHours(Number(hFim), Number(mFim), 0, 0);

    const todosRecursos = [BigInt(recurso_id), ...(dados.resource_ids || []).map((id: any) => BigInt(id))];

    const conflito = await prisma.reserva.findFirst({
      where: {
        OR: [
          { recurso_id: { in: todosRecursos } },
          { recursos_adicionais: { some: { recurso_id: { in: todosRecursos } } } }
        ],
        status: { in: ['pendente', 'aprovada'] },
        AND: [
          { data_inicio: { lt: dtReservaFim } },
          { data_fim: { gt: dtReservaInicio } }
        ]
      }
    });

    if (conflito) {
      throw new Error(`Conflito detetado no dia ${dtReservaInicio.toLocaleDateString()}. Um dos recursos já está ocupado.`);
    }

    reservasParaCriar.push({
      empresa_id: BigInt(empresaId),
      usuario_id: BigInt(usuarioId),
      recurso_id: BigInt(recurso_id),
      titulo,
      descricao,
      data_inicio: dtReservaInicio,
      data_fim: dtReservaFim,
      status: statusInicial,
      recorrente: true
    });
  }

  return await prisma.$transaction(async (tx) => {
    const agendamento = await tx.agendamentoRecorrente.create({
      data: {
        empresa_id: BigInt(empresaId),
        usuario_id: BigInt(usuarioId),
        recurso_id: BigInt(recurso_id),
        titulo,
        frequencia,
        dias_semana: dias_semana || null,
        hora_inicio: new Date(`1970-01-01T${hora_inicio}:00Z`),
        hora_fim: new Date(`1970-01-01T${hora_fim}:00Z`),
        data_inicio_vigencia: dtInicioVigencia,
        data_fim_vigencia: dtFimVigencia
      }
    });

    const reservasCriadas = [];
    for (const res of reservasParaCriar) {
      const reservaSalva = await tx.reserva.create({
        data: { ...res, agendamento_id: agendamento.id }
      });
      reservasCriadas.push(reservaSalva);

      await tx.historicoReserva.create({
        data: {
          empresa_id: BigInt(empresaId),
          reserva_id: reservaSalva.id,
          usuario_id: BigInt(usuarioId),
          acao: 'criou',
          status_novo: statusInicial
        }
      });
    }

    // Notificação resumo para o usuário
    await tx.notificacao.create({
      data: {
        empresa_id: BigInt(empresaId),
        usuario_id: BigInt(usuarioId),
        tipo: 'confirmacao',
        canal: 'push',
        mensagem: `${reservasCriadas.length} reservas foram agendadas para "${titulo}".`
      }
    });

    return { agendamento, total_reservas: reservasCriadas.length };
  });
};

// ==========================================
// FUNÇÕES DE LISTAGEM COM PAGINAÇÃO
// ==========================================

export const listarMinhasReservas = async (usuarioId: string, filtros: FiltrosReserva) => {
  const { status, data_inicio, data_fim, page = 1, limit = 10 } = filtros;
  const skip = (Number(page) - 1) * Number(limit);

  const where: any = { usuario_id: BigInt(usuarioId) };
  if (status) where.status = status;
  if (data_inicio || data_fim) {
    where.data_inicio = {
      ...(data_inicio && { gte: new Date(data_inicio) }),
      ...(data_fim && { lte: new Date(data_fim) }),
    };
  }

  const [total, reservas] = await prisma.$transaction([
    prisma.reserva.count({ where }),
    prisma.reserva.findMany({
      where,
      include: { 
        recurso: true,
        recursos_adicionais: { include: { recurso: true } }
      },
      orderBy: { data_inicio: 'desc' },
      skip,
      take: Number(limit)
    })
  ]);

  return {
    meta: {
      total_registros: total,
      paginas_totais: Math.ceil(total / Number(limit)),
      pagina_atual: Number(page)
    },
    dados: reservas
  };
};

export const listarPendentes = async (empresaId: string, filtros: FiltrosReserva) => {
  const { page = 1, limit = 10 } = filtros;
  const skip = (Number(page) - 1) * Number(limit);

  const where = { status: 'pendente' as any, empresa_id: BigInt(empresaId) };

  const [total, reservas] = await prisma.$transaction([
    prisma.reserva.count({ where }),
    prisma.reserva.findMany({
      where,
      include: { 
        recurso: true, 
        usuario: { select: { nome: true, email: true } },
        recursos_adicionais: { include: { recurso: true } }
      },
      orderBy: { data_inicio: 'asc' },
      skip,
      take: Number(limit)
    })
  ]);

  return {
    meta: {
      total_registros: total,
      paginas_totais: Math.ceil(total / Number(limit)),
      pagina_atual: Number(page)
    },
    dados: reservas
  };
};

// ==========================================
// FUNÇÕES DE DECISÃO, CANCELAMENTO E AGENDA
// ==========================================

export const decidirReserva = async (reservaId: string, aprovadorId: string, empresaId: string, status: 'aprovada' | 'rejeitada', motivo?: string) => {
  const reserva = await prisma.reserva.findUnique({ where: { id: BigInt(reservaId) } });

  if (!reserva) throw new Error('Reserva não encontrada.');
  if (reserva.empresa_id !== BigInt(empresaId)) throw new Error('Reserva não pertence à sua empresa.');
  if (reserva.status !== 'pendente') throw new Error('Esta reserva já foi processada.');

  const reservaAtualizada = await prisma.reserva.update({
    where: { id: BigInt(reservaId) },
    data: {
      status: status as any,
      aprovador_id: BigInt(aprovadorId),
      motivo_rejeicao: status === 'rejeitada' ? motivo : null
    }
  });

  await prisma.historicoReserva.create({
    data: {
      empresa_id: BigInt(empresaId),
      reserva_id: reservaAtualizada.id,
      usuario_id: BigInt(aprovadorId),
      acao: status === 'aprovada' ? 'aprovou' : 'rejeitou',
      status_anterior: 'pendente',
      status_novo: status,
      detalhes_json: { motivo }
    }
  });

  // 🔥 MAGIA DO PASSO 4: DISPARAR NOTIFICAÇÃO 🔥
  const acaoTexto = status === 'aprovada' ? 'aprovada' : 'rejeitada';
  let mensagemAviso = `A sua reserva "${reserva.titulo}" foi ${acaoTexto}.`;
  
  if (status === 'rejeitada' && motivo) {
    mensagemAviso += ` Motivo: ${motivo}`;
  }

  // Cria a notificação para o dono da reserva saber o que aconteceu
  await notificacaoService.criarNotificacaoInterna({
    empresa_id: BigInt(empresaId),
    usuario_id: reserva.usuario_id, 
    reserva_id: reservaAtualizada.id,
    tipo: status === 'aprovada' ? 'aprovacao' : 'cancelamento', // Mapeando o tipo pro enum
    mensagem: mensagemAviso
  });

  return reservaAtualizada;
};

export const cancelarReserva = async (reservaId: string, usuarioId: string, empresaId: string) => {
  const reserva = await prisma.reserva.findUnique({ where: { id: BigInt(reservaId) } });

  if (!reserva) throw new Error('Reserva não encontrada.');
  if (reserva.empresa_id !== BigInt(empresaId)) throw new Error('Acesso negado.');
  if (reserva.usuario_id !== BigInt(usuarioId)) throw new Error('Apenas o criador pode cancelar esta reserva.');
  if (reserva.status === 'cancelada' || reserva.status === 'concluida') {
    throw new Error('Não é possível cancelar uma reserva que já está ' + reserva.status);
  }

  const reservaCancelada = await prisma.reserva.update({
    where: { id: BigInt(reservaId) },
    data: { status: 'cancelada' }
  });

  await prisma.historicoReserva.create({
    data: {
      empresa_id: BigInt(empresaId),
      reserva_id: reservaCancelada.id,
      usuario_id: BigInt(usuarioId),
      acao: 'cancelou',
      status_anterior: reserva.status,
      status_novo: 'cancelada'
    }
  });

  return reservaCancelada;
};

export const listarAgendaDoRecurso = async (recursoId: string, empresaId: string) => {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  return await prisma.reserva.findMany({
    where: {
      recurso_id: BigInt(recursoId),
      empresa_id: BigInt(empresaId),
      status: { in: ['aprovada', 'pendente'] },
      data_fim: { gte: hoje }
    },
    select: {
      id: true,
      titulo: true,
      data_inicio: true,
      data_fim: true,
      status: true,
      recorrente: true,
      usuario: { select: { nome: true } }
    },
    orderBy: { data_inicio: 'asc' }
  });
};