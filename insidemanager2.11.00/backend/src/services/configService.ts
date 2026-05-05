import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// ==========================================
// CATEGORIAS
// ==========================================

export const criarCategoria = async (dados: any, empresaId: string) => {
  const { nome, descricao, icone } = dados;

  return await prisma.categoriaRecurso.create({
    data: {
      empresa_id: BigInt(empresaId), // Trava do SaaS
      nome,
      descricao,
      icone,
      ativo: true
    }
  });
};

export const listarCategorias = async (empresaId: string) => {
  return await prisma.categoriaRecurso.findMany({
    where: { empresa_id: BigInt(empresaId) } // Só vê categorias da própria empresa
  });
};

// ==========================================
// LOCAIS
// ==========================================

export const criarLocal = async (dados: any, empresaId: string) => {
  const { nome, bloco, andar, capacidade, descricao } = dados;

  return await prisma.local.create({
    data: {
      empresa_id: BigInt(empresaId), // Trava do SaaS
      nome,
      bloco,
      andar,
      capacidade,
      descricao
    }
  });
};

export const listarLocais = async (empresaId: string) => {
  return await prisma.local.findMany({
    where: { empresa_id: BigInt(empresaId) } // Só vê locais da própria empresa
  });
};