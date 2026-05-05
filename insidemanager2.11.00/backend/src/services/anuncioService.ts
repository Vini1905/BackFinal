import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const listarAnuncios = async (empresaId: bigint) => {
  return prisma.anuncio.findMany({
    where: { empresa_id: empresaId },
    orderBy: [
      { fixado: 'desc' },
      { criado_em: 'desc' }
    ]
  });
};

export const criarAnuncio = async (empresaId: bigint, dados: any) => {
  const { titulo, conteudo, cor_fundo, cor_texto, fixado, imagem_url } = dados;
  return prisma.anuncio.create({
    data: {
      empresa_id: empresaId,
      titulo,
      conteudo,
      cor_fundo,
      cor_texto,
      fixado: !!fixado,
      imagem_url
    }
  });
};

export const atualizarAnuncio = async (id: bigint, dados: any) => {
  return prisma.anuncio.update({
    where: { id },
    data: {
      titulo: dados.titulo,
      conteudo: dados.conteudo,
      cor_fundo: dados.cor_fundo,
      cor_texto: dados.cor_texto,
      fixado: !!dados.fixado,
      imagem_url: dados.imagem_url
    }
  });
};

export const excluirAnuncio = async (id: bigint) => {
  return prisma.anuncio.delete({
    where: { id }
  });
};
