import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'sua_chave_secreta_super_segura_aqui';

// ==========================================
// HELPERS
// ==========================================

export const hashPassword = async (password: string) => {
  return bcrypt.hash(password, 10);
};

export const comparePassword = async (senhaFornecida: string, hashNoBanco: string) => {
  return bcrypt.compare(senhaFornecida, hashNoBanco);
};

// ==========================================
// REGISTRO E LOGIN (ONBOARDING)
// ==========================================

export const registrarEmpresa = async (dados: any) => {
  const { nome_fantasia, razao_social, cnpj, email, nome_gestor, senha, telefone } = dados;

  const usuarioExiste = await prisma.usuario.findUnique({ where: { email } });
  if (usuarioExiste) throw new Error('E-mail já cadastrado.');

  if (cnpj) {
    const cnpjExiste = await prisma.empresa.findUnique({ where: { cnpj } });
    if (cnpjExiste) throw new Error('CNPJ já cadastrado.');
  }

  const senha_hash = await bcrypt.hash(senha, 10);

  // 🔥 A MÁGICA DO SAAS: Busca o plano mais barato (geralmente o que tem Trial)
  const planoPadrao = await prisma.plano.findFirst({
    where: { visivel_usuarios: true, ativo: true },
    orderBy: { preco: 'asc' } 
  });

  let validadePlano = null;
  let emTrial = false;

  if (planoPadrao) {
    validadePlano = new Date();
    const dias = planoPadrao.dias_trial > 0 ? planoPadrao.dias_trial : (planoPadrao.dias_validade || 30);
    validadePlano.setDate(validadePlano.getDate() + dias);
    emTrial = planoPadrao.dias_trial > 0;
  }

  const resultado = await prisma.$transaction(async (tx) => {
    const novaEmpresa = await tx.empresa.create({
      data: { 
        nome_fantasia, 
        razao_social, 
        cnpj,
        plano_id: planoPadrao?.id || null,
        validade_plano: validadePlano,
        em_trial: emTrial
      }
    });

    const novoGestor = await tx.usuario.create({
      data: {
        email,
        nome: nome_gestor || dados.nome,
        senha_hash,
        telefone,
        perfil: 'gestor',
        organizacao_ativa_id: novaEmpresa.id
      }
    });

    await tx.usuarioEmpresa.create({
      data: {
        usuario_id: novoGestor.id,
        empresa_id: novaEmpresa.id,
        cargo: 'owner'
      }
    });

    await tx.logAuditoria.create({
      data: {
        empresa_id: novaEmpresa.id,
        usuario_id: novoGestor.id,
        acao: 'NOVO_CLIENTE_SAAS',
        detalhes: { 
          mensagem: 'Nova empresa registrada no sistema via fluxo Self-Service',
          plano_atribuido: planoPadrao ? planoPadrao.nome : 'Nenhum',
          dias_trial: planoPadrao?.dias_trial || 0
        }
      }
    });

    return { empresa: novaEmpresa, gestor: novoGestor };
  });

  return resultado;
};

export const registrarUsuario = async (dados: any) => {
  const { email, password, nome, telefone } = dados;

  const usuarioExiste = await prisma.usuario.findUnique({ where: { email } });
  if (usuarioExiste) throw new Error('E-mail já cadastrado.');

  const senha_hash = await bcrypt.hash(password || dados.senha, 10);

  const novoUsuario = await prisma.usuario.create({
    data: {
      email,
      nome,
      senha_hash,
      telefone,
      perfil: 'usuario'
    }
  });

  return novoUsuario;
};

export const login = async (email: string, senha: string) => {
  const usuario = await prisma.usuario.findUnique({ where: { email } });
  
  if (!usuario || !usuario.ativo) {
    throw new Error('Credenciais inválidas ou usuário inativo.');
  }

  if (usuario.organizacao_ativa_id) {
    const empresa = await prisma.empresa.findUnique({ where: { id: usuario.organizacao_ativa_id } });
    if (!empresa || !empresa.ativo) {
      throw new Error('Acesso negado: A empresa vinculada a esta conta está inativa ou bloqueada.');
    }
  }

  const senhaValida = await bcrypt.compare(senha, usuario.senha_hash);
  if (!senhaValida) {
    throw new Error('Credenciais inválidas.');
  }

    const activeOrgId = usuario.organizacao_ativa_id;

    const token = jwt.sign(
      { 
        id: usuario.id.toString(), 
        perfil: usuario.perfil,
        empresa_id: activeOrgId ? activeOrgId.toString() : null
      },
      JWT_SECRET,
      { expiresIn: '8h' }
    );

  await prisma.logAuditoria.create({
    data: {
      empresa_id: usuario.organizacao_ativa_id,
      usuario_id: usuario.id,
      acao: 'LOGIN',
      detalhes: { mensagem: 'Login realizado com sucesso' }
    }
  });

    return { 
      token, 
      usuario: { 
        id: usuario.id.toString(), 
        nome: usuario.nome, 
        email: usuario.email, 
        perfil: usuario.perfil,
        empresa_id: usuario.organizacao_ativa_id ? usuario.organizacao_ativa_id.toString() : null
      } 
    };
};

// ==========================================
// RECUPERAÇÃO DE SENHA (ESQUECEU A SENHA)
// ==========================================

export const solicitarRecuperacaoSenha = async (email: string) => {
  const usuario = await prisma.usuario.findUnique({ where: { email } });
  
  // REGRA DE SEGURANÇA: Nunca confirmamos se o email existe para evitar ataques
  if (!usuario || !usuario.ativo) {
    return { mensagem: 'Se o e-mail estiver registado, receberá um link de recuperação em breve.' };
  }

  // O segredo do token muda se a senha mudar!
  const secret = JWT_SECRET + usuario.senha_hash;
  
  const token = jwt.sign(
    { id: usuario.id.toString(), email: usuario.email }, 
    secret, 
    { expiresIn: '30m' }
  );

  const linkDeRecuperacao = `https://seusaas.com/redefinir-senha?id=${usuario.id}&token=${token}`;

  // Log simulando o envio de e-mail no console do servidor
  console.log(`\n[📧 E-MAIL SIMULADO] Para: ${usuario.email}`);
  console.log(`Assunto: Recuperação de Senha`);
  console.log(`Link: ${linkDeRecuperacao}\n`);

  return {
    mensagem: 'Se o e-mail estiver registado, receberá um link de recuperação em breve.',
    link_teste_dev: linkDeRecuperacao // Remova isto quando for para produção!
  };
};

export const redefinirSenha = async (usuarioId: string, token: string, novaSenha: string) => {
  const usuario = await prisma.usuario.findUnique({ where: { id: BigInt(usuarioId) } });
  
  if (!usuario) throw new Error('Usuário não encontrado.');

  const secret = JWT_SECRET + usuario.senha_hash;

  try {
    jwt.verify(token, secret);
  } catch (error) {
    throw new Error('Token inválido ou expirado. Solicite uma nova recuperação de senha.');
  }

  const senha_hash = await bcrypt.hash(novaSenha, 10);
  
  await prisma.usuario.update({
    where: { id: BigInt(usuarioId) },
    data: { senha_hash }
  });

  if (usuario.organizacao_ativa_id) {
    await prisma.logAuditoria.create({
      data: {
        empresa_id: usuario.organizacao_ativa_id,
        usuario_id: usuario.id,
        acao: 'REDEFINICAO_SENHA',
        detalhes: { mensagem: 'O utilizador redefiniu a senha via link de recuperação' }
      }
    });
  }

  return { mensagem: 'Senha redefinida com sucesso! Já pode fazer login.' };
};