const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  const user = await prisma.usuario.findFirst({
    where: { organizacao_ativa_id: { not: null } }
  });
  if (user && user.organizacao_ativa_id) {
    console.log('User found:', user.email);
    await prisma.notificacao.create({
      data: {
        empresa_id: user.organizacao_ativa_id,
        usuario_id: user.id,
        tipo: 'confirmacao',
        canal: 'push',
        mensagem: 'Testando as notificações do sistema! Se você está lendo isso, a sincronização funcionou.',
        lida: false
      }
    });
    console.log('Notification created.');
    
    // Check avatar URL length
    const user2 = await prisma.usuario.findFirst({
      select: { avatar_url: true }
    });
    console.log('Avatar URL length in DB:', user2.avatar_url ? user2.avatar_url.length : 0);
  } else {
    console.log('No user or no active organization.');
  }
}

run().catch(console.error).finally(() => prisma.$disconnect());
