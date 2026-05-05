import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const criarPlano = async (dados: any) => {
  return await prisma.plano.create({ data: dados });
};

export const atualizarPlano = async (id: string, dados: any) => {
  return await prisma.plano.update({
    where: { id: BigInt(id) },
    data: dados
  });
};

// Admin força um plano para uma empresa (Ex: O seu plano Vitalício)
export const atribuirPlanoAdmin = async (empresaId: string, planoId: string) => {
  const plano = await prisma.plano.findUnique({ where: { id: BigInt(planoId) } });
  if (!plano) throw new Error('Plano não encontrado.');

  // Se dias_validade for null, a data de expiração também é null (Vitalício)
  let validade = null;
  if (plano.dias_validade) {
    validade = new Date();
    validade.setDate(validade.getDate() + plano.dias_validade);
  }

  return await prisma.empresa.update({
    where: { id: BigInt(empresaId) },
    data: {
      plano_id: BigInt(planoId),
      validade_plano: validade,
      em_trial: false // Foi atribuído por si, não é trial
    }
  });
};

export const listarPlanosVisiveis = async () => {
  return await prisma.plano.findMany({
    where: { ativo: true, visivel_usuarios: true },
    orderBy: { preco: 'asc' } // Mostra do mais barato para o mais caro
  });
};

export const escolherPlanoCliente = async (empresaId: string, planoId: string) => {
  const plano = await prisma.plano.findUnique({ where: { id: BigInt(planoId) } });
  
  // Impede que o cliente escolha um plano oculto (como o Vitalício)
  if (!plano || !plano.visivel_usuarios) {
    throw new Error('Plano indisponível para seleção.');
  }

  // Se tem dias_trial, usa eles. Se não, usa os dias de validade normais.
  const diasParaAdicionar = plano.dias_trial > 0 ? plano.dias_trial : plano.dias_validade;
  
  let validade = null;
  if (diasParaAdicionar) {
    validade = new Date();
    validade.setDate(validade.getDate() + diasParaAdicionar);
  }

  return await prisma.empresa.update({
    where: { id: BigInt(empresaId) },
    data: {
      plano_id: BigInt(planoId),
      validade_plano: validade,
      em_trial: plano.dias_trial > 0 // Fica true se o plano tem trial
    }
  });
};