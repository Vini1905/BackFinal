import dotenv from 'dotenv';
// Carrega as variáveis do .env antes de qualquer outro import
dotenv.config();

import http from 'http';
import app from './app';
import { initWebSocket } from './services/websocketService';

const PORT = process.env.PORT || 3000;

// Cria o servidor HTTP do Node para o Express
const server = http.createServer(app);

// Inicializa o serviço de WebSockets integrado ao mesmo servidor
initWebSocket(server);

server.listen(PORT, () => {
  console.log(`🚀 Servidor rodando na porta ${PORT}`);
  console.log(`📚 Documentação disponível em: http://localhost:${PORT}/api-docs`);
});