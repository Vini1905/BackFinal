import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Configuração do horário comercial da empresa (Pode virar tabela no banco no futuro)
const HORA_ABERTURA = 8;  // 08:00
const HORA_FECHO = 18;    // 18:00

// 🧠 MOTOR DE CÁLCULO DE HORÁRIOS LIVRES
const calcularSlotsLivres = (dataBase: string, ocupacoes: { data_inicio: Date, data_fim: Date }[]) => {
  // Cria os limites do dia (08:00 às 18:00)
  const inicioDia = new Date(`${dataBase}T00:00:00`);
  inicioDia.setHours(HORA_ABERTURA, 0, 0, 0);

  const fimDia = new Date(`${dataBase}T00:00:00`);
  fimDia.setHours(HORA_FECHO, 0, 0, 0);

  // Começamos assumindo que o dia todo está livre
  let slotsLivres = [{ inicio: inicioDia, fim: fimDia }];

  for (const ocupacao of ocupacoes) {
    // Se a ocupação cruza os dias, "cortamos" para caber no dia atual
    const ocupInicio = ocupacao.data_inicio < inicioDia ? inicioDia : ocupacao.data_inicio;
    const ocupFim = ocupacao.data_fim > fimDia ? fimDia : ocupacao.data_fim;

    let novosSlots: { inicio: Date, fim: Date }[] = [];

    for (const slot of slotsLivres) {
      // Se não há sobreposição, mantém o slot livre
      if (ocupFim <= slot.inicio || ocupInicio >= slot.fim) {
        novosSlots.push(slot);
      } else {
        // Se há sobreposição, divide o tempo livre em duas partes
        if (slot.inicio < ocupInicio) {
          novosSlots.push({ inicio: slot.inicio, fim: ocupInicio });
        }
        if (slot.fim > ocupFim) {
          novosSlots.push({ inicio: ocupFim, fim: slot.fim });
        }
      }
    }
    slotsLivres = novosSlots;
  }

  // Formata a saída para o frontend ler facilmente (Ex: "08:00")
  return slotsLivres.map(slot => ({
    inicio: slot.inicio.toTimeString().substring(0, 5),
    fim: slot.fim.toTimeString().substring(0, 5)
  }));
};

// ==========================================
// FUNÇÕES EXPORTADAS PARA O CONTROLADOR
// ==========================================

export const disponibilidadeRecurso = async (recursoId: string, empresaId: string, data: string) => {
  const inicioBusca = new Date(`${data}T00:00:00`);
  const fimBusca = new Date(`${data}T23:59:59`);

  const reservas = await prisma.reserva.findMany({
    where: {
      OR: [
        { recurso_id: BigInt(recursoId) },
        { sala_id: BigInt(recursoId) } // Por compatibilidade com IDs vindos do front legado
      ],
      empresa_id: BigInt(empresaId),
      status: { in: ['pendente', 'aprovada'] },
      data_inicio: { lt: fimBusca },
      data_fim: { gt: inicioBusca }
    },
    select: { data_inicio: true, data_fim: true }
  });

  return calcularSlotsLivres(data, reservas);
};

export const disponibilidadeUsuario = async (usuarioId: string, empresaId: string, data: string) => {
  const inicioBusca = new Date(`${data}T00:00:00`);
  const fimBusca = new Date(`${data}T23:59:59`);

  // Pega todas as reservas que este utilizador criou e estão ativas
  const reservas = await prisma.reserva.findMany({
    where: {
      usuario_id: BigInt(usuarioId),
      empresa_id: BigInt(empresaId),
      status: { in: ['pendente', 'aprovada'] },
      data_inicio: { lt: fimBusca },
      data_fim: { gt: inicioBusca }
    },
    select: { data_inicio: true, data_fim: true }
  });

  return calcularSlotsLivres(data, reservas);
};

// A MAGIA DO B2B: Encontra janelas livres onde a Sala E as Pessoas estão disponíveis ao mesmo tempo!
export const encontrarHorarioComum = async (recursoId: string, usuariosIds: string[], empresaId: string, data: string) => {
  const inicioBusca = new Date(`${data}T00:00:00`);
  const fimBusca = new Date(`${data}T23:59:59`);

  const idsUsuariosBigInt = usuariosIds.map(id => BigInt(id));

  // Trazemos TUDO que bloqueia a agenda: A Sala ocupada OU os utilizadores ocupados noutras reuniões
  const ocupacoes = await prisma.reserva.findMany({
    where: {
      empresa_id: BigInt(empresaId),
      status: { in: ['pendente', 'aprovada'] },
      data_inicio: { lt: fimBusca },
      data_fim: { gt: inicioBusca },
      OR: [
        { recurso_id: BigInt(recursoId) },
        { sala_id: BigInt(recursoId) }, // Compatibilidade
        { usuario_id: { in: idsUsuariosBigInt } }
      ]
    },
    select: { data_inicio: true, data_fim: true }
  });

  return calcularSlotsLivres(data, ocupacoes);
};