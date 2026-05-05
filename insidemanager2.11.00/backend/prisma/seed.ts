import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function seed() {
  console.log('Iniciando seeding...');
  
  const planoExistente = await prisma.plano.findFirst();
  if (planoExistente) {
    console.log('Já existem planos cadastrados. Pulando seed.');
    return;
  }

  await prisma.plano.create({
    data: {
      nome: 'Plano Gratuito (Trial)',
      descricao: 'Teste todas as funcionalidades por 7 dias',
      preco: 0,
      permite_recorrencia: true,
      permite_dashboard: true,
      limite_usuarios: 50,
      limite_recursos: 20,
      dias_trial: 7,
      visivel_usuarios: true,
      ativo: true
    }
  });

  console.log('Plano padrão criado com sucesso!');
}

seed()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
