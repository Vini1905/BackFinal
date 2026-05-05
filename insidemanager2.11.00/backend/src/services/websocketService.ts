import { WebSocketServer, WebSocket } from 'ws';
import jwt from 'jsonwebtoken';
import { Server } from 'http';
import dotenv from 'dotenv';
dotenv.config();

let wss: WebSocketServer;
const clients = new Map<number, WebSocket>();
const JWT_SECRET = process.env.JWT_SECRET || 'segredo_super_seguro_da_aplicacao';

export const initWebSocket = (server: Server) => {
  wss = new WebSocketServer({ server });
  
  wss.on('connection', (ws) => {
    let currentUserId: number | null = null;

    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        // Autentica a conexão WebSocket usando o token JWT
        if (message.type === 'auth' && message.token) {
          jwt.verify(message.token, JWT_SECRET, (err: any, user: any) => {
            if (!err && user && user.id) {
              currentUserId = Number(user.id);
              clients.set(currentUserId, ws);
              console.log(`Usuário ${currentUserId} conectado ao WebSocket`);
            }
          });
        }
      } catch (e) {
        console.error('Erro na mensagem WS:', e);
      }
    });

    ws.on('close', () => {
      if (currentUserId) {
        clients.delete(currentUserId);
        console.log(`Usuário ${currentUserId} desconectado do WebSocket`);
      }
    });
  });
};

// Função para enviar notificação em tempo real
export const broadcastToUser = (userId: number, title: string, message: string, type: string = 'info') => {
  const client = clients.get(userId);
  if (client && client.readyState === WebSocket.OPEN) {
    const payload = {
      type: 'notification',
      title,
      message,
      notificationType: type,
      created_at: new Date().toISOString()
    };
    client.send(JSON.stringify(payload));
  }
};
