import { Router } from 'express';
import * as anuncioService from '../services/anuncioService';
import { autenticarToken } from '../middlewares/authMiddleware';
import * as notificacaoService from '../services/notificacaoService';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const router = Router();

// Listar anúncios da empresa do usuário
router.get('/', autenticarToken, async (req: any, res) => {
  try {
    if (!req.usuario.empresa_id) {
      return res.json([]);
    }
    const empresaId = BigInt(req.usuario.empresa_id);
    const anuncios = await anuncioService.listarAnuncios(empresaId);
    
    // Converter BigInt para string para o JSON
    const serialized = anuncios.map((a: any) => ({
      ...a,
      id: a.id.toString(),
      empresa_id: a.empresa_id.toString()
    }));
    
    res.json(serialized);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Criar anúncio (Apenas Gestor/Admin)
router.post('/', autenticarToken, async (req: any, res) => {
  try {
    if (!req.usuario.empresa_id) {
      return res.status(403).json({ error: 'Usuário sem organização vinculada.' });
    }
    const empresaId = BigInt(req.usuario.empresa_id);
    const novo = await anuncioService.criarAnuncio(empresaId, req.body);
    
    // Notificar todos os membros da empresa
    const membros = await prisma.usuarioEmpresa.findMany({
      where: { empresa_id: empresaId }
    });
    
    for (const membro of membros) {
      await notificacaoService.criarNotificacaoInterna({
        usuario_id: membro.usuario_id,
        empresa_id: empresaId,
        tipo: 'lembrete',
        canal: 'push',
        mensagem: `Novo comunicado no mural: ${novo.titulo}`
      });
    }

    res.status(201).json({ ...novo, id: novo.id.toString(), empresa_id: novo.empresa_id.toString() });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Editar anúncio
router.put('/:id', autenticarToken, async (req: any, res) => {
  try {
    const id = BigInt(req.params.id);
    const atualizado = await anuncioService.atualizarAnuncio(id, req.body);
    res.json({ ...atualizado, id: atualizado.id.toString(), empresa_id: atualizado.empresa_id.toString() });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Excluir anúncio
router.delete('/:id', autenticarToken, async (req: any, res) => {
  try {
    const id = BigInt(req.params.id);
    await anuncioService.excluirAnuncio(id);
    res.json({ message: 'Anúncio excluído' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
