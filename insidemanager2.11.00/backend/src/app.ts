import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import routes from './routes';
import { swaggerDocs } from './config/swagger';

// 🔥 CORREÇÃO GLOBAL: SERIALIZAÇÃO DE BIGINT PARA JSON 🔥
(BigInt.prototype as any).toJSON = function () {
  return this.toString();
};

const app = express();

// Middlewares Globais
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Documentação Swagger
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

// Rotas da API
app.use('/api', routes);

export default app;