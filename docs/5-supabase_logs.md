# Objetivo

Detalhar o planejamento do modulo de logs para o backend rodando no Supabase,
cobrindo captura, persistencia, rotacao, alertas e integracoes externas.

# 1. Escopo e Abordagem

- Centralizar registro de eventos (audit, aplicacao, integracoes, erros,
  desempenho) em um modulo unico.
- Suportar multiplos destinos: banco (tabela buffer), Storage (JSONL
  rotacionado), e integrações externas (Sentry/Logflare).
- Garantir rastreabilidade com `correlationId`, `workspaceId`, metadados de
  origem e integridade com RLS.

# 2. Modulo de Logger (Core)

- Criar pasta `src/core/logger/` com:
  - Interface `Logger` (`info`, `warn`, `error`, `debug`, `withContext`).
  - Tipos `LogLevel`, `LogContext`, `LogPayload` com campos padrao (`message`,
    `details`, `metadata`).
  - Implementacoes iniciais:
    - `ConsoleLogger` (default dev).
    - `SupabaseTableLogger` (insere em `logs_daily`).
    - Estrutura para adicionar transportes (Storage, Sentry) via composicao.
- Exportar helpers para gerar `correlationId`, mesclar contexto, mascarar dados
  sensiveis.

# 3. Middleware / Wrapper

- Criar helper `withLogging(handler, logger)`:
  - Loga entrada (`method`, `path`, `headers essenciais`), gera `correlationId`.
  - Executa handler real, mede latencia, loga resposta (`status`, resumo do
    payload).
  - Converte excecoes em `AppError`, loga como `error` com stack trace e
    metadados.
- Injetar logger nos handlers da camada presenter/Edge Function mantendo Clean
  Architecture.

# 4. Estrutura de Persistencia

## 4.1 Tabela Buffer (`logs_daily`)

- Campos recomendados:
  - `id` (uuid, PK), `created_at` (timestamp default now).
  - `level` (text).
  - `source` (text: modulo/feature).
  - `correlation_id` (text).
  - `workspace_id` (uuid, nullable).
  - `message` (text).
  - `details` (jsonb) para metadata.
- Criar migration correspondente e aplicar RLS filtrando por `workspace_id`.

## 4.2 Rotacao Diaria para Storage

- Buckets: `logs/<feature>/<tipo>/YYYY-MM-DD.jsonl`.
- Arquivo por dia e por feature (ex.: `logs/products/audit/2024-05-27.jsonl`).
- Conteudo em JSONL (um evento por linha, com timestamp e detalhes).
- Politica de retencao: decidir periodo (ex.: 90 dias) e rotina para limpar
  arquivos antigos.

## 4.3 Edge Function de Rotacao

- Agendar via Supabase Scheduling (ex.: 00:05 UTC).
- Passos:
  1. Consultar registros do dia anterior
     (`SELECT * FROM logs_daily WHERE created_at::date = CURRENT_DATE - INTERVAL '1 day'`).
  2. Serializar em JSONL.
  3. Upload para Storage (`supabase.storage.from("logs").upload(...)`).
  4. Opcional: compactar (gzip) antes do upload.
  5. Remover registros processados da tabela buffer (`DELETE ...`).
  6. Logar resultado/erros da funcao (ex.: via `ConsoleLogger` + alertas).

# 5. Categorias de Log

- **Audit logs**: acao de usuario/sistema sobre recurso (quem, o que,
  antes/depois).
- **Integration logs**: chamadas a provedores externos (nome, endpoint, status,
  retry).
- **Application logs**: checkpoints de business logic, performance.
- **Error logs**: excecoes/stack traces.
- **Security logs**: eventos suspeitos (acessos negados, tokens invalidos).
- Guardar `type`/`category` no payload para filtros futuros.

# 6. Alertas e Observabilidade

- Log drains: encaminhar Storage/table events para serviços como Logflare,
  Datadog, Grafana.
- Sentry/OpenTelemetry: instalar SDK em Edge Functions para capturar
  exceptions/traces.
- Jobs de monitoramento:
  - Consulta periodica em `integration_failures` ou contagem de erros recentes.
  - Notificacoes via Slack/email/PagerDuty em thresholds (ex.: >5 erros em 5
    min).
- Health check `/admin/health`: retorna status de dependencias (DB, Storage,
  integrações).

# 7. Estrutura em Supabase

- RLS:
  - `logs_daily`: permitir leitura apenas para workspace owners/roles
    autorizados.
  - Buckets de Storage: definir politicas de acesso (ex.: somente service_role)
    e distribuir via API controlada.
- Migrations:
  - Criar tabela `logs_daily`.
  - Opcional: `integration_failures`, `integration_logs`, `audit_logs` conforme
    necessidade futura.
- Storage:
  - Criar bucket `logs` com subpastas por feature (`logs/products/audit`, etc.).
  - Definir politica de acesso (private) e uso de signed URLs para consulta.

# 8. Configuracao de Ambiente

- Variaveis de ambiente:
  - `LOGGER_TRANSPORTS=console,table,storage`.
  - `LOGS_BUCKET=logs`.
  - Credenciais/DSNs para integrações (Sentry, Logflare).
- Scripts:
  - `npm run logs:rotate` (executa Edge Function local ou CLI).
  - `npm run logs:test` (executa testes unitarios do logger).

# 9. Testes e QA

- Unit tests:
  - `Logger` interface (garantir formato e fallback).
  - `withLogging` (logs esperados para sucesso/erro).
- E2E:
  - Insercao e rotacao: mock Supabase, verificar arquivo JSONL.
  - RLS: testar acesso por workspace.
- Observabilidade: validar que alertas disparam em cenarios de falha simulada.

# 10. Documentacao e Prompts

- Atualizar `docs/4-supabase_setup.md` com referencia ao modulo de logs.
- Criar prompt `docs/prompts/logger.md` descrevendo como reconstruir o modulo
  (estruturas, comentarios, exemplos).
- Registrar no README como consultar logs, rodar rotacao e configurar alertas.

# 11. Cronograma

- Semana 1: definir schema, criar migrations, implementar `Logger` base e
  `withLogging`.
- Semana 2: Edge Function de rotacao + Storage, configurar agendamento e testar.
- Semana 3: Integrações externas (Sentry/Logflare), RLS, documentacao e prompts.
- Semana 4: Monitoramento, alertas, ajustes finais e handoff para o time.

# 12. Proximos Passos

- Validar planejamento com stakeholders (infra/seguranca).
- Priorizar categorias de log a serem implementadas primeiro (audit vs
  integrations).
- Abrir tickets/tarefas para desenvolvimento incremental (modulo core, rotacao,
  alertas).
