import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function migrate() {
  console.log('--- Iniciando Migração de Salas ---');

  // 1. Buscar todos os recursos que são salas
  const recursosSalas = await prisma.recurso.findMany({
    where: {
      categoria: {
        nome: {
          contains: 'Sala'
        }
      }
    },
    include: {
      categoria: true
    }
  });

  console.log(`Encontrados ${recursosSalas.length} recursos de sala para migrar.`);

  for (const recurso of recursosSalas) {
    console.log(`Migrando: ${recurso.nome}...`);

    // 2. Criar a nova entrada na tabela Sala
    const novaSala = await prisma.sala.create({
      data: {
        empresa_id: recurso.empresa_id,
        local_id: recurso.local_id,
        nome: recurso.nome,
        descricao: recurso.descricao,
        capacidade: null, // Será necessário buscar do Local se disponível ou deixar nulo
        tipo: recurso.categoria.nome.toLowerCase().includes('virtual') ? 'virtual' : 'physical',
        status: recurso.status,
        requer_aprovacao: recurso.requer_aprovacao,
        imagem_url: recurso.imagem_url,
        google_meet_url: recurso.google_meet_url,
        ativo: recurso.ativo,
        criado_em: recurso.criado_em
      }
    });

    console.log(`  Sala criada com ID: ${novaSala.id}`);

    // 3. Atualizar Reservas
    const reservasAtualizadas = await prisma.reserva.updateMany({
      where: { recurso_id: recurso.id },
      data: {
        sala_id: novaSala.id,
        recurso_id: null
      }
    });
    console.log(`  ${reservasAtualizadas.count} reservas atualizadas.`);

    // 4. Atualizar Agendamentos Recorrentes
    const agendamentosAtualizados = await prisma.agendamentoRecorrente.updateMany({
      where: { recurso_id: recurso.id },
      data: {
        sala_id: novaSala.id,
        recurso_id: null
      }
    });
    console.log(`  ${agendamentosAtualizados.count} agendamentos recorrentes atualizados.`);

    // 5. Atualizar Bloqueios
    const bloqueiosAtualizados = await prisma.bloqueioRecurso.updateMany({
      where: { recurso_id: recurso.id },
      data: {
        sala_id: novaSala.id,
        recurso_id: null
      }
    });
    console.log(`  ${bloqueiosAtualizados.count} bloqueios atualizados.`);

    // 6. Remover o recurso antigo (opcional, mas recomendado para evitar duplicidade)
    // await prisma.recurso.delete({ where: { id: recurso.id } });
    console.log(`  Recurso antigo ID ${recurso.id} pronto para ser removido.`);
  }

  console.log('--- Migração Concluída com Sucesso ---');
}

migrate()
  .catch((e) => {
    console.error('Erro durante a migração:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
