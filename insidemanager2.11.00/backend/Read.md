# Inside-API

Este é um backend Node.js + TypeScript com Prisma (SQLite/Postgres). Aqui estão os passos para rodar localmente.

## ✅ 1) Requisitos

- Node.js 18+ instalado
- npm ou yarn
- `prisma` instalado como dependência de dev (já no package.json)

## ✅ 2) Instalar dependências

No terminal, na raiz do projeto:

```bash
npm install
```

## ✅ 3) Configurar variáveis de ambiente

Copie o arquivo de exemplo:

```bash
copy .env.example .env
```

Edite `.env` e defina:

- `DATABASE_URL` (exemplo SQLite: `file:./dev.db` ou Postgres)
- `JWT_SECRET`
- `PORT`
- Outras variáveis presentes no `.env.example`

> ⚠️ `Não comite` o `.env` com segredos.

## ✅ 4) Inicializar Prisma e migrar o banco

1. Gerar cliente Prisma:

```bash
npx prisma generate
```

2. Criar e aplicar migração (modo dev):

```bash
npx prisma migrate dev --name init
```

3. Opcional: abrir Prisma Studio para ver dados:

```bash
npx prisma studio
```

## ✅ 5) Comandos Node / TypeScript

Execute o projeto em modo desenvolvimento:

```bash
npm run dev
```

Compile TypeScript e rode a produção (se estiver configurado):

```bash
npm run build
npm start
```

Se o `package.json` não tiver os scripts, use:

```bash
npx tsx src/server.ts
```

> 🎯 O servidor padrão deve subir em `http://localhost:3000` (ou `PORT` do `.env`).

## ✅ 6) Testar endpoints

Use o Swagger (configurado em `src/config/swagger.ts`) ou Postman para testar:

- `POST /auth/login`
- `POST /auth/register`
- Outros endpoints de reserva e recurso

## 📁 Estrutura de pastas atual

```
Inside-API
├── src
│   ├── app.ts
│   ├── server.ts
│   ├── config
│   │   ├── env.ts
│   │   └── swagger.ts
│   ├── controllers
│   │   ├── authController.ts
│   │   ├── reservaController.ts
│   │   └── recursoController.ts
│   ├── middleware
│   │   ├── authMiddleware.ts
│   │   ├── errorHandler.ts
│   │   └── roleMiddleware.ts
│   ├── routes
│   │   ├── authRoutes.ts
│   │   ├── index.ts
│   │   ├── reservaRoutes.ts
│   │   └── recursoRoutes.ts
│   ├── services
│   │   ├── authService.ts
│   │   ├── reservaService.ts
│   │   └── recursoService.ts
│   └── utils
│       ├── dateHelper.ts
│       └── logger.ts
├── prisma
│   ├── schema.prisma
│   ├── seed.ts
│   └── migrations
├── .env
├── .env.example
├── package.json
├── tsconfig.json
└── Read.md
```

### O que cada pasta/arquivo faz

- `src/` - código-fonte do backend.
  - `app.ts` - configura o Express, middlewares e rotas.
  - `server.ts` - inicia o servidor HTTP.
- `src/config/` - configuração do app.
  - `env.ts` - carrega variáveis de ambiente.
  - `swagger.ts` - configura Swagger para documentação e testes de API.
- `src/controllers/` - lida com requisições HTTP e respostas.
  - Cada controller (`authController.ts`, `reservaController.ts`, etc.) recebe `req`/`res`, chama o serviço e retorna resultado.
- `src/middleware/` - funções que processam requisições antes dos controllers.
  - `authMiddleware.ts` - valida token JWT e autentica usuário.
  - `roleMiddleware.ts` - controla autorização por perfil/role.
  - `errorHandler.ts` - captura erros e formata resposta de erro.
- `src/routes/` - define rotas da API e conecta controllers.
  - Rotas por recurso (`authRoutes.ts`, `reservaRoutes.ts`, etc.) expõem endpoints REST.
- `src/services/` - lógica de negócio principal (regras, validações, CRUD).
  - Serviços são usados pelos controllers para manter código organizado.
- `src/utils/` - utilitários gerais.
  - `dateHelper.ts` - funções de data.
  - `logger.ts` - função de log.
- `prisma/` - modelos de banco e migrações.
  - `schema.prisma` - modelo de dados e relações do ORM.
  - `seed.ts` - dados iniciais para popular banco.
  - `migrations/` - histórico de versão do schema.
- `.env` - segredos e configurações locais (não comitar).
- `package.json` - dependências e scripts.
- `tsconfig.json` - configuração TypeScript.
- `Read.md` - documentação do projeto.

## 🔧 Estrutura rápida do projeto

- `src/app.ts`: inicializa Express + middlewares + rotas
- `src/server.ts`: inicia o servidor
- `src/routes`: define endpoints
- `src/controllers`: recebe req/res
- `src/services`: lógica de negócio
- `src/middleware`: autenticação e autorização
- `prisma/schema.prisma`: modelo de banco

---

Se quiser, posso adicionar um comando extra para criar usuário admin automaticamente no seed.
