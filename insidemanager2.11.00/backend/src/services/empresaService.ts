import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// Lista TODAS as empresas da plataforma (Exclusivo para super_admin)
export const listarTodasEmpresas = async () => {
  return await prisma.empresa.findMany({
    select: {
      id: true,
      nome_fantasia: true,
      cnpj: true,
      ativo: true,
      criado_em: true,
      _count: {
        select: {
          membros: true,
          recursos: true,
          reservas: true
        }
      }
    }
  });
};

// O Super Admin cadastra uma empresa manualmente e já define o primeiro gestor dela
export const criarEmpresaPeloSuperAdmin = async (dados: any, superAdminId: string) => {
  const { nome_fantasia, razao_social, cnpj, email_gestor, nome_gestor, senha_gestor } = dados;

  const emailExiste = await prisma.usuario.findUnique({ where: { email: email_gestor } });
  if (emailExiste) throw new Error('O e-mail do gestor já está em uso.');

  if (cnpj) {
    const cnpjExiste = await prisma.empresa.findUnique({ where: { cnpj } });
    if (cnpjExiste) throw new Error('Esta empresa (CNPJ) já está cadastrada.');
  }

  const senha_hash = await bcrypt.hash(senha_gestor, 10);

  // Usa transação para garantir que a empresa e o gestor sejam criados juntos
  return await prisma.$transaction(async (tx) => {
    const novaEmpresa = await tx.empresa.create({
      data: { nome_fantasia, razao_social, cnpj, ativo: true }
    });

    const novoAdmin = await tx.usuario.create({
      data: {
        email: email_gestor,
        nome: nome_gestor,
        senha_hash,
        perfil: 'admin', // Ele é o admin da empresa dele
        organizacao_ativa_id: novaEmpresa.id
      }
    });

    await tx.usuarioEmpresa.create({
      data: {
        usuario_id: novoAdmin.id,
        empresa_id: novaEmpresa.id,
        cargo: 'owner'
      }
    });

    await tx.logAuditoria.create({
      data: {
        usuario_id: BigInt(superAdminId),
        acao: 'CRIACAO_EMPRESA_MANUAL',
        entidade: 'Empresa',
        entidade_id: novaEmpresa.id.toString(),
        detalhes: { cnpj, admin_criado: email_gestor }
      }
    });

    return { empresa: novaEmpresa, admin_criado: novoAdmin };
  });
};

// O Super Admin pode bloquear uma empresa inteira (falta de pagamento, por exemplo)
export const alterarStatusEmpresa = async (empresaId: string, status: boolean) => {
  return await prisma.empresa.update({
    where: { id: BigInt(empresaId) },
    data: { ativo: status }
  });
};