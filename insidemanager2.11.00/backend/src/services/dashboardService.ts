import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// ==========================================
// 1. DASHBOARD DO DONO DO SAAS (ADMIN) - Portado da V2
// ==========================================
export const obterMetricasAdminSaaS = async () => {
  const hoje = new Date();
  const inicioDoMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);

  // Executamos todas as contagens em paralelo para máxima performance
  const [
    totalEmpresas, 
    empresasAtivas, 
    novasEmpresasMes, 
    totalUsuarios, 
    totalReservasSistema
  ] = await Promise.all([
    prisma.empresa.count(),
    prisma.empresa.count({ where: { ativo: true } }),
    prisma.empresa.count({ where: { criado_em: { gte: inicioDoMes } } }),
    prisma.usuario.count(), 
    prisma.reserva.count()
  ]);

  return {
    empresas: {
      total: totalEmpresas,
      ativas: empresasAtivas,
      inativas: totalEmpresas - empresasAtivas,
      novas_este_mes: novasEmpresasMes
    },
    volume: {
      total_usuarios_plataforma: totalUsuarios,
      total_reservas_plataforma: totalReservasSistema
    }
  };
};

// ==========================================
// 2. DASHBOARD DO CLIENTE (GESTOR DA EMPRESA) - Otimizado da V2
// ==========================================
export const obterMetricasGestor = async (empresaId: string) => {
  const hoje = new Date();
  const inicioDoMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
  const idEmpresa = BigInt(empresaId);

  // Buscas iniciais de contagem em paralelo
  const [
    totalRecursos, 
    totalFuncionarios, 
    reservasPendentes, 
    reservasDoMes
  ] = await Promise.all([
    prisma.recurso.count({ where: { empresa_id: idEmpresa } }),
    prisma.usuario.count({ 
      where: { 
        vinculos: { some: { empresa_id: idEmpresa } },
        ativo: true 
      } 
    }),
    prisma.reserva.count({ where: { empresa_id: idEmpresa, status: 'pendente' } }),
    prisma.reserva.count({ 
      where: { 
        empresa_id: idEmpresa, 
        data_inicio: { gte: inicioDoMes } 
      } 
    })
  ]);

  // Top 3 Recursos mais utilizados
  const rankingRecursos = await prisma.reserva.groupBy({
    by: ['recurso_id'],
    where: { empresa_id: idEmpresa, status: 'aprovada' },
    _count: { id: true },
    orderBy: { _count: { id: 'desc' } },
    take: 3
  });

  // Mapeia os IDs para nomes reais
  const recursosMaisUsados = await Promise.all(
    rankingRecursos.map(async (ranking) => {
      const recurso = await prisma.recurso.findUnique({ 
        where: { id: ranking.recurso_id },
        select: { nome: true }
      });
      return {
        recurso_nome: recurso?.nome || 'Desconhecido',
        total_reservas: ranking._count.id
      };
    })
  );

  return {
    visao_geral: {
      total_recursos_cadastrados: totalRecursos,
      funcionarios_ativos: totalFuncionarios
    },
    reservas: {
      pendentes_de_aprovacao: reservasPendentes,
      total_no_mes: reservasDoMes
    },
    recursos_mais_usados: recursosMaisUsados
  };
};