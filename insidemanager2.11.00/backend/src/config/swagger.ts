import swaggerJsDoc from 'swagger-jsdoc';

const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API de Agendamentos e Recursos (SaaS)',
      version: '1.0.0',
      description: 'Documentação completa da API Multi-Tenant de reservas e agendamentos.',
    },
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
    paths: {
      // ==========================================
      // HEALTH CHECK
      // ==========================================
      '/api/health': {
        get: {
          summary: 'Verifica o status da API',
          tags: ['Health'],
          responses: {
            '200': { description: 'API está rodando' }
          }
        }
      },

      // ==========================================
      // AUTENTICAÇÃO E ONBOARDING (Pública)
      // ==========================================
      '/api/auth/registrar-empresa': {
        post: {
          summary: 'Fluxo de Onboarding (Self-Service): Cria a Empresa e o Gestor',
          description: '**Lógica do Frontend:** O Gestor preenche os dados pessoais (Ecrã 1) -> Preenche os dados da Empresa (Ecrã 2) -> Validação e Pagamento (Ecrã 3). Após a aprovação, o frontend dispara esta rota com todos os dados para criar a conta oficial no sistema.',
          tags: ['Autenticação'],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['nome_fantasia', 'email', 'nome_gestor', 'senha'],
                  properties: {
                    nome_fantasia: { type: 'string', example: 'Minha Empresa Ltda' },
                    razao_social: { type: 'string', example: 'Minha Empresa Razão Social' },
                    cnpj: { type: 'string', example: '00.000.000/0001-00' },
                    email: { type: 'string', example: 'contato@minhaempresa.com' },
                    nome_gestor: { type: 'string', example: 'João Diretor' },
                    senha: { type: 'string', example: 'senhaForte123' },
                    telefone: { type: 'string', example: '11999999999' }
                  }
                }
              }
            }
          },
          responses: {
            '201': { description: 'Empresa e Gestor criados com sucesso' },
            '400': { description: 'Erro de validação (Email ou CNPJ já em uso)' }
          }
        }
      },
      '/api/auth/login': {
        post: {
          summary: 'Faz login e retorna o token JWT (injetado com empresa_id)',
          tags: ['Autenticação'],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['email', 'senha'],
                  properties: {
                    email: { type: 'string', example: 'contato@minhaempresa.com' },
                    senha: { type: 'string', example: 'senhaForte123' }
                  }
                }
              }
            }
          },
          responses: {
            '200': { description: 'Login bem sucedido' },
            '401': { description: 'Credenciais inválidas ou empresa inativa' }
          }
        }
      },
      '/api/auth/esqueci-senha': {
        post: {
          summary: 'Solicita a recuperação de senha (Envia link para o e-mail)',
          tags: ['Autenticação'],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { type: 'object', required: ['email'], properties: { email: { type: 'string', example: 'contato@minhaempresa.com' } } }
              }
            }
          },
          responses: { '200': { description: 'Email de recuperação enviado (Simulado no console)' } }
        }
      },
      '/api/auth/redefinir-senha': {
        post: {
          summary: 'Define uma nova senha usando o token recebido no e-mail',
          tags: ['Autenticação'],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['id', 'token', 'nova_senha'],
                  properties: {
                    id: { type: 'string', description: 'ID do utilizador (vem no link)' },
                    token: { type: 'string', description: 'Token JWT (vem no link)' },
                    nova_senha: { type: 'string', example: 'senhaNovaSuperForte!2026' }
                  }
                }
              }
            }
          },
          responses: { '200': { description: 'Senha redefinida com sucesso' }, '400': { description: 'Token inválido/expirado' } }
        }
      },

      // ==========================================
      // EMPRESAS (Exclusivo Dono do SaaS)
      // ==========================================
      '/api/empresas': {
        get: {
          summary: 'Lista todas as empresas cadastradas no SaaS (Apenas Admin)',
          tags: ['Empresas (SaaS Admin)'],
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'Lista de empresas retornada' } }
        },
        post: {
          summary: 'Cria uma empresa e seu gestor manualmente (Apenas Admin)',
          tags: ['Empresas (SaaS Admin)'],
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['nome_fantasia', 'email_gestor', 'nome_gestor', 'senha_gestor'],
                  properties: {
                    nome_fantasia: { type: 'string' },
                    cnpj: { type: 'string' },
                    email_gestor: { type: 'string' },
                    nome_gestor: { type: 'string' },
                    senha_gestor: { type: 'string' }
                  }
                }
              }
            }
          },
          responses: { '201': { description: 'Empresa criada' } }
        }
      },
      '/api/empresas/{id}/status': {
        patch: {
          summary: 'Bloqueia/Desbloqueia uma empresa inteira (Apenas Admin)',
          tags: ['Empresas (SaaS Admin)'],
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          requestBody: {
            content: {
              'application/json': {
                schema: { type: 'object', required: ['ativo'], properties: { ativo: { type: 'boolean' } } }
              }
            }
          },
          responses: { '200': { description: 'Status alterado' } }
        }
      },

      // ==========================================
      // DASHBOARD E ESTATÍSTICAS
      // ==========================================
      '/api/dashboard/saas': {
        get: {
          summary: 'Dashboard do Dono do SaaS (Métricas de Vendas e Volume Geral)',
          tags: ['Dashboard'],
          security: [{ bearerAuth: [] }],
          responses: {
            '200': { description: 'Estatísticas globais da plataforma retornadas com sucesso' }
          }
        }
      },
      '/api/dashboard/gestor': {
        get: {
          summary: 'Dashboard do Cliente (Métricas de Uso e Pendências da Empresa)',
          tags: ['Dashboard'],
          security: [{ bearerAuth: [] }],
          responses: {
            '200': { description: 'Estatísticas da empresa (Recursos, Reservas, Top Uso) retornadas com sucesso' }
          }
        }
      },

      // ==========================================
      // AUDITORIA (Logs de Segurança)
      // ==========================================
      '/api/auditoria': {
        get: {
          summary: 'Lista o histórico de ações e segurança da empresa (Apenas Gestor/Admin)',
          tags: ['Auditoria'],
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 }, description: 'Número da página' },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 }, description: 'Itens por página' }
          ],
          responses: {
            '200': { description: 'Lista de logs retornada com paginação' }
          }
        }
      },

      // ==========================================
      // GESTÃO DE USUÁRIOS
      // ==========================================
      '/api/usuarios/meu-perfil': {
        get: {
          summary: 'Visualiza os dados da própria conta',
          tags: ['Usuários'],
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'Dados do perfil' } }
        },
        put: {
          summary: 'Atualiza o próprio perfil (nome, telefone, departamento, senha)',
          tags: ['Usuários'],
          security: [{ bearerAuth: [] }],
          requestBody: {
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    nome: { type: 'string' },
                    telefone: { type: 'string' },
                    departamento: { type: 'string' },
                    senha_nova: { type: 'string', description: 'Opcional' }
                  }
                }
              }
            }
          },
          responses: { '200': { description: 'Perfil atualizado' } }
        }
      },
      '/api/usuarios/convidar': {
        post: {
          summary: 'Convida um novo colaborador para a empresa (Apenas Gestor/Admin)',
          tags: ['Usuários'],
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['email', 'nome', 'senha', 'perfil'],
                  properties: {
                    email: { type: 'string' },
                    nome: { type: 'string' },
                    senha: { type: 'string' },
                    perfil: { type: 'string', enum: ['gestor', 'usuario'] },
                    departamento: { type: 'string' }
                  }
                }
              }
            }
          },
          responses: { '201': { description: 'Criado com sucesso' }, '403': { description: 'Sem permissão' } }
        }
      },
      '/api/usuarios/equipe': {
        get: {
          summary: 'Lista todos os funcionários da empresa (Apenas Gestor/Admin)',
          tags: ['Usuários'],
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'Lista da equipe' } }
        }
      },
      '/api/usuarios/{id}/status': {
        patch: {
          summary: 'Ativa ou Desativa um funcionário da empresa (Apenas Gestor/Admin)',
          tags: ['Usuários'],
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          requestBody: {
            content: {
              'application/json': {
                schema: { type: 'object', required: ['ativo'], properties: { ativo: { type: 'boolean' } } }
              }
            }
          },
          responses: { '200': { description: 'Status alterado' } }
        }
      },

      // ==========================================
      // RECURSOS
      // ==========================================
      '/api/recursos': {
        get: {
          summary: 'Lista os recursos disponíveis na empresa',
          tags: ['Recursos'],
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'Lista retornada com sucesso' } }
        },
        post: {
          summary: 'Cria um novo recurso na empresa (Apenas Gestor/Admin)',
          tags: ['Recursos'],
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['categoria_id', 'local_id', 'codigo_patrimonio', 'nome'],
                  properties: {
                    categoria_id: { type: 'integer', example: 1 },
                    local_id: { type: 'integer', example: 1 },
                    codigo_patrimonio: { type: 'string', example: 'PAT-001' },
                    nome: { type: 'string', example: 'Sala de Reunião A' },
                    descricao: { type: 'string', example: 'Sala com projetor' },
                    requer_aprovacao: { type: 'boolean', example: false }
                  }
                }
              }
            }
          },
          responses: { '201': { description: 'Recurso criado com sucesso' } }
        }
      },

      // ==========================================
      // CONFIGURAÇÃO
      // ==========================================
      '/api/config/categorias': {
        get: {
          summary: 'Lista categorias da empresa',
          tags: ['Configuração'],
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'Sucesso' } }
        },
        post: {
          summary: 'Cria uma categoria (Apenas Gestor/Admin)',
          tags: ['Configuração'],
          security: [{ bearerAuth: [] }],
          requestBody: {
            content: { 'application/json': { schema: { type: 'object', properties: { nome: { type: 'string' }, descricao: { type: 'string' }, icone: { type: 'string' } } } } }
          },
          responses: { '201': { description: 'Criado' } }
        }
      },
      '/api/config/locais': {
        get: {
          summary: 'Lista locais da empresa',
          tags: ['Configuração'],
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'Sucesso' } }
        },
        post: {
          summary: 'Cria um local (Apenas Gestor/Admin)',
          tags: ['Configuração'],
          security: [{ bearerAuth: [] }],
          requestBody: {
            content: { 'application/json': { schema: { type: 'object', properties: { nome: { type: 'string' }, bloco: { type: 'string' }, andar: { type: 'integer' }, capacidade: { type: 'integer' } } } } }
          },
          responses: { '201': { description: 'Criado' } }
        }
      },

      // ==========================================
      // RESERVAS
      // ==========================================
      '/api/reservas': {
        post: {
          summary: 'Cria uma nova reserva única (Valida conflito de horário)',
          tags: ['Reservas'],
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['recurso_id', 'titulo', 'data_inicio', 'data_fim'],
                  properties: {
                    recurso_id: { type: 'integer', example: 1 },
                    titulo: { type: 'string', example: 'Reunião Semanal' },
                    descricao: { type: 'string', example: 'Discussão de metas' },
                    data_inicio: { type: 'string', format: 'date-time', example: '2026-03-25T10:00:00Z' },
                    data_fim: { type: 'string', format: 'date-time', example: '2026-03-25T11:00:00Z' }
                  }
                }
              }
            }
          },
          responses: {
            '201': { description: 'Reserva criada com sucesso' },
            '400': { description: 'Conflito de horário ou erro nos dados' }
          }
        }
      },
      '/api/reservas/recorrentes': {
        post: {
          summary: 'Cria reservas em lote (Ex: Todas as segundas e quartas do mês)',
          tags: ['Reservas'],
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['recurso_id', 'titulo', 'frequencia', 'hora_inicio', 'hora_fim', 'data_inicio_vigencia', 'data_fim_vigencia'],
                  properties: {
                    recurso_id: { type: 'integer', example: 1 },
                    titulo: { type: 'string', example: 'Reunião Semanal' },
                    descricao: { type: 'string', example: 'Alinhamento de metas' },
                    frequencia: { type: 'string', enum: ['diario', 'semanal', 'mensal'], example: 'semanal' },
                    dias_semana: { type: 'array', items: { type: 'integer' }, description: 'Array de dias (0=Dom, 1=Seg...)', example: [1, 3] },
                    hora_inicio: { type: 'string', example: '10:00' },
                    hora_fim: { type: 'string', example: '11:00' },
                    data_inicio_vigencia: { type: 'string', format: 'date', example: '2026-04-01' },
                    data_fim_vigencia: { type: 'string', format: 'date', example: '2026-04-30' }
                  }
                }
              }
            }
          },
          responses: { '201': { description: 'Reservas recorrentes criadas' }, '400': { description: 'Conflito detetado' } }
        }
      },
      '/api/reservas/minhas': {
        get: {
          summary: 'Lista as reservas do usuário logado (Com Paginação e Filtros)',
          tags: ['Reservas'],
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 }, description: 'Número da página' },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 }, description: 'Itens por página' },
            { name: 'status', in: 'query', schema: { type: 'string', enum: ['pendente', 'aprovada', 'rejeitada', 'cancelada', 'concluida'] }, description: 'Filtrar por status' },
            { name: 'data_inicio', in: 'query', schema: { type: 'string', format: 'date' }, description: 'Filtrar a partir desta data (YYYY-MM-DD)' },
            { name: 'data_fim', in: 'query', schema: { type: 'string', format: 'date' }, description: 'Filtrar até esta data (YYYY-MM-DD)' }
          ],
          responses: { '200': { description: 'Lista retornada com sucesso' } }
        }
      },
      '/api/reservas/pendentes': {
        get: {
          summary: 'Lista reservas da empresa aguardando aprovação (Apenas Gestor/Admin)',
          tags: ['Reservas'],
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 }, description: 'Número da página' },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 }, description: 'Itens por página' }
          ],
          responses: { '200': { description: 'Lista de pendências com paginação' } }
        }
      },
      '/api/reservas/recurso/{recursoId}/agenda': {
        get: {
          summary: 'Lista as reservas ativas futuras de um recurso para montar calendário',
          tags: ['Reservas'],
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'recursoId', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: { '200': { description: 'Agenda do recurso' } }
        }
      },
      '/api/reservas/{id}/decidir': {
        patch: {
          summary: 'Aprova ou Rejeita uma reserva (Apenas Gestor/Admin)',
          tags: ['Reservas'],
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          requestBody: {
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['status'],
                  properties: {
                    status: { type: 'string', enum: ['aprovada', 'rejeitada'] },
                    motivo: { type: 'string', example: 'Sala estará em manutenção neste dia.' }
                  }
                }
              }
            }
          },
          responses: { '200': { description: 'Decisão registrada e notificação enviada' } }
        }
      },
      '/api/reservas/{id}/cancelar': {
        patch: {
          summary: 'O criador da reserva cancela o seu próprio pedido',
          tags: ['Reservas'],
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: { '200': { description: 'Reserva cancelada com sucesso' } }
        }
      },

      // ==========================================
      // DISPONIBILIDADE MATEMÁTICA
      // ==========================================
      '/api/disponibilidade/recurso/{id}': {
        get: {
          summary: 'Calcula janelas livres de um recurso num dia específico',
          tags: ['Disponibilidade'],
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
            { name: 'data', in: 'query', required: true, schema: { type: 'string', format: 'date', example: '2026-03-25' } }
          ],
          responses: { '200': { description: 'Lista de horários livres' } }
        }
      },
      '/api/disponibilidade/usuario/{id}': {
        get: {
          summary: 'Calcula janelas livres na agenda de um utilizador num dia',
          tags: ['Disponibilidade'],
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
            { name: 'data', in: 'query', required: true, schema: { type: 'string', format: 'date', example: '2026-03-25' } }
          ],
          responses: { '200': { description: 'Lista de horários livres' } }
        }
      },
      '/api/disponibilidade/comum': {
        post: {
          summary: 'Encontra janelas livres em comum entre o Recurso e múltiplos utilizadores',
          tags: ['Disponibilidade'],
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['recurso_id', 'usuarios_ids', 'data'],
                  properties: {
                    recurso_id: { type: 'string', example: '1' },
                    usuarios_ids: { type: 'array', items: { type: 'string' }, example: ['2', '3'] },
                    data: { type: 'string', format: 'date', example: '2026-03-25' }
                  }
                }
              }
            }
          },
          responses: { '200': { description: 'Horários em comum livres' } }
        }
      },

      // ==========================================
      // NOTIFICAÇÕES (Sininho)
      // ==========================================
      '/api/notificacoes': {
        get: {
          summary: 'Lista as notificações do utilizador logado',
          tags: ['Notificações'],
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'Lista de notificações' } }
        }
      },
      '/api/notificacoes/{id}/lida': {
        patch: {
          summary: 'Marca uma notificação como lida ao clicar',
          tags: ['Notificações'],
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: { '200': { description: 'Marcada como lida' } }
        }
      }

    }
  },
  apis: [], 
};

export const swaggerDocs = swaggerJsDoc(swaggerOptions);