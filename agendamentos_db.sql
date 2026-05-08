-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Tempo de geração: 08/05/2026 às 20:10
-- Versão do servidor: 10.4.32-MariaDB
-- Versão do PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Banco de dados: `agendamentos_db`
--

-- --------------------------------------------------------

--
-- Estrutura para tabela `agendamentos_recorrentes`
--

CREATE TABLE `agendamentos_recorrentes` (
  `id` bigint(20) NOT NULL,
  `empresa_id` bigint(20) NOT NULL,
  `usuario_id` bigint(20) NOT NULL,
  `recurso_id` bigint(20) DEFAULT NULL,
  `sala_id` bigint(20) DEFAULT NULL,
  `titulo` varchar(191) NOT NULL,
  `frequencia` enum('diario','semanal','quinzenal','mensal') NOT NULL,
  `dias_semana` longtext DEFAULT NULL,
  `hora_inicio` time NOT NULL,
  `hora_fim` time NOT NULL,
  `data_inicio_vigencia` date NOT NULL,
  `data_fim_vigencia` date DEFAULT NULL,
  `ativo` tinyint(1) NOT NULL DEFAULT 1,
  `criado_em` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `anuncios`
--

CREATE TABLE `anuncios` (
  `id` bigint(20) NOT NULL,
  `empresa_id` bigint(20) NOT NULL,
  `titulo` varchar(191) NOT NULL,
  `conteudo` text NOT NULL,
  `cor_fundo` varchar(191) DEFAULT '#ea580c',
  `cor_texto` varchar(191) DEFAULT '#ffffff',
  `fixado` tinyint(1) NOT NULL DEFAULT 0,
  `imagem_url` varchar(191) DEFAULT NULL,
  `criado_em` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `atualizado_em` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `bloqueios_recursos`
--

CREATE TABLE `bloqueios_recursos` (
  `id` bigint(20) NOT NULL,
  `recurso_id` bigint(20) DEFAULT NULL,
  `sala_id` bigint(20) DEFAULT NULL,
  `empresa_id` bigint(20) NOT NULL,
  `data_inicio` datetime(3) NOT NULL,
  `data_fim` datetime(3) NOT NULL,
  `motivo` text NOT NULL,
  `criado_em` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `categorias_recurso`
--

CREATE TABLE `categorias_recurso` (
  `id` int(11) NOT NULL,
  `empresa_id` bigint(20) NOT NULL,
  `nome` varchar(191) NOT NULL,
  `descricao` text DEFAULT NULL,
  `icone` varchar(191) DEFAULT NULL,
  `ativo` tinyint(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Despejando dados para a tabela `categorias_recurso`
--

INSERT INTO `categorias_recurso` (`id`, `empresa_id`, `nome`, `descricao`, `icone`, `ativo`) VALUES
(1, 2, 'Equipamento', NULL, NULL, 1);

-- --------------------------------------------------------

--
-- Estrutura para tabela `empresas`
--

CREATE TABLE `empresas` (
  `id` bigint(20) NOT NULL,
  `nome_fantasia` varchar(191) NOT NULL,
  `razao_social` varchar(191) DEFAULT NULL,
  `cnpj` varchar(191) DEFAULT NULL,
  `descricao` text DEFAULT NULL,
  `logo_url` longtext DEFAULT NULL,
  `banner_url` longtext DEFAULT NULL,
  `primary_color` varchar(191) DEFAULT '#ea580c',
  `ativo` tinyint(1) NOT NULL DEFAULT 1,
  `criado_em` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `plano_id` bigint(20) DEFAULT NULL,
  `validade_plano` datetime(3) DEFAULT NULL,
  `em_trial` tinyint(1) NOT NULL DEFAULT 0,
  `atualizado_em` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


--
-- Estrutura para tabela `historico_reservas`
--

CREATE TABLE `historico_reservas` (
  `id` bigint(20) NOT NULL,
  `empresa_id` bigint(20) NOT NULL,
  `reserva_id` bigint(20) NOT NULL,
  `usuario_id` bigint(20) NOT NULL,
  `acao` enum('criou','editou','aprovou','rejeitou','cancelou') NOT NULL,
  `status_anterior` varchar(191) DEFAULT NULL,
  `status_novo` varchar(191) DEFAULT NULL,
  `detalhes_json` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`detalhes_json`)),
  `ip_origem` varchar(191) DEFAULT NULL,
  `criado_em` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `locais`
--

CREATE TABLE `locais` (
  `id` int(11) NOT NULL,
  `empresa_id` bigint(20) NOT NULL,
  `nome` varchar(191) NOT NULL,
  `bloco` varchar(191) DEFAULT NULL,
  `andar` smallint(6) DEFAULT NULL,
  `capacidade` smallint(6) DEFAULT NULL,
  `descricao` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Estrutura para tabela `logs_auditoria`
--

CREATE TABLE `logs_auditoria` (
  `id` bigint(20) NOT NULL,
  `empresa_id` bigint(20) DEFAULT NULL,
  `usuario_id` bigint(20) DEFAULT NULL,
  `acao` varchar(191) NOT NULL,
  `entidade` varchar(191) DEFAULT NULL,
  `entidade_id` varchar(191) DEFAULT NULL,
  `detalhes` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`detalhes`)),
  `criado_em` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Despejando dados para a tabela `logs_auditoria`
--
-- Estrutura para tabela `notificacoes`
--

CREATE TABLE `notificacoes` (
  `id` bigint(20) NOT NULL,
  `empresa_id` bigint(20) NOT NULL,
  `usuario_id` bigint(20) NOT NULL,
  `reserva_id` bigint(20) DEFAULT NULL,
  `tipo` enum('confirmacao','lembrete','cancelamento','aprovacao') NOT NULL,
  `canal` enum('email','push','sms') NOT NULL,
  `mensagem` text NOT NULL,
  `lida` tinyint(1) NOT NULL DEFAULT 0,
  `enviada_em` datetime(3) DEFAULT NULL,
  `criado_em` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--


--
-- Estrutura para tabela `planos`
--

CREATE TABLE `planos` (
  `id` bigint(20) NOT NULL,
  `nome` varchar(191) NOT NULL,
  `descricao` text DEFAULT NULL,
  `preco` decimal(10,2) NOT NULL,
  `permite_recorrencia` tinyint(1) NOT NULL DEFAULT 0,
  `permite_dashboard` tinyint(1) NOT NULL DEFAULT 0,
  `limite_usuarios` int(11) NOT NULL DEFAULT 10,
  `limite_recursos` int(11) NOT NULL DEFAULT 5,
  `dias_validade` int(11) DEFAULT NULL,
  `dias_trial` int(11) NOT NULL DEFAULT 0,
  `visivel_usuarios` tinyint(1) NOT NULL DEFAULT 1,
  `ativo` tinyint(1) NOT NULL DEFAULT 1,
  `criado_em` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `atualizado_em` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-
--
-- --------------------------------------------------------

--
-- Estrutura para tabela `recursos`
--

CREATE TABLE `recursos` (
  `id` bigint(20) NOT NULL,
  `empresa_id` bigint(20) NOT NULL,
  `categoria_id` int(11) NOT NULL,
  `local_id` int(11) NOT NULL,
  `codigo_patrimonio` varchar(191) NOT NULL,
  `nome` varchar(191) NOT NULL,
  `descricao` text DEFAULT NULL,
  `status` enum('disponivel','reservado','manutencao') NOT NULL DEFAULT 'disponivel',
  `requer_aprovacao` tinyint(1) NOT NULL DEFAULT 0,
  `max_duracao_horas` smallint(6) DEFAULT NULL,
  `imagem_url` longtext DEFAULT NULL,
  `ativo` tinyint(1) NOT NULL DEFAULT 1,
  `criado_em` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `google_meet_url` varchar(191) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Despejando dados para a tabela `recursos`
--
-- --------------------------------------------------------

--
-- Estrutura para tabela `reservas`
--

CREATE TABLE `reservas` (
  `id` bigint(20) NOT NULL,
  `empresa_id` bigint(20) NOT NULL,
  `usuario_id` bigint(20) NOT NULL,
  `recurso_id` bigint(20) DEFAULT NULL,
  `sala_id` bigint(20) DEFAULT NULL,
  `aprovador_id` bigint(20) DEFAULT NULL,
  `agendamento_id` bigint(20) DEFAULT NULL,
  `titulo` varchar(191) NOT NULL,
  `descricao` text DEFAULT NULL,
  `data_inicio` datetime(3) NOT NULL,
  `data_fim` datetime(3) NOT NULL,
  `status` enum('pendente','aprovada','rejeitada','cancelada','concluida') NOT NULL DEFAULT 'pendente',
  `motivo_rejeicao` text DEFAULT NULL,
  `recorrente` tinyint(1) NOT NULL DEFAULT 0,
  `criado_em` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `atualizado_em` datetime(3) NOT NULL,
  `link_virtual` varchar(191) DEFAULT NULL,
  `access_code` varchar(191) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Despejando dados para a tabela `reservas`
--
-- --------------------------------------------------------

--
-- Estrutura para tabela `reserva_recursos`
--

CREATE TABLE `reserva_recursos` (
  `reserva_id` bigint(20) NOT NULL,
  `recurso_id` bigint(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Despejando dados para a tabela `reserva_recursos`
--
-- --------------------------------------------------------

--
-- Estrutura para tabela `salas`
--

CREATE TABLE `salas` (
  `id` bigint(20) NOT NULL,
  `empresa_id` bigint(20) NOT NULL,
  `local_id` int(11) DEFAULT NULL,
  `nome` varchar(191) NOT NULL,
  `descricao` text DEFAULT NULL,
  `capacidade` smallint(6) DEFAULT NULL,
  `tipo` varchar(191) NOT NULL DEFAULT 'physical',
  `status` enum('disponivel','reservado','manutencao') NOT NULL DEFAULT 'disponivel',
  `requer_aprovacao` tinyint(1) NOT NULL DEFAULT 0,
  `imagem_url` longtext DEFAULT NULL,
  `google_meet_url` varchar(191) DEFAULT NULL,
  `ativo` tinyint(1) NOT NULL DEFAULT 1,
  `criado_em` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `atualizado_em` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Despejando dados para a tabela `salas`
--
---------------------------------------------------

--
-- Estrutura para tabela `usuarios`
--

CREATE TABLE `usuarios` (
  `id` bigint(20) NOT NULL,
  `email` varchar(191) NOT NULL,
  `nome` varchar(191) NOT NULL,
  `senha_hash` varchar(191) NOT NULL,
  `telefone` varchar(191) DEFAULT NULL,
  `departamento` varchar(191) DEFAULT NULL,
  `perfil` enum('admin','gestor','usuario') NOT NULL DEFAULT 'usuario',
  `ativo` tinyint(1) NOT NULL DEFAULT 1,
  `criado_em` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `atualizado_em` datetime(3) NOT NULL,
  `organizacao_ativa_id` bigint(20) DEFAULT NULL,
  `avatar_url` longtext DEFAULT NULL,
  `email_notifications` tinyint(1) NOT NULL DEFAULT 1,
  `google_calendar_connected` tinyint(1) NOT NULL DEFAULT 0,
  `google_calendar_id` varchar(191) DEFAULT NULL,
  `sms_notifications` tinyint(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Despejando dados para a tabela `usuarios`
-
-- --------------------------------------------------------

--
-- Estrutura para tabela `usuario_empresas`
--

CREATE TABLE `usuario_empresas` (
  `usuario_id` bigint(20) NOT NULL,
  `empresa_id` bigint(20) NOT NULL,
  `cargo` enum('owner','admin','member') NOT NULL DEFAULT 'member',
  `criado_em` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Despejando dados para a tabela `usuario_empresas`
--
-- Índices para tabelas despejadas
--

--
-- Índices de tabela `agendamentos_recorrentes`
--
ALTER TABLE `agendamentos_recorrentes`
  ADD PRIMARY KEY (`id`),
  ADD KEY `agendamentos_recorrentes_empresa_id_fkey` (`empresa_id`),
  ADD KEY `agendamentos_recorrentes_recurso_id_fkey` (`recurso_id`),
  ADD KEY `agendamentos_recorrentes_usuario_id_fkey` (`usuario_id`),
  ADD KEY `agendamentos_recorrentes_sala_id_fkey` (`sala_id`);

--
-- Índices de tabela `anuncios`
--
ALTER TABLE `anuncios`
  ADD PRIMARY KEY (`id`),
  ADD KEY `anuncios_empresa_id_fkey` (`empresa_id`);

--
-- Índices de tabela `bloqueios_recursos`
--
ALTER TABLE `bloqueios_recursos`
  ADD PRIMARY KEY (`id`),
  ADD KEY `bloqueios_recursos_recurso_id_data_inicio_data_fim_idx` (`recurso_id`,`data_inicio`,`data_fim`),
  ADD KEY `bloqueios_recursos_empresa_id_fkey` (`empresa_id`),
  ADD KEY `bloqueios_recursos_sala_id_fkey` (`sala_id`);

--
-- Índices de tabela `categorias_recurso`
--
ALTER TABLE `categorias_recurso`
  ADD PRIMARY KEY (`id`),
  ADD KEY `categorias_recurso_empresa_id_fkey` (`empresa_id`);

--
-- Índices de tabela `empresas`
--
ALTER TABLE `empresas`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `empresas_cnpj_key` (`cnpj`),
  ADD KEY `empresas_plano_id_fkey` (`plano_id`);

--
-- Índices de tabela `historico_reservas`
--
ALTER TABLE `historico_reservas`
  ADD PRIMARY KEY (`id`),
  ADD KEY `historico_reservas_empresa_id_fkey` (`empresa_id`),
  ADD KEY `historico_reservas_reserva_id_fkey` (`reserva_id`),
  ADD KEY `historico_reservas_usuario_id_fkey` (`usuario_id`);

--
-- Índices de tabela `locais`
--
ALTER TABLE `locais`
  ADD PRIMARY KEY (`id`),
  ADD KEY `locais_empresa_id_fkey` (`empresa_id`);

--
-- Índices de tabela `logs_auditoria`
--
ALTER TABLE `logs_auditoria`
  ADD PRIMARY KEY (`id`),
  ADD KEY `logs_auditoria_empresa_id_fkey` (`empresa_id`),
  ADD KEY `logs_auditoria_usuario_id_fkey` (`usuario_id`);

--
-- Índices de tabela `notificacoes`
--
ALTER TABLE `notificacoes`
  ADD PRIMARY KEY (`id`),
  ADD KEY `notificacoes_empresa_id_fkey` (`empresa_id`),
  ADD KEY `notificacoes_reserva_id_fkey` (`reserva_id`),
  ADD KEY `notificacoes_usuario_id_fkey` (`usuario_id`);

--
-- Índices de tabela `planos`
--
ALTER TABLE `planos`
  ADD PRIMARY KEY (`id`);

--
-- Índices de tabela `recursos`
--
ALTER TABLE `recursos`
  ADD PRIMARY KEY (`id`),
  ADD KEY `recursos_categoria_id_fkey` (`categoria_id`),
  ADD KEY `recursos_empresa_id_fkey` (`empresa_id`),
  ADD KEY `recursos_local_id_fkey` (`local_id`);

--
-- Índices de tabela `reservas`
--
ALTER TABLE `reservas`
  ADD PRIMARY KEY (`id`),
  ADD KEY `reservas_agendamento_id_fkey` (`agendamento_id`),
  ADD KEY `reservas_aprovador_id_fkey` (`aprovador_id`),
  ADD KEY `reservas_empresa_id_fkey` (`empresa_id`),
  ADD KEY `reservas_recurso_id_fkey` (`recurso_id`),
  ADD KEY `reservas_usuario_id_fkey` (`usuario_id`),
  ADD KEY `reservas_sala_id_fkey` (`sala_id`);

--
-- Índices de tabela `reserva_recursos`
--
ALTER TABLE `reserva_recursos`
  ADD PRIMARY KEY (`reserva_id`,`recurso_id`),
  ADD KEY `reserva_recursos_recurso_id_fkey` (`recurso_id`);

--
-- Índices de tabela `salas`
--
ALTER TABLE `salas`
  ADD PRIMARY KEY (`id`),
  ADD KEY `salas_empresa_id_fkey` (`empresa_id`),
  ADD KEY `salas_local_id_fkey` (`local_id`);

--
-- Índices de tabela `usuarios`
--
ALTER TABLE `usuarios`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `usuarios_email_key` (`email`);

--
-- Índices de tabela `usuario_empresas`
--
ALTER TABLE `usuario_empresas`
  ADD PRIMARY KEY (`usuario_id`,`empresa_id`),
  ADD KEY `usuario_empresas_empresa_id_fkey` (`empresa_id`);

--
-- AUTO_INCREMENT para tabelas despejadas
--

--
-- AUTO_INCREMENT de tabela `agendamentos_recorrentes`
--
ALTER TABLE `agendamentos_recorrentes`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de tabela `anuncios`
--
ALTER TABLE `anuncios`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de tabela `bloqueios_recursos`
--
ALTER TABLE `bloqueios_recursos`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de tabela `categorias_recurso`
--
ALTER TABLE `categorias_recurso`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT de tabela `empresas`
--
ALTER TABLE `empresas`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT de tabela `historico_reservas`
--
ALTER TABLE `historico_reservas`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de tabela `locais`
--
ALTER TABLE `locais`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT de tabela `logs_auditoria`
--
ALTER TABLE `logs_auditoria`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- AUTO_INCREMENT de tabela `notificacoes`
--
ALTER TABLE `notificacoes`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=27;

--
-- AUTO_INCREMENT de tabela `planos`
--
ALTER TABLE `planos`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT de tabela `recursos`
--
ALTER TABLE `recursos`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT de tabela `reservas`
--
ALTER TABLE `reservas`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT de tabela `salas`
--
ALTER TABLE `salas`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT de tabela `usuarios`
--
ALTER TABLE `usuarios`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- Restrições para tabelas despejadas
--

--
-- Restrições para tabelas `agendamentos_recorrentes`
--
ALTER TABLE `agendamentos_recorrentes`
  ADD CONSTRAINT `agendamentos_recorrentes_empresa_id_fkey` FOREIGN KEY (`empresa_id`) REFERENCES `empresas` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `agendamentos_recorrentes_recurso_id_fkey` FOREIGN KEY (`recurso_id`) REFERENCES `recursos` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `agendamentos_recorrentes_sala_id_fkey` FOREIGN KEY (`sala_id`) REFERENCES `salas` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `agendamentos_recorrentes_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE;

--
-- Restrições para tabelas `anuncios`
--
ALTER TABLE `anuncios`
  ADD CONSTRAINT `anuncios_empresa_id_fkey` FOREIGN KEY (`empresa_id`) REFERENCES `empresas` (`id`) ON UPDATE CASCADE;

--
-- Restrições para tabelas `bloqueios_recursos`
--
ALTER TABLE `bloqueios_recursos`
  ADD CONSTRAINT `bloqueios_recursos_empresa_id_fkey` FOREIGN KEY (`empresa_id`) REFERENCES `empresas` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `bloqueios_recursos_recurso_id_fkey` FOREIGN KEY (`recurso_id`) REFERENCES `recursos` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `bloqueios_recursos_sala_id_fkey` FOREIGN KEY (`sala_id`) REFERENCES `salas` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Restrições para tabelas `categorias_recurso`
--
ALTER TABLE `categorias_recurso`
  ADD CONSTRAINT `categorias_recurso_empresa_id_fkey` FOREIGN KEY (`empresa_id`) REFERENCES `empresas` (`id`) ON UPDATE CASCADE;

--
-- Restrições para tabelas `empresas`
--
ALTER TABLE `empresas`
  ADD CONSTRAINT `empresas_plano_id_fkey` FOREIGN KEY (`plano_id`) REFERENCES `planos` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Restrições para tabelas `historico_reservas`
--
ALTER TABLE `historico_reservas`
  ADD CONSTRAINT `historico_reservas_empresa_id_fkey` FOREIGN KEY (`empresa_id`) REFERENCES `empresas` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `historico_reservas_reserva_id_fkey` FOREIGN KEY (`reserva_id`) REFERENCES `reservas` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `historico_reservas_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE;

--
-- Restrições para tabelas `locais`
--
ALTER TABLE `locais`
  ADD CONSTRAINT `locais_empresa_id_fkey` FOREIGN KEY (`empresa_id`) REFERENCES `empresas` (`id`) ON UPDATE CASCADE;

--
-- Restrições para tabelas `logs_auditoria`
--
ALTER TABLE `logs_auditoria`
  ADD CONSTRAINT `logs_auditoria_empresa_id_fkey` FOREIGN KEY (`empresa_id`) REFERENCES `empresas` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `logs_auditoria_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Restrições para tabelas `notificacoes`
--
ALTER TABLE `notificacoes`
  ADD CONSTRAINT `notificacoes_empresa_id_fkey` FOREIGN KEY (`empresa_id`) REFERENCES `empresas` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `notificacoes_reserva_id_fkey` FOREIGN KEY (`reserva_id`) REFERENCES `reservas` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `notificacoes_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE;

--
-- Restrições para tabelas `recursos`
--
ALTER TABLE `recursos`
  ADD CONSTRAINT `recursos_categoria_id_fkey` FOREIGN KEY (`categoria_id`) REFERENCES `categorias_recurso` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `recursos_empresa_id_fkey` FOREIGN KEY (`empresa_id`) REFERENCES `empresas` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `recursos_local_id_fkey` FOREIGN KEY (`local_id`) REFERENCES `locais` (`id`) ON UPDATE CASCADE;

--
-- Restrições para tabelas `reservas`
--
ALTER TABLE `reservas`
  ADD CONSTRAINT `reservas_agendamento_id_fkey` FOREIGN KEY (`agendamento_id`) REFERENCES `agendamentos_recorrentes` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `reservas_aprovador_id_fkey` FOREIGN KEY (`aprovador_id`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `reservas_empresa_id_fkey` FOREIGN KEY (`empresa_id`) REFERENCES `empresas` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `reservas_recurso_id_fkey` FOREIGN KEY (`recurso_id`) REFERENCES `recursos` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `reservas_sala_id_fkey` FOREIGN KEY (`sala_id`) REFERENCES `salas` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `reservas_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE;

--
-- Restrições para tabelas `reserva_recursos`
--
ALTER TABLE `reserva_recursos`
  ADD CONSTRAINT `reserva_recursos_recurso_id_fkey` FOREIGN KEY (`recurso_id`) REFERENCES `recursos` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `reserva_recursos_reserva_id_fkey` FOREIGN KEY (`reserva_id`) REFERENCES `reservas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Restrições para tabelas `salas`
--
ALTER TABLE `salas`
  ADD CONSTRAINT `salas_empresa_id_fkey` FOREIGN KEY (`empresa_id`) REFERENCES `empresas` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `salas_local_id_fkey` FOREIGN KEY (`local_id`) REFERENCES `locais` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Restrições para tabelas `usuario_empresas`
--
ALTER TABLE `usuario_empresas`
  ADD CONSTRAINT `usuario_empresas_empresa_id_fkey` FOREIGN KEY (`empresa_id`) REFERENCES `empresas` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `usuario_empresas_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
