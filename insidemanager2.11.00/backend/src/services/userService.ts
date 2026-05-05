import { PrismaClient, PerfilUsuario } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// ==========================================
// FUNÇÕES DE GESTÃO (Admin / Gestor)
// ==========================================

export const convidarColaborador = async (dados: any, autorId: string, autorPerfil: string, autorEmpresaId: string) => {
  const { email, nome, senha, perfil, departamento } = dados;

  let perfilFinal = perfil;
  if (autorPerfil === 'gestor' && perfil !== 'usuario') {
    throw new Error('Acesso Negado: Gestores só podem cadastrar usuários comuns.');
  }

  const emailExiste = await prisma.usuario.findUnique({ where: { email } });
  if (emailExiste) throw new Error('Este e-mail já está cadastrado no sistema.');

  const senha_hash = await bcrypt.hash(senha, 10);

  const novoUsuario = await prisma.usuario.create({
    data: {
      email,
      nome,
      senha_hash,
      departamento,
      perfil: perfilFinal as PerfilUsuario,
      organizacao_ativa_id: BigInt(autorEmpresaId)
    },
  });

  await prisma.usuarioEmpresa.create({
    data: {
      usuario_id: novoUsuario.id,
      empresa_id: BigInt(autorEmpresaId),
      cargo: 'member'
    }
  });

  await prisma.logAuditoria.create({
    data: {
      empresa_id: BigInt(autorEmpresaId),
      usuario_id: BigInt(autorId),
      acao: 'GESTAO_CONVITE_USUARIO',
      entidade: 'Usuario',
      entidade_id: novoUsuario.id.toString(),
      detalhes: { email_convidado: email, perfil_atribuido: perfilFinal }
    }
  });

  return novoUsuario;
};

export const listarColaboradoresDaEmpresa = async (empresaId: string) => {
  return await prisma.usuario.findMany({
    where: { 
      vinculos: { 
        some: { 
          empresa_id: BigInt(empresaId) 
        } 
      } 
    },
    select: {
      id: true,
      nome: true,
      email: true,
      perfil: true,
      departamento: true,
      ativo: true,
      criado_em: true
    }
  });
};

export const alterarStatusColaborador = async (alvoId: string, autorId: string, autorEmpresaId: string, autorPerfil: string, statusAtivo: boolean) => {
  const alvo = await prisma.usuario.findUnique({ where: { id: BigInt(alvoId) } });

  if (!alvo) throw new Error('Usuário não encontrado.');
  
  const vinculoAlvo = await prisma.usuarioEmpresa.findUnique({
    where: {
      usuario_id_empresa_id: {
        usuario_id: BigInt(alvoId),
        empresa_id: BigInt(autorEmpresaId)
      }
    }
  });

  if (!vinculoAlvo) {
    throw new Error('Acesso Negado: Este usuário não pertence à sua empresa.');
  }
  
  if (autorPerfil === 'gestor' && alvo.perfil !== 'usuario') {
    throw new Error('Acesso Negado: Gestores só podem alterar status de usuários comuns.');
  }

  if (alvo.id === BigInt(autorId)) {
    throw new Error('Ação não permitida: Você não pode alterar o status da sua própria conta por aqui.');
  }

  const usuarioAtualizado = await prisma.usuario.update({
    where: { id: BigInt(alvoId) },
    data: { ativo: statusAtivo }
  });

  await prisma.logAuditoria.create({
    data: {
      empresa_id: BigInt(autorEmpresaId),
      usuario_id: BigInt(autorId),
      acao: statusAtivo ? 'ATIVAR_USUARIO' : 'DESATIVAR_USUARIO',
      entidade: 'Usuario',
      entidade_id: alvoId,
      detalhes: { email_alvo: alvo.email }
    }
  });

  return usuarioAtualizado;
};

// ==========================================
// FUNÇÕES DO USUÁRIO COMUM (Minha Conta)
// ==========================================

export const buscarMeuPerfil = async (usuarioId: string) => {
  const usuarioInfo = await prisma.usuario.findUnique({
    where: { id: BigInt(usuarioId) },
    include: {
      vinculos: {
        include: {
          empresa: {
            select: { nome_fantasia: true }
          }
        }
      }
    }
  });

  if (!usuarioInfo) throw new Error('Usuário não encontrado.');
  
  const activeOrgId = usuarioInfo.organizacao_ativa_id;
  const activeVinculo = usuarioInfo.vinculos.find(v => v.empresa_id === activeOrgId);

  return {
    ...usuarioInfo,
    empresa: activeVinculo?.empresa || null
  };
};

export const atualizarMeuPerfil = async (usuarioId: string, dados: any) => {
  const { nome, telefone, departamento, senha_nova, avatar_url } = dados;
  
  const updateData: any = { nome, telefone, departamento, avatar_url };

  if (senha_nova) {
    updateData.senha_hash = await bcrypt.hash(senha_nova, 10);
  }

  const usuarioAtualizado = await prisma.usuario.update({
    where: { id: BigInt(usuarioId) },
    data: updateData,
    select: { id: true, nome: true, email: true, telefone: true }
  });

  await prisma.logAuditoria.create({
    data: {
      usuario_id: BigInt(usuarioId),
      acao: 'ATUALIZAR_MEU_PERFIL',
      entidade: 'Usuario',
      entidade_id: usuarioId,
      detalhes: { alterou_senha: !!senha_nova }
    }
  });

  return usuarioAtualizado;
};