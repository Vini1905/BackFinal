-- CreateTable
CREATE TABLE `empresas` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `nome_fantasia` VARCHAR(191) NOT NULL,
    `razao_social` VARCHAR(191) NULL,
    `cnpj` VARCHAR(191) NULL,
    `ativo` BOOLEAN NOT NULL DEFAULT true,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizado_em` DATETIME(3) NOT NULL,

    UNIQUE INDEX `empresas_cnpj_key`(`cnpj`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `usuarios` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `empresa_id` BIGINT NULL,
    `email` VARCHAR(191) NOT NULL,
    `nome` VARCHAR(191) NOT NULL,
    `senha_hash` VARCHAR(191) NOT NULL,
    `telefone` VARCHAR(191) NULL,
    `departamento` VARCHAR(191) NULL,
    `perfil` ENUM('super_admin', 'admin', 'gestor', 'usuario') NOT NULL DEFAULT 'usuario',
    `ativo` BOOLEAN NOT NULL DEFAULT true,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizado_em` DATETIME(3) NOT NULL,

    UNIQUE INDEX `usuarios_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `categorias_recurso` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `empresa_id` BIGINT NOT NULL,
    `nome` VARCHAR(191) NOT NULL,
    `descricao` TEXT NULL,
    `icone` VARCHAR(191) NULL,
    `ativo` BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `locais` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `empresa_id` BIGINT NOT NULL,
    `nome` VARCHAR(191) NOT NULL,
    `bloco` VARCHAR(191) NULL,
    `andar` SMALLINT NULL,
    `capacidade` SMALLINT NULL,
    `descricao` TEXT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `recursos` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `empresa_id` BIGINT NOT NULL,
    `categoria_id` INTEGER NOT NULL,
    `local_id` INTEGER NOT NULL,
    `codigo_patrimonio` VARCHAR(191) NOT NULL,
    `nome` VARCHAR(191) NOT NULL,
    `descricao` TEXT NULL,
    `status` ENUM('disponivel', 'reservado', 'manutencao') NOT NULL DEFAULT 'disponivel',
    `requer_aprovacao` BOOLEAN NOT NULL DEFAULT false,
    `max_duracao_horas` SMALLINT NULL,
    `imagem_url` VARCHAR(191) NULL,
    `ativo` BOOLEAN NOT NULL DEFAULT true,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `agendamentos_recorrentes` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `empresa_id` BIGINT NOT NULL,
    `usuario_id` BIGINT NOT NULL,
    `recurso_id` BIGINT NOT NULL,
    `titulo` VARCHAR(191) NOT NULL,
    `frequencia` ENUM('diario', 'semanal', 'quinzenal', 'mensal') NOT NULL,
    `dias_semana` JSON NULL,
    `hora_inicio` TIME NOT NULL,
    `hora_fim` TIME NOT NULL,
    `data_inicio_vigencia` DATE NOT NULL,
    `data_fim_vigencia` DATE NULL,
    `ativo` BOOLEAN NOT NULL DEFAULT true,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `reservas` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `empresa_id` BIGINT NOT NULL,
    `usuario_id` BIGINT NOT NULL,
    `recurso_id` BIGINT NOT NULL,
    `aprovador_id` BIGINT NULL,
    `agendamento_id` BIGINT NULL,
    `titulo` VARCHAR(191) NOT NULL,
    `descricao` TEXT NULL,
    `data_inicio` DATETIME(3) NOT NULL,
    `data_fim` DATETIME(3) NOT NULL,
    `status` ENUM('pendente', 'aprovada', 'rejeitada', 'cancelada', 'concluida') NOT NULL DEFAULT 'pendente',
    `motivo_rejeicao` TEXT NULL,
    `recorrente` BOOLEAN NOT NULL DEFAULT false,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizado_em` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notificacoes` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `empresa_id` BIGINT NOT NULL,
    `usuario_id` BIGINT NOT NULL,
    `reserva_id` BIGINT NULL,
    `tipo` ENUM('confirmacao', 'lembrete', 'cancelamento', 'aprovacao') NOT NULL,
    `canal` ENUM('email', 'push', 'sms') NOT NULL,
    `mensagem` TEXT NOT NULL,
    `lida` BOOLEAN NOT NULL DEFAULT false,
    `enviada_em` DATETIME(3) NULL,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `historico_reservas` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `empresa_id` BIGINT NOT NULL,
    `reserva_id` BIGINT NOT NULL,
    `usuario_id` BIGINT NOT NULL,
    `acao` ENUM('criou', 'editou', 'aprovou', 'rejeitou', 'cancelou') NOT NULL,
    `status_anterior` VARCHAR(191) NULL,
    `status_novo` VARCHAR(191) NULL,
    `detalhes_json` JSON NULL,
    `ip_origem` VARCHAR(191) NULL,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `logs_auditoria` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `empresa_id` BIGINT NULL,
    `usuario_id` BIGINT NULL,
    `acao` VARCHAR(191) NOT NULL,
    `entidade` VARCHAR(191) NULL,
    `entidade_id` VARCHAR(191) NULL,
    `detalhes` JSON NULL,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `usuarios` ADD CONSTRAINT `usuarios_empresa_id_fkey` FOREIGN KEY (`empresa_id`) REFERENCES `empresas`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `categorias_recurso` ADD CONSTRAINT `categorias_recurso_empresa_id_fkey` FOREIGN KEY (`empresa_id`) REFERENCES `empresas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `locais` ADD CONSTRAINT `locais_empresa_id_fkey` FOREIGN KEY (`empresa_id`) REFERENCES `empresas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recursos` ADD CONSTRAINT `recursos_empresa_id_fkey` FOREIGN KEY (`empresa_id`) REFERENCES `empresas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recursos` ADD CONSTRAINT `recursos_categoria_id_fkey` FOREIGN KEY (`categoria_id`) REFERENCES `categorias_recurso`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recursos` ADD CONSTRAINT `recursos_local_id_fkey` FOREIGN KEY (`local_id`) REFERENCES `locais`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `agendamentos_recorrentes` ADD CONSTRAINT `agendamentos_recorrentes_empresa_id_fkey` FOREIGN KEY (`empresa_id`) REFERENCES `empresas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `agendamentos_recorrentes` ADD CONSTRAINT `agendamentos_recorrentes_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `agendamentos_recorrentes` ADD CONSTRAINT `agendamentos_recorrentes_recurso_id_fkey` FOREIGN KEY (`recurso_id`) REFERENCES `recursos`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reservas` ADD CONSTRAINT `reservas_empresa_id_fkey` FOREIGN KEY (`empresa_id`) REFERENCES `empresas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reservas` ADD CONSTRAINT `reservas_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reservas` ADD CONSTRAINT `reservas_aprovador_id_fkey` FOREIGN KEY (`aprovador_id`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reservas` ADD CONSTRAINT `reservas_recurso_id_fkey` FOREIGN KEY (`recurso_id`) REFERENCES `recursos`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reservas` ADD CONSTRAINT `reservas_agendamento_id_fkey` FOREIGN KEY (`agendamento_id`) REFERENCES `agendamentos_recorrentes`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notificacoes` ADD CONSTRAINT `notificacoes_empresa_id_fkey` FOREIGN KEY (`empresa_id`) REFERENCES `empresas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notificacoes` ADD CONSTRAINT `notificacoes_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notificacoes` ADD CONSTRAINT `notificacoes_reserva_id_fkey` FOREIGN KEY (`reserva_id`) REFERENCES `reservas`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `historico_reservas` ADD CONSTRAINT `historico_reservas_empresa_id_fkey` FOREIGN KEY (`empresa_id`) REFERENCES `empresas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `historico_reservas` ADD CONSTRAINT `historico_reservas_reserva_id_fkey` FOREIGN KEY (`reserva_id`) REFERENCES `reservas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `historico_reservas` ADD CONSTRAINT `historico_reservas_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `logs_auditoria` ADD CONSTRAINT `logs_auditoria_empresa_id_fkey` FOREIGN KEY (`empresa_id`) REFERENCES `empresas`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `logs_auditoria` ADD CONSTRAINT `logs_auditoria_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
