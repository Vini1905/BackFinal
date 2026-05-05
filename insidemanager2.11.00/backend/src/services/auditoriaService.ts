import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const listarLogsDaEmpresa = async (empresaId: string, page: number = 1, limit: number = 20) => {
  // Cálculo matemático para saber quantos registros pular
  const skip = (page - 1) * limit;

  // O transaction faz duas buscas ao mesmo tempo: conta o total geral e busca a página específica
  const [total, logs] = await prisma.$transaction([
    prisma.logAuditoria.count({ 
      where: { empresa_id: BigInt(empresaId) } 
    }),
    prisma.logAuditoria.findMany({
      where: { empresa_id: BigInt(empresaId) },
      orderBy: { criado_em: 'desc' }, // Os mais recentes primeiro
      skip: skip,
      take: limit, // Puxa apenas o limite definido na página
      include: {
        usuario: { 
          select: { nome: true, email: true } 
        }
      }
    })
  ]);

  return {
    meta: { 
      total_registros: total, 
      paginas_totais: Math.ceil(total / limit),
      pagina_atual: page,
      limite_por_pagina: limit
    },
    dados: logs
  };
};