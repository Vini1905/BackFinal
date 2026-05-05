import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const listarSalasDaEmpresa = async (empresaId: string) => {
  return await prisma.sala.findMany({
    where: { 
      empresa_id: BigInt(empresaId),
      ativo: true
    },
    include: {
      local: true
    }
  });
};

export const criarSala = async (dados: any, empresaId: string) => {
  const { local_id, nome, descricao, capacidade, tipo, imagem_url, google_meet_url, requer_aprovacao } = dados;

  return await prisma.sala.create({
    data: {
      empresa_id: BigInt(empresaId),
      local_id: local_id ? Number(local_id) : null,
      nome,
      descricao,
      capacidade: capacidade ? Number(capacidade) : null,
      tipo: tipo || 'physical',
      imagem_url,
      google_meet_url,
      requer_aprovacao: requer_aprovacao || false
    }
  });
};

export const atualizarSala = async (id: string, dados: any) => {
  const { local_id, nome, descricao, capacidade, tipo, imagem_url, google_meet_url, requer_aprovacao, ativo } = dados;

  return await prisma.sala.update({
    where: { id: BigInt(id) },
    data: {
      local_id: local_id !== undefined ? (local_id ? Number(local_id) : null) : undefined,
      nome,
      descricao,
      capacidade: capacidade !== undefined ? (capacidade ? Number(capacidade) : null) : undefined,
      tipo,
      imagem_url,
      google_meet_url,
      requer_aprovacao,
      ativo
    }
  });
};

export const deletarSala = async (id: string) => {
  return await prisma.sala.update({
    where: { id: BigInt(id) },
    data: { ativo: false }
  });
};
