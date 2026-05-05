import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import twilio from "twilio";
import path from "path";
import { fileURLToPath } from "url";
import http from "http";
import { WebSocketServer, WebSocket } from "ws";

// Carrega variáveis de ambiente do arquivo .env
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Inicializa o banco de dados SQLite
const db = new Database("database.db");
db.pragma('foreign_keys = ON'); // Habilita suporte a chaves estrangeiras
db.pragma('journal_mode = WAL'); // Melhora performance de escrita e permite leituras concorrentes
db.pragma('synchronous = NORMAL'); // Melhora performance de escrita mantendo segurança razoável
const JWT_SECRET = process.env.JWT_SECRET || "super-secret-key";

// Inicializa o cliente Twilio para WhatsApp
const twilioClient = process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN 
  ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
  : null;

const sendWhatsAppMessage = async (to: string, message: string) => {
  if (!twilioClient || !process.env.TWILIO_WHATSAPP_NUMBER) {
    console.log(`[Simulação WhatsApp] Para: ${to}, Mensagem: ${message}`);
    return;
  }

  try {
    await twilioClient.messages.create({
      from: `whatsapp:${process.env.TWILIO_WHATSAPP_NUMBER}`,
      to: `whatsapp:${to}`,
      body: message
    });
    console.log(`[WhatsApp] Mensagem enviada para ${to}`);
  } catch (error) {
    console.error(`[WhatsApp Error] Falha ao enviar para ${to}:`, error);
  }
};

// Criação das tabelas do banco de dados caso não existam
db.exec(`
  CREATE TABLE IF NOT EXISTS organizations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    description TEXT,
    owner_id INTEGER,
    primary_color TEXT DEFAULT '#ea580c',
    logo_url TEXT,
    banner_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_id) REFERENCES users (id)
  );

  CREATE TABLE IF NOT EXISTS organization_members (
    user_id INTEGER NOT NULL,
    organization_id INTEGER NOT NULL,
    role TEXT DEFAULT 'member',
    PRIMARY KEY (user_id, organization_id),
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'user',
    organization_id INTEGER,
    avatar_url TEXT,
    google_calendar_connected INTEGER DEFAULT 0,
    google_calendar_id TEXT,
    email_notifications INTEGER DEFAULT 1,
    whatsapp_notifications INTEGER DEFAULT 0,
    whatsapp_number TEXT,
    FOREIGN KEY (organization_id) REFERENCES organizations (id)
  );

  CREATE TABLE IF NOT EXISTS rooms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    capacity INTEGER NOT NULL,
    location TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    google_meet_url TEXT,
    type TEXT DEFAULT 'physical',
    organization_id INTEGER,
    FOREIGN KEY (organization_id) REFERENCES organizations (id)
  );

  CREATE TABLE IF NOT EXISTS resources (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    organization_id INTEGER,
    quantity INTEGER DEFAULT 1,
    fixed_room_id INTEGER,
    owner_id INTEGER,
    is_room_resource INTEGER DEFAULT 1,
    status TEXT DEFAULT 'available',
    FOREIGN KEY (organization_id) REFERENCES organizations (id),
    FOREIGN KEY (fixed_room_id) REFERENCES rooms (id) ON DELETE SET NULL,
    FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS reservations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    room_id INTEGER NOT NULL,
    start_time DATETIME NOT NULL,
    end_time DATETIME NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    notification_sent INTEGER DEFAULT 0,
    reminder_minutes INTEGER DEFAULT 0,
    access_code TEXT,
    FOREIGN KEY (user_id) REFERENCES users (id),
    FOREIGN KEY (room_id) REFERENCES rooms (id)
  );

  CREATE TABLE IF NOT EXISTS reservation_guests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reservation_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    email TEXT,
    FOREIGN KEY (reservation_id) REFERENCES reservations (id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS reservation_resources (
    reservation_id INTEGER NOT NULL,
    resource_id INTEGER NOT NULL,
    PRIMARY KEY (reservation_id, resource_id),
    FOREIGN KEY (reservation_id) REFERENCES reservations (id) ON DELETE CASCADE,
    FOREIGN KEY (resource_id) REFERENCES resources (id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS reservation_participants (
    reservation_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    PRIMARY KEY (reservation_id, user_id),
    FOREIGN KEY (reservation_id) REFERENCES reservations (id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS system_notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER, -- NULL para anúncios globais
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT DEFAULT 'info', -- 'info', 'success', 'warning', 'error'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    is_read INTEGER DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS password_reset_tokens (
    email TEXT NOT NULL,
    token TEXT NOT NULL,
    expires_at DATETIME NOT NULL,
    PRIMARY KEY (email, token)
  );

  -- Índices para otimização de performance
  CREATE INDEX IF NOT EXISTS idx_users_organization_id ON users(organization_id);
  CREATE INDEX IF NOT EXISTS idx_rooms_organization_id ON rooms(organization_id);
  CREATE INDEX IF NOT EXISTS idx_resources_organization_id ON resources(organization_id);
  CREATE INDEX IF NOT EXISTS idx_reservations_room_id ON reservations(room_id);
  CREATE INDEX IF NOT EXISTS idx_reservations_times ON reservations(start_time, end_time);
  CREATE INDEX IF NOT EXISTS idx_org_members_user ON organization_members(user_id);
  CREATE INDEX IF NOT EXISTS idx_org_members_org ON organization_members(organization_id);
  CREATE INDEX IF NOT EXISTS idx_system_notifications_user ON system_notifications(user_id);
  CREATE INDEX IF NOT EXISTS idx_reservation_resources_res ON reservation_resources(reservation_id);
  CREATE INDEX IF NOT EXISTS idx_reservation_participants_res ON reservation_participants(reservation_id);
`);

// Migração: remover cargo 'admin' de organizações e migrar para 'moderator'
db.prepare("UPDATE organization_members SET role = 'moderator' WHERE role = 'admin'").run();

// Garante que apenas o usuário especificado e o admin padrão sejam admins globais
db.prepare("UPDATE users SET role = 'admin' WHERE email IN ('luhhen26@gmail.com', 'admin@example.com')").run();
db.prepare("UPDATE users SET role = 'user' WHERE email NOT IN ('luhhen26@gmail.com', 'admin@example.com')").run();

try {
  db.prepare("ALTER TABLE users ADD COLUMN avatar_url TEXT").run();
} catch (e) {}

try {
  db.prepare("SELECT status FROM resources LIMIT 1").get();
} catch (e) {
  try {
    db.exec("ALTER TABLE resources ADD COLUMN status TEXT DEFAULT 'available'");
    console.log("Migração: Coluna 'status' adicionada à tabela 'resources'");
  } catch (err) {
    console.error("Erro ao adicionar coluna status:", err);
  }
}

try {
  db.prepare("SELECT owner_id FROM resources LIMIT 1").get();
} catch (e) {
  try {
    db.exec("ALTER TABLE resources ADD COLUMN owner_id INTEGER REFERENCES users(id) ON DELETE SET NULL");
    console.log("Migração: Coluna 'owner_id' adicionada à tabela 'resources'");
  } catch (err) {
    console.error("Erro ao adicionar coluna owner_id:", err);
  }
}

// Migração para adicionar reminder_minutes e access_code se não existirem
try {
  db.prepare("SELECT reminder_minutes FROM reservations LIMIT 1").get();
} catch (e) {
  try { db.exec("ALTER TABLE reservations ADD COLUMN reminder_minutes INTEGER DEFAULT 0"); } catch (err) {}
}

try {
  db.prepare("SELECT access_code FROM reservations LIMIT 1").get();
} catch (e) {
  try { db.exec("ALTER TABLE reservations ADD COLUMN access_code TEXT"); } catch (err) {}
}

// Migração para adicionar quantity e fixed_room_id em resources
try { db.prepare("ALTER TABLE resources ADD COLUMN quantity INTEGER DEFAULT 1").run(); } catch (e) {}
try { db.prepare("ALTER TABLE resources ADD COLUMN fixed_room_id INTEGER").run(); } catch (e) {}
try { db.prepare("ALTER TABLE resources ADD COLUMN owner_name TEXT").run(); } catch (e) {}
try { db.prepare("ALTER TABLE resources ADD COLUMN is_room_resource INTEGER DEFAULT 1").run(); } catch (e) {}

// Migração para organization_members
try {
  const usersWithOrg = db.prepare("SELECT id, organization_id, org_role FROM users WHERE organization_id IS NOT NULL").all();
  usersWithOrg.forEach((u: any) => {
    try {
      db.prepare("INSERT OR IGNORE INTO organization_members (user_id, organization_id, role) VALUES (?, ?, ?)").run(u.id, u.organization_id, u.org_role || 'member');
    } catch (e) {}
  });
} catch (e) {}

try {
  db.prepare("ALTER TABLE organizations ADD COLUMN primary_color TEXT DEFAULT '#ea580c'").run();
} catch (e) {}
try {
  db.prepare("ALTER TABLE organizations ADD COLUMN logo_url TEXT").run();
} catch (e) {}
try {
  db.prepare("ALTER TABLE organizations ADD COLUMN banner_url TEXT").run();
} catch (e) {}

// Migrações para adicionar novas colunas se necessário
try {
  db.prepare("ALTER TABLE organizations ADD COLUMN owner_id INTEGER").run();
} catch (e) {}
try {
  db.prepare("ALTER TABLE users ADD COLUMN google_calendar_connected INTEGER DEFAULT 0").run();
} catch (e) {}
try {
  db.prepare("ALTER TABLE users ADD COLUMN google_calendar_id TEXT").run();
} catch (e) {}
try {
  db.prepare("ALTER TABLE users ADD COLUMN email_notifications INTEGER DEFAULT 1").run();
} catch (e) {}
try {
  db.prepare("ALTER TABLE users ADD COLUMN whatsapp_notifications INTEGER DEFAULT 0").run();
} catch (e) {}
try {
  db.prepare("ALTER TABLE users ADD COLUMN whatsapp_number TEXT").run();
} catch (e) {}
try {
  db.prepare("ALTER TABLE users ADD COLUMN org_role TEXT DEFAULT 'member'").run();
} catch (e) {}

// Verifica se a coluna de imagem existe nas salas
try {
  db.prepare("SELECT image_url FROM rooms LIMIT 1").get();
} catch (e) {
  db.exec("ALTER TABLE rooms ADD COLUMN image_url TEXT");
}

// Verifica se a coluna de Google Meet existe nas salas
try {
  db.prepare("SELECT google_meet_url FROM rooms LIMIT 1").get();
} catch (e) {
  db.exec("ALTER TABLE rooms ADD COLUMN google_meet_url TEXT");
}

// Verifica se a coluna de notificação existe (para compatibilidade com bancos antigos)
try {
  db.prepare("SELECT notification_sent FROM reservations LIMIT 1").get();
} catch (e) {
  db.exec("ALTER TABLE reservations ADD COLUMN notification_sent INTEGER DEFAULT 0");
}

// Verifica se a coluna de ícone existe nos recursos
try {
  db.prepare("SELECT icon FROM resources LIMIT 1").get();
} catch (e) {
  db.exec("ALTER TABLE resources ADD COLUMN icon TEXT");
}

// Verifica se a coluna de tipo existe nas salas
try {
  db.prepare("SELECT type FROM rooms LIMIT 1").get();
} catch (e) {
  db.exec("ALTER TABLE rooms ADD COLUMN type TEXT DEFAULT 'physical'");
}

// Adiciona organization_id às tabelas existentes
try {
  db.prepare("SELECT organization_id FROM users LIMIT 1").get();
} catch (e) {
  db.exec("ALTER TABLE users ADD COLUMN organization_id INTEGER REFERENCES organizations(id)");
}

try {
  db.prepare("SELECT organization_id FROM rooms LIMIT 1").get();
} catch (e) {
  db.exec("ALTER TABLE rooms ADD COLUMN organization_id INTEGER REFERENCES organizations(id)");
}

try {
  db.prepare("SELECT organization_id FROM resources LIMIT 1").get();
} catch (e) {
  db.exec("ALTER TABLE resources ADD COLUMN organization_id INTEGER REFERENCES organizations(id)");
}

// Popula o banco com dados iniciais (Admin, Salas e Recursos) caso o admin não exista
const adminUser: any = db.prepare("SELECT * FROM users WHERE email = ?").get("admin@example.com");
if (!adminUser) {
  // Cria organização padrão
  const orgResult = db.prepare("INSERT INTO organizations (name, code, description) VALUES (?, ?, ?)").run(
    "Organização Padrão",
    "INSIDE",
    "Organização inicial do sistema InsideManager."
  );
  const orgId = orgResult.lastInsertRowid;

  const hashedPassword = bcrypt.hashSync("admin123", 10);
  const adminResult = db.prepare("INSERT INTO users (name, email, password, role, organization_id) VALUES (?, ?, ?, ?, ?)").run(
    "Administrator",
    "admin@example.com",
    hashedPassword,
    "admin",
    orgId
  );
  const adminId = adminResult.lastInsertRowid;

  // Adiciona admin como dono na tabela de membros
  db.prepare("INSERT INTO organization_members (user_id, organization_id, role) VALUES (?, ?, ?)").run(
    adminId,
    orgId,
    'owner'
  );

  // Salas iniciais
  const rooms = [
    { name: "Sala Alpha", capacity: 10, location: "Andar 1, Ala Norte", description: "Sala equipada para videoconferências e apresentações executivas.", organization_id: orgId },
    { name: "Sala Beta", capacity: 6, location: "Andar 1, Ala Sul", description: "Ideal para reuniões de equipe e brainstormings rápidos.", organization_id: orgId },
    { name: "Auditório", capacity: 50, location: "Térreo", description: "Espaço amplo para treinamentos e eventos corporativos.", organization_id: orgId },
    { name: "Sala de Inovação", capacity: 8, location: "Andar 2", description: "Ambiente criativo com paredes de vidro e mobiliário modular.", organization_id: orgId }
  ];
  const insertRoom = db.prepare("INSERT INTO rooms (name, capacity, location, description, organization_id) VALUES (?, ?, ?, ?, ?)");
  rooms.forEach(r => insertRoom.run(r.name, r.capacity, r.location, r.description, r.organization_id));

  // Recursos iniciais
  const resources = [
    { name: "Projetor 4K", description: "Projetor de alta resolução com entrada HDMI.", icon: "Projector", organization_id: orgId },
    { name: "Smart TV 65\"", description: "TV com suporte a AirPlay e Chromecast.", icon: "Tv", organization_id: orgId },
    { name: "Quadro Branco", description: "Quadro magnético com kit de canetas coloridas.", icon: "PenTool", organization_id: orgId },
    { name: "Kit Videoconferência", description: "Câmera 360 e microfone omnidirecional.", icon: "Monitor", organization_id: orgId }
  ];
  const insertResource = db.prepare("INSERT INTO resources (name, description, icon, organization_id) VALUES (?, ?, ?, ?)");
  resources.forEach(res => insertResource.run(res.name, res.description, res.icon, res.organization_id));
} else {
  // Garante que o admin existente esteja na tabela de membros da sua organização
  if (adminUser.organization_id) {
    const isMember = db.prepare("SELECT * FROM organization_members WHERE user_id = ? AND organization_id = ?").get(adminUser.id, adminUser.organization_id);
    if (!isMember) {
      db.prepare("INSERT INTO organization_members (user_id, organization_id, role) VALUES (?, ?, ?)").run(adminUser.id, adminUser.organization_id, 'owner');
    }
  }
}

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server });

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ limit: '10mb', extended: true }));

  // Gerenciamento de conexões WebSocket para notificações em tempo real
  const clients = new Map<number, WebSocket>();

  // Função para enviar mensagens para todos os clientes conectados
  const broadcast = (message: any) => {
    const payload = JSON.stringify(message);
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    });
  };

  // Função para criar e enviar notificação persistente
  const sendNotification = (userId: number | null, title: string, message: string, type: string = 'info') => {
    const stmt = db.prepare("INSERT INTO system_notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)");
    const result = stmt.run(userId, title, message, type);
    const notificationId = result.lastInsertRowid;

    const payload = {
      type: "notification",
      id: notificationId,
      title,
      message,
      notificationType: type,
      created_at: new Date().toISOString()
    };

    if (userId) {
      const client = clients.get(userId);
      if (client && client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(payload));
      }

      // Verifica se o usuário quer notificações por WhatsApp
      const user = db.prepare("SELECT email, whatsapp_notifications, whatsapp_number FROM users WHERE id = ?").get(userId) as any;
      
      // Placeholder para envio de e-mail
      if (user && user.email) {
        console.log(`[EMAIL] Enviando e-mail para ${user.email}: ${title} - ${message}`);
        // Aqui seria integrada uma biblioteca como nodemailer ou serviço como SendGrid
      }

      if (user && user.whatsapp_notifications && user.whatsapp_number) {
        const whatsappMsg = `*${title}*\n\n${message}`;
        sendWhatsAppMessage(user.whatsapp_number, whatsappMsg);
      }
    } else {
      broadcast(payload);
    }
  };

  wss.on("connection", (ws) => {
    let currentUserId: number | null = null;

    ws.on("message", (data) => {
      try {
        const message = JSON.parse(data.toString());
        // Autentica a conexão WebSocket usando o token JWT
        if (message.type === "auth") {
          const token = message.token;
          jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
            if (!err && user) {
              currentUserId = user.id;
              clients.set(user.id, ws);
              console.log(`Usuário ${user.id} conectado ao WebSocket`);
            }
          });
        }
      } catch (e) {
        console.error("Erro na mensagem WS:", e);
      }
    });

    ws.on("close", () => {
      if (currentUserId) {
        clients.delete(currentUserId);
        console.log(`Usuário ${currentUserId} desconectado do WebSocket`);
      }
    });
  });

  // Loop de Notificações: Verifica reuniões com base no lembrete definido
  setInterval(() => {
    try {
      // Busca reservas que ainda não foram notificadas e que possuem lembrete configurado
      // O lembrete deve ser disparado quando (start_time - reminder_minutes) <= agora
      const upcoming = db.prepare(`
        SELECT r.*, rm.name as room_name 
        FROM reservations r
        JOIN rooms rm ON r.room_id = rm.id
        WHERE r.notification_sent = 0
        AND r.reminder_minutes > 0
        AND datetime(r.start_time, '-' || r.reminder_minutes || ' minutes') <= datetime('now')
        AND datetime(r.start_time) > datetime('now', '-1 day') -- Evita notificar coisas muito antigas se o servidor reiniciar
      `).all() as any[];

      for (const resv of upcoming) {
        const message = `Lembrete: Sua reunião "${resv.title}" na ${resv.room_name} começa em breve (${resv.reminder_minutes} minutos).`;
        
        // Notifica o dono da reserva
        sendNotification(resv.user_id, "Lembrete de Reunião", message, 'info');

        // Notifica os participantes
        const participants = db.prepare("SELECT user_id FROM reservation_participants WHERE reservation_id = ?").all(resv.id) as any[];
        for (const p of participants) {
          sendNotification(p.user_id, "Lembrete de Reunião", message, 'info');
        }

        // Marca como notificado
        db.prepare("UPDATE reservations SET notification_sent = 1 WHERE id = ?").run(resv.id);
      }
    } catch (error) {
      console.error("Erro no loop de notificações:", error);
    }
  }, 30000); // Verifica a cada 30 segundos

  // Middleware para autenticação via Token JWT
  const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err: any, decoded: any) => {
      if (err) return res.sendStatus(403);
      
      // Busca dados atualizados do usuário no banco para evitar tokens obsoletos
      const user: any = db.prepare(`
        SELECT u.id, u.name, u.email, u.role, u.organization_id, u.avatar_url, u.whatsapp_number, u.whatsapp_notifications, u.email_notifications, o.name as organization_name, om.role as org_role
        FROM users u 
        LEFT JOIN organizations o ON u.organization_id = o.id 
        LEFT JOIN organization_members om ON u.id = om.user_id AND u.organization_id = om.organization_id
        WHERE u.id = ?
      `).get(decoded.id);

      if (!user) return res.sendStatus(403);
      
      // Admin global sempre tem cargo de dono em qualquer organização que acessar
      if (user.role === 'admin') {
        user.org_role = 'owner';
      }
      
      req.user = user;
      next();
    });
  };

  // Middleware para verificar se o usuário é administrador (global ou da organização)
  const isOrgAdmin = (req: any, res: any, next: any) => {
    if (req.user.role === 'admin' || req.user.org_role === 'owner' || req.user.org_role === 'moderator') {
      return next();
    }
    return res.status(403).json({ error: "Acesso negado. Requer privilégios de administrador." });
  };

  // Middleware para verificar se o usuário é administrador global
  const isAdmin = (req: any, res: any, next: any) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: "Acesso negado" });
    next();
  };

  // Rotas de Autenticação
  app.post("/api/auth/register", (req, res) => {
    const { name, email, password } = req.body;
    try {
      const hashedPassword = bcrypt.hashSync(password, 10);
      const result = db.prepare("INSERT INTO users (name, email, password) VALUES (?, ?, ?)").run(name, email, hashedPassword);
      res.json({ id: result.lastInsertRowid });
    } catch (error) {
      res.status(400).json({ error: "E-mail já cadastrado" });
    }
  });

  // --- Forgot Password Routes ---
  app.post("/api/auth/forgot-password", (req, res) => {
    const { email } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    
    if (!user) {
      // Por segurança, não revelamos se o e-mail existe
      return res.json({ success: true, message: "Se o e-mail existir, um link de recuperação será enviado." });
    }

    const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    const expiresAt = new Date(Date.now() + 3600000).toISOString(); // 1 hora

    db.prepare("INSERT INTO password_reset_tokens (email, token, expires_at) VALUES (?, ?, ?)").run(email, token, expiresAt);

    // Simulação de envio de e-mail
    console.log(`[EMAIL SIMULATION] Para: ${email}`);
    console.log(`[EMAIL SIMULATION] Link de recuperação: ${process.env.APP_URL || 'http://localhost:3000'}/reset-password?token=${token}&email=${email}`);

    res.json({ success: true, message: "E-mail de recuperação enviado com sucesso!" });
  });

  app.post("/api/auth/reset-password", (req, res) => {
    const { email, token, newPassword } = req.body;
    
    const resetRequest: any = db.prepare("SELECT * FROM password_reset_tokens WHERE email = ? AND token = ?").get(email, token);
    
    if (!resetRequest) {
      return res.status(400).json({ error: "Token inválido ou expirado." });
    }

    if (new Date(resetRequest.expires_at) < new Date()) {
      db.prepare("DELETE FROM password_reset_tokens WHERE email = ? AND token = ?").run(email, token);
      return res.status(400).json({ error: "Token expirado." });
    }

    const hashedPassword = bcrypt.hashSync(newPassword, 10);
    db.prepare("UPDATE users SET password = ? WHERE email = ?").run(hashedPassword, email);
    db.prepare("DELETE FROM password_reset_tokens WHERE email = ?").run(email);

    res.json({ success: true, message: "Senha alterada com sucesso!" });
  });

  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;
    const user: any = db.prepare(`
      SELECT u.*, o.name as organization_name, om.role as org_role
      FROM users u 
      LEFT JOIN organizations o ON u.organization_id = o.id 
      LEFT JOIN organization_members om ON u.id = om.user_id AND u.organization_id = om.organization_id
      WHERE u.email = ?
    `).get(email);

    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: "Credenciais inválidas" });
    }

    // Admin global sempre tem cargo de dono em qualquer organização que acessar
    if (user.role === 'admin') {
      user.org_role = 'owner';
    }

    const token = jwt.sign({ 
      id: user.id
    }, JWT_SECRET);
    res.json({ 
      token, 
      user: { 
        id: user.id, 
        name: user.name, 
        email: user.email, 
        role: user.role, 
        org_role: user.org_role,
        avatar_url: user.avatar_url,
        whatsapp_number: user.whatsapp_number,
        whatsapp_notifications: !!user.whatsapp_notifications,
        email_notifications: !!user.email_notifications,
        organization_id: user.organization_id,
        organization_name: user.organization_name
      } 
    });
  });

  // Rotas de Perfil
  app.get("/api/profile", authenticateToken, (req: any, res) => {
    const user: any = db.prepare(`
      SELECT u.id, u.name, u.email, u.role, u.organization_id, u.avatar_url, u.whatsapp_number, u.whatsapp_notifications, u.email_notifications, u.google_calendar_connected, o.name as organization_name, om.role as org_role
      FROM users u 
      LEFT JOIN organizations o ON u.organization_id = o.id 
      LEFT JOIN organization_members om ON u.id = om.user_id AND u.organization_id = om.organization_id
      WHERE u.id = ?
    `).get(req.user.id);
    res.json({
      ...user,
      whatsapp_notifications: !!user.whatsapp_notifications,
      email_notifications: !!user.email_notifications,
      google_calendar_connected: !!user.google_calendar_connected
    });
  });

  app.put("/api/profile", authenticateToken, (req: any, res) => {
    const { name, email, password, organization_id, avatar_url, google_calendar_connected, google_calendar_id, email_notifications, whatsapp_notifications, whatsapp_number } = req.body;
    try {
      if (password) {
        const hashedPassword = bcrypt.hashSync(password, 10);
        db.prepare("UPDATE users SET name = ?, email = ?, password = ? WHERE id = ?").run(name || req.user.name, email || req.user.email, hashedPassword, req.user.id);
      } else if (name || email) {
        db.prepare("UPDATE users SET name = ?, email = ? WHERE id = ?").run(name || req.user.name, email || req.user.email, req.user.id);
      }

      if (req.body.hasOwnProperty('avatar_url')) {
        db.prepare("UPDATE users SET avatar_url = ? WHERE id = ?").run(avatar_url, req.user.id);
      }

      if (req.body.hasOwnProperty('whatsapp_number')) {
        db.prepare("UPDATE users SET whatsapp_number = ? WHERE id = ?").run(whatsapp_number, req.user.id);
      }

      // Se organization_id for passado (mesmo que null), atualiza
      if (req.body.hasOwnProperty('organization_id')) {
        db.prepare("UPDATE users SET organization_id = ? WHERE id = ?").run(organization_id, req.user.id);
        
        if (organization_id) {
          // Se estiver entrando em uma organização, garante que tem um cargo (padrão member se não existir)
          db.prepare("INSERT OR IGNORE INTO organization_members (user_id, organization_id, role) VALUES (?, ?, 'member')").run(req.user.id, organization_id);
        } else {
          // Se estiver saindo (null), remove da tabela de membros
          db.prepare("DELETE FROM organization_members WHERE user_id = ?").run(req.user.id);
        }
      }

      // Atualiza campos do Google Calendar
      if (req.body.hasOwnProperty('google_calendar_connected')) {
        db.prepare("UPDATE users SET google_calendar_connected = ? WHERE id = ?").run(google_calendar_connected, req.user.id);
      }
      if (req.body.hasOwnProperty('google_calendar_id')) {
        db.prepare("UPDATE users SET google_calendar_id = ? WHERE id = ?").run(google_calendar_id, req.user.id);
      }

      // Atualiza preferências de notificação
      if (req.body.hasOwnProperty('email_notifications')) {
        db.prepare("UPDATE users SET email_notifications = ? WHERE id = ?").run(email_notifications ? 1 : 0, req.user.id);
      }
      if (req.body.hasOwnProperty('whatsapp_notifications')) {
        db.prepare("UPDATE users SET whatsapp_notifications = ? WHERE id = ?").run(whatsapp_notifications ? 1 : 0, req.user.id);
      }

      res.json({ success: true });
    } catch (error) {
      res.status(400).json({ error: "Erro ao atualizar perfil" });
    }
  });

  app.get("/api/auth/me", authenticateToken, (req: any, res) => {
    res.json(req.user);
  });

  // Rotas de Organizações
  app.get("/api/organizations", authenticateToken, isAdmin, (req, res) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 100;
    const offset = (page - 1) * limit;
    const search = req.query.search as string;

    let whereSql = '';
    let params: any[] = [];

    if (search) {
      whereSql = `WHERE name LIKE ? OR code LIKE ? OR description LIKE ?`;
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam);
    }

    const countQuery = `SELECT COUNT(*) as total FROM organizations ${whereSql}`;
    const orgsQuery = `
      SELECT * FROM organizations 
      ${whereSql}
      ORDER BY name ASC
      LIMIT ? OFFSET ?
    `;

    try {
      const totalCount = db.prepare(countQuery).get(...params) as any;
      const orgs = db.prepare(orgsQuery).all(...params, limit, offset);

      res.json({
        data: orgs,
        total: totalCount.total,
        page,
        limit,
        totalPages: Math.ceil(totalCount.total / limit)
      });
    } catch (error) {
      console.error("Erro ao buscar organizações:", error);
      res.status(500).json({ error: "Falha ao buscar organizações" });
    }
  });

  app.get("/api/organizations/list", authenticateToken, (req: any, res) => {
    // Admin global vê todas as organizações
    if (req.user.role === 'admin') {
      const orgs = db.prepare("SELECT *, 'owner' as user_role FROM organizations").all();
      return res.json(orgs);
    }

    const orgs = db.prepare(`
      SELECT o.*, om.role as user_role
      FROM organizations o
      JOIN organization_members om ON o.id = om.organization_id
      WHERE om.user_id = ?
    `).all(req.user.id);
    res.json(orgs);
  });

  app.post("/api/organizations/switch", authenticateToken, (req: any, res) => {
    const { organization_id } = req.body;
    const member = db.prepare("SELECT * FROM organization_members WHERE user_id = ? AND organization_id = ?").get(req.user.id, organization_id);
    
    if (!member && req.user.role !== 'admin') {
      return res.status(403).json({ error: "Você não pertence a esta organização" });
    }

    db.prepare("UPDATE users SET organization_id = ? WHERE id = ?").run(organization_id, req.user.id);
    res.json({ success: true });
  });

  app.get("/api/organizations/my", authenticateToken, (req: any, res) => {
    if (!req.user.organization_id) return res.json(null);
    const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(req.user.organization_id);
    res.json(org);
  });

  app.post("/api/organizations", authenticateToken, (req: any, res) => {
    const { name, description, primary_color, logo_url, banner_url } = req.body;
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    try {
      const transaction = db.transaction(() => {
        const result = db.prepare("INSERT INTO organizations (name, code, description, owner_id, primary_color, logo_url, banner_url) VALUES (?, ?, ?, ?, ?, ?, ?)").run(
          name, 
          code, 
          description, 
          req.user.id,
          primary_color || '#ea580c',
          logo_url,
          banner_url
        );
        const orgId = result.lastInsertRowid;
        
        // Adiciona o criador como dono na tabela de membros (exceto se for admin global)
        if (req.user.role !== 'admin') {
          db.prepare("INSERT INTO organization_members (user_id, organization_id, role) VALUES (?, ?, ?)").run(req.user.id, orgId, 'owner');
        }
        
        // Define como organização ativa
        db.prepare("UPDATE users SET organization_id = ? WHERE id = ?").run(orgId, req.user.id);
        
        return { id: orgId, code };
      });

      const result = transaction();
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: "Erro ao criar organização" });
    }
  });

  app.put("/api/organizations/my", authenticateToken, (req: any, res) => {
    const { name, description, primary_color, logo_url, banner_url } = req.body;
    const orgId = req.user.organization_id;

    if (!orgId) return res.status(400).json({ error: "Usuário sem organização" });
    if (req.user.org_role !== 'owner' && req.user.role !== 'admin') {
      return res.status(403).json({ error: "Apenas o dono pode editar a organização" });
    }

    try {
      db.prepare("UPDATE organizations SET name = ?, description = ?, primary_color = ?, logo_url = ?, banner_url = ? WHERE id = ?").run(
        name,
        description,
        primary_color,
        logo_url,
        banner_url,
        orgId
      );
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Erro ao atualizar organização" });
    }
  });

  app.post("/api/organizations/join", authenticateToken, (req: any, res) => {
    if (req.user.role === 'admin') {
      return res.status(400).json({ error: "Administradores globais não podem entrar em organizações como membros. Use o painel de admin para acessar." });
    }
    const { code } = req.body;
    const org: any = db.prepare("SELECT * FROM organizations WHERE code = ?").get(code);
    
    if (!org) {
      return res.status(404).json({ error: "Código de organização inválido" });
    }

    try {
      const transaction = db.transaction(() => {
        // Se o usuário for o dono original da organização, restaura o cargo de dono
        const role = req.user.id === org.owner_id ? 'owner' : 'member';
        
        // Adiciona à tabela de membros
        db.prepare("INSERT OR REPLACE INTO organization_members (user_id, organization_id, role) VALUES (?, ?, ?)").run(req.user.id, org.id, role);
        
        // Define como ativa
        db.prepare("UPDATE users SET organization_id = ? WHERE id = ?").run(org.id, req.user.id);
      });
      transaction();
      res.json({ success: true, organization: org });
    } catch (e) {
      res.status(500).json({ error: "Erro ao entrar na organização" });
    }
  });

  app.get("/api/organizations/members", authenticateToken, (req: any, res) => {
    const orgId = req.user.organization_id;
    if (!orgId) return res.json({ data: [], total: 0 });
    
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 100;
    const offset = (page - 1) * limit;
    const search = req.query.search as string;

    let whereClauses = [`om.organization_id = ? AND u.role != 'admin'`];
    let params: any[] = [orgId];

    if (search) {
      whereClauses.push(`(u.name LIKE ? OR u.email LIKE ?)`);
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam);
    }

    const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

    const countQuery = `
      SELECT COUNT(*) as total 
      FROM users u 
      JOIN organization_members om ON u.id = om.user_id 
      ${whereSql}
    `;

    const membersQuery = `
      SELECT u.id, u.name, u.email, u.avatar_url, om.role as org_role 
      FROM users u 
      JOIN organization_members om ON u.id = om.user_id 
      ${whereSql}
      ORDER BY u.name ASC
      LIMIT ? OFFSET ?
    `;

    try {
      const totalCount = db.prepare(countQuery).get(...params) as any;
      const members = db.prepare(membersQuery).all(...params, limit, offset);

      res.json({
        data: members,
        total: totalCount.total,
        page,
        limit,
        totalPages: Math.ceil(totalCount.total / limit)
      });
    } catch (error) {
      console.error("Erro ao buscar membros:", error);
      res.status(500).json({ error: "Falha ao buscar membros" });
    }
  });

  app.put("/api/organizations/members/:userId/role", authenticateToken, (req: any, res) => {
    const orgId = req.user.organization_id;
    const { role } = req.body;
    
    // Apenas o admin global pode dar o cargo de dono (owner)
    if (role === 'owner' && req.user.role !== 'admin') {
      return res.status(403).json({ error: "Apenas o administrador global pode atribuir o cargo de dono." });
    }

    // Apenas dono, moderador ou admin global pode mudar cargos
    if (req.user.org_role !== 'owner' && req.user.org_role !== 'moderator' && req.user.role !== 'admin') {
      return res.status(403).json({ error: "Você não tem permissão para alterar cargos." });
    }

    // O cargo 'admin' é exclusivo para o perfil de administrador global
    if (role === 'admin') {
      return res.status(403).json({ error: "O cargo 'admin' é exclusivo para o administrador global do sistema." });
    }

    // Moderador não pode alterar cargo de dono ou de outros moderadores (só membros comuns)
    if (req.user.org_role === 'moderator' && req.user.role !== 'admin') {
      const target: any = db.prepare("SELECT role FROM organization_members WHERE user_id = ? AND organization_id = ?").get(req.params.userId, orgId);
      if (target && (target.role === 'owner' || target.role === 'moderator')) {
        return res.status(403).json({ error: "Moderadores só podem alterar cargos de membros comuns." });
      }
    }

    // Buscar o alvo para verificar restrições
    const targetMember: any = db.prepare("SELECT role FROM organization_members WHERE user_id = ? AND organization_id = ?").get(req.params.userId, orgId);
    if (!targetMember) return res.status(404).json({ error: "Membro não encontrado." });

    // Dono não pode ter seu cargo alterado por outros (exceto admin global)
    if (targetMember.role === 'owner' && req.user.role !== 'admin') {
      return res.status(403).json({ error: "O cargo de dono não pode ser alterado." });
    }

    db.prepare("UPDATE organization_members SET role = ? WHERE user_id = ? AND organization_id = ?").run(role, req.params.userId, orgId);
    
    // Atualiza também o cargo denormalizado na tabela users se for a organização atual do usuário
    db.prepare("UPDATE users SET org_role = ? WHERE id = ? AND organization_id = ?").run(role, req.params.userId, orgId);
    
    res.json({ success: true });
  });

  app.post("/api/organizations/transfer-ownership", authenticateToken, (req: any, res) => {
    const orgId = req.user.organization_id;
    const { newOwnerId } = req.body;

    if (req.user.org_role !== 'owner' && req.user.role !== 'admin') {
      return res.status(403).json({ error: "Apenas o dono pode transferir a propriedade" });
    }

    try {
      const transaction = db.transaction(() => {
        // Novo dono
        db.prepare("UPDATE organization_members SET role = 'owner' WHERE user_id = ? AND organization_id = ?").run(newOwnerId, orgId);
        db.prepare("UPDATE organizations SET owner_id = ? WHERE id = ?").run(newOwnerId, orgId);
        
        // Antigo dono vira admin ou moderador? Vamos deixar como admin por padrão após transferir
        db.prepare("UPDATE organization_members SET role = 'admin' WHERE user_id = ? AND organization_id = ?").run(req.user.id, orgId);
      });
      transaction();
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: "Erro ao transferir propriedade" });
    }
  });

  app.post("/api/organizations/leave", authenticateToken, (req: any, res) => {
    const orgId = req.user.organization_id;
    const { action, newOwnerId } = req.body; // 'delete', 'transfer' ou 'leave'

    try {
      if (action === 'delete') {
        if (req.user.org_role !== 'owner' && req.user.role !== 'admin') {
          return res.status(403).json({ error: "Apenas o dono pode excluir a organização" });
        }
        const transaction = db.transaction(() => {
          db.prepare("DELETE FROM reservations WHERE room_id IN (SELECT id FROM rooms WHERE organization_id = ?)").run(orgId);
          db.prepare("DELETE FROM rooms WHERE organization_id = ?").run(orgId);
          db.prepare("DELETE FROM resources WHERE organization_id = ?").run(orgId);
          db.prepare("DELETE FROM organization_members WHERE organization_id = ?").run(orgId);
          db.prepare("UPDATE users SET organization_id = NULL WHERE organization_id = ?").run(orgId);
          db.prepare("DELETE FROM organizations WHERE id = ?").run(orgId);
        });
        transaction();
        res.json({ success: true, message: "Organização excluída" });
      } else if (action === 'transfer') {
        if (req.user.org_role !== 'owner' && req.user.role !== 'admin') {
          return res.status(403).json({ error: "Apenas o dono pode transferir a propriedade" });
        }
        if (!newOwnerId) return res.status(400).json({ error: "Novo dono não especificado" });
        
        const transaction = db.transaction(() => {
          db.prepare("UPDATE organization_members SET role = 'owner' WHERE user_id = ? AND organization_id = ?").run(newOwnerId, orgId);
          db.prepare("UPDATE organizations SET owner_id = ? WHERE id = ?").run(newOwnerId, orgId);
          db.prepare("DELETE FROM organization_members WHERE user_id = ? AND organization_id = ?").run(req.user.id, orgId);
          db.prepare("UPDATE users SET organization_id = NULL WHERE id = ?").run(req.user.id);
        });
        transaction();
        res.json({ success: true, message: "Propriedade transferida e você saiu da organização" });
      } else if (action === 'leave') {
        // Se for o dono, não pode apenas sair
        if (req.user.org_role === 'owner' && req.user.role !== 'admin') {
          return res.status(400).json({ error: "O dono deve transferir a propriedade ou excluir a organização antes de sair." });
        }
        
        db.prepare("DELETE FROM organization_members WHERE user_id = ? AND organization_id = ?").run(req.user.id, orgId);
        db.prepare("UPDATE users SET organization_id = NULL WHERE id = ?").run(req.user.id);
        res.json({ success: true, message: "Você saiu da organização" });
      } else {
        res.status(400).json({ error: "Ação inválida" });
      }
    } catch (e) {
      res.status(500).json({ error: "Erro ao processar saída" });
    }
  });

  app.delete("/api/organizations/members/:userId", authenticateToken, (req: any, res) => {
    const orgId = req.user.organization_id;
    
    // Hierarquia de cargos
    const isOwner = req.user.org_role === 'owner';
    const isGlobalAdmin = req.user.role === 'admin';
    const isOrgModerator = req.user.org_role === 'moderator';

    // Apenas donos e moderadores (e admin global) podem expulsar membros
    if (!isOwner && !isGlobalAdmin && !isOrgModerator) {
      return res.status(403).json({ error: "Apenas o dono ou moderadores da organização podem expulsar membros." });
    }

    const targetMember: any = db.prepare("SELECT role FROM organization_members WHERE user_id = ? AND organization_id = ?").get(req.params.userId, orgId);
    if (!targetMember) return res.status(404).json({ error: "Membro não encontrado." });

    if (Number(req.params.userId) === req.user.id) {
      return res.status(400).json({ error: "Você não pode se remover por aqui. Use a opção de sair." });
    }

    const targetRole = targetMember.role;

    // Se não for Dono nem Admin Global, aplicamos as restrições de hierarquia
    if (!isOwner && !isGlobalAdmin) {
      // Moderador da organização pode remover membros
      if (isOrgModerator && (targetRole === 'owner' || targetRole === 'moderator')) {
        return res.status(403).json({ error: "Moderadores não podem remover o dono ou outros moderadores." });
      }
    }

    db.prepare("DELETE FROM organization_members WHERE user_id = ? AND organization_id = ?").run(req.params.userId, orgId);
    db.prepare("UPDATE users SET organization_id = NULL WHERE id = ? AND organization_id = ?").run(req.params.userId, orgId);
    res.json({ success: true });
  });

  // Rotas de Salas
  app.get("/api/rooms", authenticateToken, (req: any, res) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 100;
    const offset = (page - 1) * limit;
    const search = req.query.search as string;
    const type = req.query.type as string;
    const minCapacity = parseInt(req.query.minCapacity as string) || 0;
    const orgId = req.user.organization_id;

    let whereClauses = [];
    let params: any[] = [];

    if (req.user.role !== 'admin') {
      if (!orgId) return res.json({ data: [], total: 0, page, limit, totalPages: 0 });
      whereClauses.push(`organization_id = ?`);
      params.push(orgId);
    }

    if (search) {
      whereClauses.push(`(name LIKE ? OR location LIKE ? OR description LIKE ?)`);
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam);
    }

    if (type && type !== 'all') {
      whereClauses.push(`type = ?`);
      params.push(type);
    }

    if (minCapacity > 0) {
      whereClauses.push(`capacity >= ?`);
      params.push(minCapacity);
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countQuery = `SELECT COUNT(*) as total FROM rooms ${whereSql}`;
    const roomsQuery = `
      SELECT * FROM rooms 
      ${whereSql}
      ORDER BY name ASC
      LIMIT ? OFFSET ?
    `;

    try {
      const totalCount = db.prepare(countQuery).get(...params) as any;
      const rooms = db.prepare(roomsQuery).all(...params, limit, offset);

      res.json({
        data: rooms,
        total: totalCount.total,
        page,
        limit,
        totalPages: Math.ceil(totalCount.total / limit)
      });
    } catch (error) {
      console.error("Erro ao buscar salas:", error);
      res.status(500).json({ error: "Falha ao buscar salas" });
    }
  });

  app.post("/api/rooms", authenticateToken, isOrgAdmin, (req: any, res) => {
    const { name, capacity, location, description, image_url, google_meet_url, type, resource_ids } = req.body;
    const orgId = req.user.organization_id;
    if (!orgId) return res.status(400).json({ error: "Usuário sem organização" });
    
    try {
      const transaction = db.transaction(() => {
        const result = db.prepare("INSERT INTO rooms (name, capacity, location, description, image_url, google_meet_url, type, organization_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(
          name, 
          capacity || 0, 
          location || '', 
          description, 
          image_url, 
          google_meet_url, 
          type || 'physical', 
          orgId
        );
        const roomId = result.lastInsertRowid;

        // If resource_ids is provided, update resources
        if (Array.isArray(resource_ids) && resource_ids.length > 0) {
          const placeholders = resource_ids.map(() => '?').join(',');
          db.prepare(`UPDATE resources SET fixed_room_id = ? WHERE id IN (${placeholders}) AND organization_id = ?`).run(roomId, ...resource_ids, orgId);
        }

        return roomId;
      });

      const roomId = transaction();
      broadcast({ type: "data_change", section: "rooms" });
      broadcast({ type: "data_change", section: "resources" });
      res.json({ id: roomId });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Erro ao adicionar sala" });
    }
  });

  app.put("/api/rooms/:id", authenticateToken, isOrgAdmin, (req: any, res) => {
    const { name, capacity, location, description, image_url, google_meet_url, type, resource_ids } = req.body;
    const orgId = req.user.organization_id;
    const roomId = req.params.id;

    try {
      const transaction = db.transaction(() => {
        // Update room details
        db.prepare("UPDATE rooms SET name = ?, capacity = ?, location = ?, description = ?, image_url = ?, google_meet_url = ?, type = ? WHERE id = ? AND organization_id = ?").run(
          name, 
          capacity || 0, 
          location || '', 
          description, 
          image_url, 
          google_meet_url, 
          type || 'physical', 
          roomId, 
          orgId
        );

        // If resource_ids is provided, update resources
        if (Array.isArray(resource_ids)) {
          // 1. Remove this room from all resources that currently have it as fixed
          db.prepare("UPDATE resources SET fixed_room_id = NULL WHERE fixed_room_id = ? AND organization_id = ?").run(roomId, orgId);
          
          // 2. Set this room as fixed for the new list of resources
          if (resource_ids.length > 0) {
            const placeholders = resource_ids.map(() => '?').join(',');
            db.prepare(`UPDATE resources SET fixed_room_id = ? WHERE id IN (${placeholders}) AND organization_id = ?`).run(roomId, ...resource_ids, orgId);
          }
        }
      });

      transaction();
      broadcast({ type: "data_change", section: "rooms" });
      broadcast({ type: "data_change", section: "resources" });
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Erro ao atualizar sala" });
    }
  });

  app.delete("/api/rooms/:id", authenticateToken, isOrgAdmin, (req: any, res) => {
    const roomId = Number(req.params.id);
    const orgId = req.user.organization_id;
    try {
      const transaction = db.transaction(() => {
        db.prepare("DELETE FROM reservations WHERE room_id = ?").run(roomId);
        const roomDelete = db.prepare("DELETE FROM rooms WHERE id = ? AND organization_id = ?").run(roomId, orgId);
        if (roomDelete.changes === 0) throw new Error("Sala não encontrada ou não pertence à sua organização");
      });
      transaction();
      broadcast({ type: "data_change", section: "rooms" });
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Falha ao excluir sala" });
    }
  });

  // Rotas de Recursos
  app.get("/api/resources", authenticateToken, (req: any, res) => {
    const orgId = req.user.organization_id;
    if (!orgId) return res.json({ data: [], total: 0 });
    
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 100;
    const offset = (page - 1) * limit;
    const search = req.query.search as string;
    const clientNow = req.query.now as string;

    let whereClauses = [`r.organization_id = ?`];
    let params: any[] = [orgId];

    if (search) {
      whereClauses.push(`(r.name LIKE ? OR r.description LIKE ?)`);
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam);
    }

    const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

    const countQuery = `
      SELECT COUNT(*) as total 
      FROM resources r 
      ${whereSql}
    `;

    const nowSql = clientNow ? 'datetime(?)' : "datetime('now')";
    const resourcesQuery = `
      SELECT r.*, rm.name as fixed_room_name, u.name as owner_name, u.email as owner_email,
      (
        EXISTS (
          SELECT 1 FROM reservation_resources rr 
          JOIN reservations res ON rr.reservation_id = res.id 
          WHERE rr.resource_id = r.id 
          AND datetime(res.start_time) <= ${nowSql} 
          AND datetime(res.end_time) > ${nowSql}
        ) OR (
          r.fixed_room_id IS NOT NULL AND EXISTS (
            SELECT 1 FROM reservations res
            WHERE res.room_id = r.fixed_room_id
            AND datetime(res.start_time) <= ${nowSql} 
            AND datetime(res.end_time) > ${nowSql}
          )
        )
      ) as is_automatically_occupied
      FROM resources r 
      LEFT JOIN rooms rm ON r.fixed_room_id = rm.id 
      LEFT JOIN users u ON r.owner_id = u.id
      ${whereSql}
      ORDER BY r.name ASC
      LIMIT ? OFFSET ?
    `;

    try {
      const totalCount = db.prepare(countQuery).get(...params) as any;
      
      const queryParams: any[] = [];
      if (clientNow) {
        // We have 4 occurrences of ${nowSql} which resolves to datetime(?)
        queryParams.push(clientNow, clientNow, clientNow, clientNow);
      }
      queryParams.push(...params);
      queryParams.push(limit, offset);

      const resources = db.prepare(resourcesQuery).all(...queryParams) as any[];

      // Combine manual status with automatic occupancy
      const processedResources = resources.map(r => ({
        ...r,
        // Resource is "in use" if:
        // 1. Manually marked as 'occupied'
        // 2. OR it's explicitly selected in a current reservation
        // 3. OR it's a room resource and its room is currently reserved
        is_in_use: r.status === 'occupied' || !!r.is_automatically_occupied
      }));

      console.log(`[Resources] Found ${processedResources.length} resources. Occupied count: ${processedResources.filter(r => r.is_in_use).length}`);

      res.json({
        data: processedResources,
        total: totalCount.total,
        page,
        limit,
        totalPages: Math.ceil(totalCount.total / limit)
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/resources", authenticateToken, isOrgAdmin, (req: any, res) => {
    const { name, description, icon, quantity, fixed_room_id, owner_id, is_room_resource, status } = req.body;
    const orgId = req.user.organization_id;
    if (!orgId) return res.status(400).json({ error: "Usuário sem organização" });

    const qty = parseInt(quantity as any) || 1;
    
    try {
      const transaction = db.transaction(() => {
        if (qty > 1) {
          const stmt = db.prepare("INSERT INTO resources (name, description, icon, organization_id, quantity, fixed_room_id, owner_id, is_room_resource, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
          for (let i = 1; i <= qty; i++) {
            stmt.run(
              `${name} #${i}`, 
              description, 
              icon || 'Box', 
              orgId, 
              1, // Individual items always have quantity 1
              fixed_room_id || null,
              owner_id || null,
              is_room_resource !== undefined ? (is_room_resource ? 1 : 0) : 1,
              status || 'available'
            );
          }
        } else {
          db.prepare("INSERT INTO resources (name, description, icon, organization_id, quantity, fixed_room_id, owner_id, is_room_resource, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
            name, 
            description, 
            icon || 'Box', 
            orgId, 
            1, 
            fixed_room_id || null,
            owner_id || null,
            is_room_resource !== undefined ? (is_room_resource ? 1 : 0) : 1,
            status || 'available'
          );
        }
      });
      transaction();
      broadcast({ type: "data_change", section: "resources" });
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Erro ao adicionar recurso" });
    }
  });

  app.put("/api/resources/:id", authenticateToken, isOrgAdmin, (req: any, res) => {
    const { name, description, icon, quantity, fixed_room_id, owner_id, is_room_resource, status } = req.body;
    const resId = req.params.id;
    const orgId = req.user.organization_id;
    
    try {
      const result = db.prepare(`
        UPDATE resources 
        SET name = ?, description = ?, icon = ?, quantity = ?, fixed_room_id = ?, owner_id = ?, is_room_resource = ?, status = ? 
        WHERE id = ? AND organization_id = ?
      `).run(
        name, 
        description, 
        icon, 
        quantity, 
        fixed_room_id || null, 
        owner_id || null,
        is_room_resource !== undefined ? (is_room_resource ? 1 : 0) : 1,
        status || 'available',
        resId, 
        orgId
      );
      
      if (result.changes === 0) return res.status(404).json({ error: "Recurso não encontrado" });
      broadcast({ type: "data_change", section: "resources" });
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Erro ao atualizar recurso" });
    }
  });

  // Rota rápida para atualizar apenas o status do recurso
  app.patch("/api/resources/:id/status", authenticateToken, (req: any, res) => {
    const { status } = req.body;
    const resId = req.params.id;
    const orgId = req.user.organization_id;

    if (!orgId) return res.status(403).json({ error: "Usuário sem organização" });

    if (!['available', 'occupied', 'unavailable'].includes(status)) {
      return res.status(400).json({ error: "Status inválido" });
    }

    try {
      const result = db.prepare(`
        UPDATE resources SET status = ? WHERE id = ? AND organization_id = ?
      `).run(status, resId, orgId);

      if (result.changes === 0) return res.status(404).json({ error: "Recurso não encontrado" });
      broadcast({ type: "data_change", section: "resources" });
      res.json({ success: true });
    } catch (err: any) {
      console.error("Erro ao atualizar status do recurso:", err);
      res.status(500).json({ error: "Erro ao atualizar status", details: err.message });
    }
  });

  app.get("/api/resources/:id/history", authenticateToken, (req: any, res) => {
    const resId = req.params.id;
    const orgId = req.user.organization_id;
    
    const resource = db.prepare("SELECT * FROM resources WHERE id = ? AND organization_id = ?").get(resId, orgId);
    if (!resource) return res.status(404).json({ error: "Recurso não encontrado" });

    const history = db.prepare(`
      SELECT r.start_time, r.end_time, r.title, u.name as user_name, rm.name as room_name
      FROM reservations r
      JOIN reservation_resources rr ON r.id = rr.reservation_id
      JOIN users u ON r.user_id = u.id
      JOIN rooms rm ON r.room_id = rm.id
      WHERE rr.resource_id = ?
      ORDER BY r.start_time DESC
    `).all(resId);

    res.json(history);
  });

  app.delete("/api/resources/:id", authenticateToken, isOrgAdmin, (req: any, res) => {
    const resId = Number(req.params.id);
    const orgId = req.user.organization_id;
    try {
      const result = db.prepare("DELETE FROM resources WHERE id = ? AND organization_id = ?").run(resId, orgId);
      if (result.changes === 0) return res.status(404).json({ error: "Recurso não encontrado" });
      broadcast({ type: "data_change", section: "resources" });
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: "Falha ao excluir recurso" });
    }
  });

  // Rotas de Reservas
  app.get("/api/reservations", authenticateToken, (req: any, res) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 100;
    const offset = (page - 1) * limit;
    const search = req.query.search as string;
    const orgId = req.query.orgId as string;
    const date = req.query.date as string;

    let whereClauses = [];
    let params: any[] = [];

    if (req.user.role !== 'admin') {
      whereClauses.push(`rm.organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = ?)`);
      params.push(req.user.id);
    }

    if (orgId && orgId !== 'all') {
      whereClauses.push(`rm.organization_id = ?`);
      params.push(orgId);
    }

    if (date) {
      whereClauses.push(`date(r.start_time) = date(?)`);
      params.push(date);
    }

    if (search) {
      whereClauses.push(`(r.title LIKE ? OR rm.name LIKE ? OR u.name LIKE ?)`);
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam);
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countQuery = `
      SELECT COUNT(*) as total 
      FROM reservations r
      LEFT JOIN rooms rm ON r.room_id = rm.id
      LEFT JOIN users u ON r.user_id = u.id
      ${whereSql}
    `;

    const reservationsQuery = `
      SELECT r.*, u.name as user_name, u.avatar_url as user_avatar_url, rm.name as room_name, o.name as organization_name, o.id as organization_id
      FROM reservations r
      LEFT JOIN users u ON r.user_id = u.id
      LEFT JOIN rooms rm ON r.room_id = rm.id
      LEFT JOIN organizations o ON rm.organization_id = o.id
      ${whereSql}
      ORDER BY r.start_time DESC
      LIMIT ? OFFSET ?
    `;

    const totalCount = db.prepare(countQuery).get(...params) as any;
    const reservations = db.prepare(reservationsQuery).all(...params, limit, offset) as any[];
    
    if (reservations.length === 0) {
      return res.json(req.query.page || req.query.limit ? { data: [], total: 0, page, limit, totalPages: 0 } : []);
    }

    const reservationIds = reservations.map(r => r.id);
    const placeholders = reservationIds.map(() => '?').join(',');

    // Busca todos os recursos para estas reservas de uma vez
    const allResources = db.prepare(`
      SELECT rr.reservation_id, r.* 
      FROM resources r
      JOIN reservation_resources rr ON r.id = rr.resource_id
      WHERE rr.reservation_id IN (${placeholders})
    `).all(...reservationIds) as any[];

    // Busca todos os participantes para estas reservas de uma vez
    const allParticipants = db.prepare(`
      SELECT rp.reservation_id, u.id, u.name, u.email, u.avatar_url 
      FROM users u
      JOIN reservation_participants rp ON u.id = rp.user_id
      WHERE rp.reservation_id IN (${placeholders})
    `).all(...reservationIds) as any[];

    // Mapeia os detalhes para as reservas em memória
    const reservationsWithDetails = reservations.map((resv: any) => {
      return { 
        ...resv, 
        resources: allResources.filter(r => r.reservation_id === resv.id),
        participants: allParticipants.filter(p => p.reservation_id === resv.id)
      };
    });

    if (req.query.page || req.query.limit) {
      res.json({
        data: reservationsWithDetails,
        total: totalCount.total,
        page,
        limit,
        totalPages: Math.ceil(totalCount.total / limit)
      });
    } else {
      res.json(reservationsWithDetails);
    }
  });

  app.post("/api/reservations", authenticateToken, (req: any, res) => {
    const { room_id, start_time, end_time, title, description, resource_ids, participant_ids, invite_all, reminder_minutes, guest_names } = req.body;
    const user_id = req.user.id;
    const orgId = req.user.organization_id;

    // Gera um código de acesso aleatório de 6 caracteres
    const accessCode = Math.random().toString(36).substring(2, 8).toUpperCase();

    // Verifica conflitos de horário na sala
    const conflict = db.prepare(`
      SELECT * FROM reservations 
      WHERE room_id = ? 
      AND start_time < ? 
      AND end_time > ?
    `).get(room_id, end_time, start_time);

    if (conflict) {
      return res.status(400).json({ error: "A sala já está reservada para este horário" });
    }

    // Verifica conflitos de recursos considerando a quantidade disponível
    if (resource_ids && resource_ids.length > 0) {
      for (const resId of resource_ids) {
        const resUsage: any = db.prepare(`
          SELECT COUNT(*) as count FROM reservation_resources rr
          JOIN reservations r ON rr.reservation_id = r.id
          WHERE rr.resource_id = ?
          AND r.start_time < ? 
          AND r.end_time > ?
        `).get(resId, end_time, start_time);

        const resource: any = db.prepare("SELECT name, quantity FROM resources WHERE id = ?").get(resId);
        const quantity = resource?.quantity || 1;

        if (resUsage.count >= quantity) {
          return res.status(400).json({ error: `O recurso "${resource?.name || resId}" já atingiu o limite de uso para este horário` });
        }
      }
    }

    // Determina os IDs dos participantes
    let finalParticipantIds: number[] = [];
    const room: any = db.prepare("SELECT name, organization_id FROM rooms WHERE id = ?").get(room_id);
    const targetOrgId = orgId || room?.organization_id;

    if (invite_all && targetOrgId) {
      const members = db.prepare("SELECT user_id FROM organization_members WHERE organization_id = ?").all(targetOrgId);
      finalParticipantIds = members.map((m: any) => m.user_id).filter(id => id !== user_id);
    } else if (participant_ids && Array.isArray(participant_ids)) {
      finalParticipantIds = participant_ids.filter(id => id !== user_id);
    }

    // Executa a reserva e associação de recursos/participantes em uma transação
    const transaction = db.transaction(() => {
      const result = db.prepare("INSERT INTO reservations (user_id, room_id, start_time, end_time, title, description, reminder_minutes, access_code) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(
        user_id, room_id, start_time, end_time, title, description, reminder_minutes || 0, accessCode
      );
      const reservationId = result.lastInsertRowid;

      if (resource_ids && resource_ids.length > 0) {
        const insertResource = db.prepare("INSERT INTO reservation_resources (reservation_id, resource_id) VALUES (?, ?)");
        for (const resId of resource_ids) {
          insertResource.run(reservationId, resId);
        }
      }

      if (finalParticipantIds.length > 0) {
        const insertParticipant = db.prepare("INSERT INTO reservation_participants (reservation_id, user_id) VALUES (?, ?)");
        for (const pId of finalParticipantIds) {
          insertParticipant.run(reservationId, pId);
        }
      }

      // Adiciona convidados externos
      if (guest_names && Array.isArray(guest_names)) {
        const insertGuest = db.prepare("INSERT INTO reservation_guests (reservation_id, name) VALUES (?, ?)");
        for (const gName of guest_names) {
          if (gName.trim()) {
            insertGuest.run(reservationId, gName.trim());
          }
        }
      }

      return { reservationId, finalParticipantIds, room, accessCode };
    });

    try {
      const { reservationId, finalParticipantIds, room, accessCode } = transaction();
      broadcast({ type: "data_change", section: "reservations" });
      broadcast({ type: "data_change", section: "resources" });
      
      // Notifica o usuário sobre a reserva concluída
      sendNotification(user_id, "Reserva Confirmada", `Sua reserva para "${title}" na ${room?.name || 'sala'} foi criada com sucesso.`, 'success');
      
      // Notifica os participantes convidados
      for (const pId of finalParticipantIds) {
        sendNotification(pId, "Convite de Reunião", `${req.user.name} convidou você para a reunião "${title}" na ${room?.name || 'sala'}.`, 'info');
      }

      // Notifica os responsáveis pelos recursos
      if (resource_ids && resource_ids.length > 0) {
        for (const resId of resource_ids) {
          const resource: any = db.prepare(`
            SELECT r.name, r.owner_id 
            FROM resources r
            WHERE r.id = ? AND r.owner_id IS NOT NULL
          `).get(resId);
          
          if (resource && resource.owner_id) {
            const formattedDate = new Date(start_time).toLocaleString('pt-BR');
            sendNotification(
              resource.owner_id,
              "Recurso Encomendado",
              `O recurso "${resource.name}" sob sua responsabilidade foi reservado para a reunião "${title}" em ${formattedDate}.`,
              "info"
            );
          }
        }
      }

      res.json({ id: reservationId, access_code: accessCode });
    } catch (error) {
      console.error("Erro ao criar reserva:", error);
      res.status(500).json({ error: "Falha ao criar reserva" });
    }
  });

  app.put("/api/reservations/:id", authenticateToken, (req: any, res) => {
    const { room_id, start_time, end_time, title, description, resource_ids, participant_ids, invite_all, reminder_minutes } = req.body;
    const { id } = req.params;
    const userId = req.user.id;

    try {
      const reservation = db.prepare("SELECT * FROM reservations WHERE id = ?").get(id) as any;
      if (!reservation) return res.status(404).json({ message: "Reserva não encontrada" });
      
      // Apenas o dono ou admin pode alterar a reserva
      if (reservation.user_id !== userId && req.user.role !== 'admin') {
        return res.status(403).json({ message: "Sem permissão" });
      }

      // Verifica conflitos de horário na sala (excluindo a própria reserva)
      const conflict = db.prepare(`
        SELECT * FROM reservations 
        WHERE room_id = ? 
        AND id != ?
        AND start_time < ? 
        AND end_time > ?
      `).get(room_id, id, end_time, start_time);

      if (conflict) {
        return res.status(400).json({ error: "A sala já está reservada para este horário" });
      }

      // Busca os participantes atuais antes de atualizar
      const oldParticipants = db.prepare("SELECT user_id FROM reservation_participants WHERE reservation_id = ?").all(id) as any[];
      const oldParticipantIds = oldParticipants.map(p => p.user_id);

      // Determina os novos IDs dos participantes
      let finalParticipantIds: number[] = [];
      const orgId = req.user.organization_id;
      const room: any = db.prepare("SELECT name, organization_id FROM rooms WHERE id = ?").get(room_id);
      const targetOrgId = orgId || room?.organization_id;

      if (invite_all && targetOrgId) {
        const members = db.prepare("SELECT user_id FROM organization_members WHERE organization_id = ?").all(targetOrgId);
        finalParticipantIds = members.map((m: any) => m.user_id).filter(id => id !== userId);
      } else if (participant_ids && Array.isArray(participant_ids)) {
        finalParticipantIds = participant_ids.filter(id => id !== userId);
      }

      const transaction = db.transaction(() => {
        db.prepare(`
          UPDATE reservations 
          SET room_id = ?, start_time = ?, end_time = ?, title = ?, description = ?, reminder_minutes = ?, notification_sent = 0 
          WHERE id = ?
        `).run(room_id, start_time, end_time, title, description, reminder_minutes || 0, id);

        // Atualiza recursos
        db.prepare("DELETE FROM reservation_resources WHERE reservation_id = ?").run(id);
        if (resource_ids && resource_ids.length > 0) {
          const insertResource = db.prepare("INSERT INTO reservation_resources (reservation_id, resource_id) VALUES (?, ?)");
          for (const resId of resource_ids) {
            insertResource.run(id, resId);
          }
        }

        // Atualiza participantes
        db.prepare("DELETE FROM reservation_participants WHERE reservation_id = ?").run(id);
        if (finalParticipantIds.length > 0) {
          const insertParticipant = db.prepare("INSERT INTO reservation_participants (reservation_id, user_id) VALUES (?, ?)");
          for (const pId of finalParticipantIds) {
            insertParticipant.run(id, pId);
          }
        }

        return { finalParticipantIds, room };
      });

      const { finalParticipantIds: newParticipantIds, room: targetRoom } = transaction();
      broadcast({ type: "data_change", section: "reservations" });
      broadcast({ type: "data_change", section: "resources" });

      // Notifica o dono sobre a alteração
      sendNotification(userId, "Reserva Alterada", `Sua reserva "${title}" foi atualizada com sucesso.`, 'success');

      // Notifica todos os participantes (novos e antigos)
      const allNotifiedIds = new Set([...newParticipantIds, ...oldParticipantIds]);
      for (const pId of allNotifiedIds) {
        if (pId !== userId) {
          sendNotification(pId, "Reunião Alterada", `A reunião "${title}" na ${targetRoom?.name || 'sala'} teve seu horário ou detalhes alterados.`, 'info');
        }
      }

      res.json({ success: true });
    } catch (err: any) {
      console.error("Erro ao atualizar reserva:", err);
      res.status(500).json({ message: err.message });
    }
  });

  app.patch("/api/reservations/:id", authenticateToken, (req: any, res) => {
    const { reminder_minutes } = req.body;
    const { id } = req.params;
    const userId = req.user.id;

    try {
      const reservation = db.prepare("SELECT * FROM reservations WHERE id = ?").get(id) as any;
      if (!reservation) return res.status(404).json({ message: "Reserva não encontrada" });
      
      // Apenas o dono ou admin pode alterar o lembrete
      if (reservation.user_id !== userId && req.user.role !== 'admin') {
        return res.status(403).json({ message: "Sem permissão" });
      }

      db.prepare("UPDATE reservations SET reminder_minutes = ?, notification_sent = 0 WHERE id = ?").run(reminder_minutes, id);
      res.json({ message: "Lembrete atualizado" });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete("/api/reservations/:id", authenticateToken, (req: any, res) => {
    const resId = req.params.id;
    const userId = req.user.id;
    console.log(`[DELETE] Tentativa de exclusão da reserva ${resId} pelo usuário ${userId} (cargo: ${req.user.role})`);
    
    const reservation: any = db.prepare("SELECT * FROM reservations WHERE id = ?").get(resId);
    if (!reservation) {
      console.log(`[DELETE] Reserva ${resId} não encontrada`);
      return res.status(404).json({ error: "Reserva não encontrada" });
    }

    console.log(`[DELETE] Reserva encontrada:`, reservation);

    const isOwner = Number(reservation.user_id) === Number(userId);
    const isAdmin = req.user.role === 'admin';

    // Apenas o dono ou admin pode excluir
    if (!isAdmin && !isOwner) {
      console.log(`[DELETE] Tentativa não autorizada. Dono: ${reservation.user_id}, Requisitante: ${userId}`);
      return res.status(403).json({ error: "Não autorizado" });
    }

    try {
      // Busca os participantes antes de deletar
      const participants = db.prepare("SELECT user_id FROM reservation_participants WHERE reservation_id = ?").all(resId) as any[];
      
      db.prepare("DELETE FROM reservations WHERE id = ?").run(resId);
      console.log(`[DELETE] Reserva ${resId} excluída com sucesso`);
      broadcast({ type: "data_change", section: "reservations" });
      broadcast({ type: "data_change", section: "resources" });

      // Notifica o dono sobre o cancelamento
      sendNotification(reservation.user_id, "Reserva Cancelada", `Sua reserva "${reservation.title}" foi cancelada.`, 'warning');

      // Notifica os participantes sobre o cancelamento
      for (const p of participants) {
        if (p.user_id !== reservation.user_id) {
          sendNotification(p.user_id, "Reunião Cancelada", `A reunião "${reservation.title}" foi cancelada pelo organizador.`, 'warning');
        }
      }

      res.json({ success: true });
    } catch (err: any) {
      console.error(`[DELETE] Erro ao excluir reserva ${resId}:`, err);
      res.status(500).json({ error: "Falha ao excluir reserva" });
    }
  });

  // Rotas de Notificações
  app.get("/api/notifications", authenticateToken, (req: any, res) => {
    const userId = req.user.id;
    const notifications = db.prepare(`
      SELECT * FROM system_notifications 
      WHERE user_id = ? OR user_id IS NULL 
      ORDER BY created_at DESC 
      LIMIT 50
    `).all(userId);
    res.json(notifications);
  });

  app.post("/api/notifications/read-all", authenticateToken, (req: any, res) => {
    const userId = req.user.id;
    db.prepare("UPDATE system_notifications SET is_read = 1 WHERE user_id = ? OR user_id IS NULL").run(userId);
    res.json({ success: true });
  });

  app.post("/api/notifications/:id/read", authenticateToken, (req: any, res) => {
    const userId = req.user.id;
    const notifId = req.params.id;
    db.prepare("UPDATE system_notifications SET is_read = 1 WHERE id = ? AND (user_id = ? OR user_id IS NULL)").run(notifId, userId);
    res.json({ success: true });
  });

  app.delete("/api/notifications/:id", authenticateToken, (req: any, res) => {
    const userId = req.user.id;
    const notifId = req.params.id;
    db.prepare("DELETE FROM system_notifications WHERE id = ? AND (user_id = ? OR user_id IS NULL)").run(notifId, userId);
    res.json({ success: true });
  });

  app.post("/api/notifications/seed-samples", authenticateToken, (req: any, res) => {
    const userId = req.user.id;
    const samples = [
      { title: "Bem-vindo ao InsideManager", message: "Estamos felizes em ter você aqui! Explore as salas e comece a agendar suas reuniões.", type: "success" },
      { title: "Dica de Produtividade", message: "Você sabia que pode reservar equipamentos junto com a sala? Tente adicionar um projetor na sua próxima reserva.", type: "info" },
      { title: "Atualização do Sistema", message: "Novas funcionalidades de gerenciamento de organizações foram adicionadas.", type: "info" },
      { title: "Lembrete de Perfil", message: "Não esqueça de completar seu perfil para que outros membros possam te identificar melhor.", type: "warning" }
    ];

    for (const s of samples) {
      sendNotification(userId, s.title, s.message, s.type as any);
    }
    res.json({ success: true });
  });

  app.post("/api/admin/announce", authenticateToken, isAdmin, (req, res) => {
    const { title, message, type } = req.body;
    if (!title || !message) return res.status(400).json({ error: "Título e mensagem são obrigatórios" });
    
    sendNotification(null, title, message, type || 'info');
    res.json({ success: true });
  });

  // Gerenciamento de Usuários (Admin Global ou da Organização)
  app.get("/api/users", authenticateToken, isOrgAdmin, (req: any, res) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 100;
    const offset = (page - 1) * limit;
    const search = req.query.search as string;

    let whereClauses = [];
    let params: any[] = [];

    if (req.user.role === 'admin') {
      if (search) {
        whereClauses.push(`(name LIKE ? OR email LIKE ?)`);
        const searchParam = `%${search}%`;
        params.push(searchParam, searchParam);
      }
      
      const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
      const countQuery = `SELECT COUNT(*) as total FROM users ${whereSql}`;
      const usersQuery = `
        SELECT id, name, email, role, avatar_url 
        FROM users 
        ${whereSql}
        ORDER BY name ASC
        LIMIT ? OFFSET ?
      `;

      try {
        const totalCount = db.prepare(countQuery).get(...params) as any;
        const users = db.prepare(usersQuery).all(...params, limit, offset);
        return res.json({
          data: users,
          total: totalCount.total,
          page,
          limit,
          totalPages: Math.ceil(totalCount.total / limit)
        });
      } catch (error) {
        console.error("Erro ao buscar usuários (admin):", error);
        return res.status(500).json({ error: "Falha ao buscar usuários" });
      }
    }
    
    // Se for admin de organização, retorna apenas membros da organização
    whereClauses.push(`om.organization_id = ?`);
    params.push(req.user.organization_id);

    if (search) {
      whereClauses.push(`(u.name LIKE ? OR u.email LIKE ?)`);
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam);
    }

    const whereSql = `WHERE ${whereClauses.join(' AND ')}`;
    const countQuery = `
      SELECT COUNT(*) as total 
      FROM users u
      JOIN organization_members om ON u.id = om.user_id
      ${whereSql}
    `;
    const usersQuery = `
      SELECT u.id, u.name, u.email, u.role, u.avatar_url, om.role as org_role 
      FROM users u
      JOIN organization_members om ON u.id = om.user_id
      ${whereSql}
      ORDER BY u.name ASC
      LIMIT ? OFFSET ?
    `;

    try {
      const totalCount = db.prepare(countQuery).get(...params) as any;
      const users = db.prepare(usersQuery).all(...params, limit, offset);
      res.json({
        data: users,
        total: totalCount.total,
        page,
        limit,
        totalPages: Math.ceil(totalCount.total / limit)
      });
    } catch (error) {
      console.error("Erro ao buscar usuários (org):", error);
      res.status(500).json({ error: "Falha ao buscar usuários" });
    }
  });

  app.delete("/api/users/:id", authenticateToken, isOrgAdmin, (req: any, res) => {
    const userId = Number(req.params.id);
    const requester = req.user;

    console.log(`[ADMIN] Tentativa de excluir usuário ID: ${userId} por ${requester.email}`);
    
    try {
      if (requester.role !== 'admin') {
        // Se não for admin global, verifica se o alvo está na mesma organização
        const target: any = db.prepare("SELECT organization_id FROM users WHERE id = ?").get(userId);
        if (!target || target.organization_id !== requester.organization_id) {
          return res.status(403).json({ error: "Você não tem permissão para excluir este usuário ou ele não pertence à sua organização." });
        }
      }

      const transaction = db.transaction(() => {
        // Deleta reservas do usuário primeiro
        const resvDelete = db.prepare("DELETE FROM reservations WHERE user_id = ?").run(userId);
        console.log(`[ADMIN] ${resvDelete.changes} reservas removidas para o usuário ${userId}`);
        
        // Remove da tabela de membros da organização
        db.prepare("DELETE FROM organization_members WHERE user_id = ?").run(userId);

        // Deleta o usuário
        const userDelete = db.prepare("DELETE FROM users WHERE id = ?").run(userId);
        if (userDelete.changes === 0) throw new Error("Usuário não encontrado");
        console.log(`[ADMIN] Usuário ${userId} excluído com sucesso`);
      });
      transaction();
      res.json({ success: true });
    } catch (err: any) {
      console.error(`[ADMIN] Erro ao excluir usuário ${userId}:`, err);
      res.status(500).json({ error: err.message || "Falha ao excluir usuário" });
    }
  });

  // Endpoints públicos para convidados externos
  app.get("/api/public/meeting/:id", (req, res) => {
    const { id } = req.params;
    try {
      const meeting: any = db.prepare(`
        SELECT r.id, r.title, r.start_time, r.end_time, r.description, rm.name as room_name, rm.google_meet_url, o.name as organization_name
        FROM reservations r
        JOIN rooms rm ON r.room_id = rm.id
        JOIN organizations o ON rm.organization_id = o.id
        WHERE r.id = ?
      `).get(id);

      if (!meeting) return res.status(404).json({ error: "Reunião não encontrada" });
      
      // Não retornamos o access_code aqui por segurança
      res.json(meeting);
    } catch (error) {
      console.error("Erro ao buscar reunião pública:", error);
      res.status(500).json({ error: "Erro interno" });
    }
  });

  app.post("/api/public/meeting/:id/access", (req, res) => {
    const { id } = req.params;
    const { access_code, name } = req.body;

    try {
      const meeting: any = db.prepare("SELECT * FROM reservations WHERE id = ?").get(id);
      if (!meeting) return res.status(404).json({ error: "Reunião não encontrada" });

      if (meeting.access_code !== access_code) {
        return res.status(401).json({ error: "Código de acesso inválido" });
      }

      // Retorna os detalhes completos se o código estiver correto
      const fullMeeting: any = db.prepare(`
        SELECT r.*, rm.name as room_name, rm.google_meet_url, o.name as organization_name
        FROM reservations r
        JOIN rooms rm ON r.room_id = rm.id
        JOIN organizations o ON rm.organization_id = o.id
        WHERE r.id = ?
      `).get(id);

      res.json({ ...fullMeeting, guest_name: name });
    } catch (error) {
      console.error("Erro ao validar acesso à reunião:", error);
      res.status(500).json({ error: "Erro interno" });
    }
  });

  // Configuração do Vite para desenvolvimento ou arquivos estáticos para produção
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  const PORT = 3000;
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Servidor rodando em http://0.0.0.0:${PORT}`);
  });
}

startServer();
