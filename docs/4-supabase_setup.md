# Objetivo

Planejar o setup completo do Supabase para o backend, garantindo governanca do
projeto, infraestrutura consistente e observabilidade alinhada ao roadmap.

# 1. Projeto e Configuracao Inicial

- Criar projeto Supabase (org, nome, referencias internas).
- Ativar modulo de Auth com providers email+link e definir politicas de senha.
- Habilitar Storage com buckets: `images`, `logs`, `exports`.
- Registrar chaves (`ANON_KEY`, `SERVICE_ROLE`, `DB_PASSWORD`) e catalogar em
  cofre seguro.

# 2. Esquema de Banco de Dados

- Definir naming conventions (snake_case, nomes sing/plural, chaves
  estrangeiras).
- Descrever tabelas planejadas: `users`, `workspaces`, `workspace_members`,
  `wa_instances`, `conversations`, `messages_in`, `messages_out`,
  `image_requests`, `image_assets`, `automations`, `billing_credits`,
  `audit_logs`, `webhooks`.
- Preparar diagramas ou tabela-resumo com campos chave, indices, relacionamentos
  e enums.
- Planejar seeds minimos para ambientes de desenvolvimento (workspaces/tokens
  default).

# 3. Migrations

- Estruturar pastas `supabase/migrations` ou `sql/` conforme convencao do time.
- Escrever migrations iniciais contemplando tabelas completas e constraints.
- Definir script de rollback ou estrategia equivalente (manual ou tool-based).
- Criar checklist para revisar migrations antes do deploy (tipos, defaults,
  RLS).

# 4. Row Level Security (RLS) e Policies

- Mapear roles (anon, authenticated, service_role) e escopos.
- Redigir RLS para tabelas criticas com filtros por `workspace_id` e papel
  (`admin`, `agent`, `viewer`).
- Garantir funcoes auxiliares (ex.: `auth.uid()` wrappers) se necessario.
- Documentar excecoes: tabelas publicas ou acessos via service_role.

# 5. Functions (Edge Functions)

- Planejar funcoes iniciais: `/webhooks/whatsapp`, `/actions/send`,
  `/admin/health`.
- Definir interface de entrada/saida (payload JSON, auth headers) e dependencias
  externas (n8n, Evolution).
- Decidir estrutura de projeto local (`supabase/functions/<nome>/index.ts`) e
  como conectar aos casos de uso do dominio.
- Descrever estrategia de deploy (manual ou via GitHub Actions).

# 6. Ambiente Local

- Configurar `supabase start` (Docker) com instrucoes de requisicao de recursos.
- Criar `.env.local` com `SUPABASE_URL`, `ANON_KEY`, `SERVICE_ROLE`,
  `DB_PASSWORD`.
- Preparar scripts NPM/Deno: `dev`, `lint`, `test`, `db:migrate`,
  `deploy:functions`.
- Incluir guia de troubleshooting (ports, cache Docker, reinicios).

# 7. CI/CD

- Criar pipelines em GitHub Actions:
  - CI: lint, testes, migrations dry-run, validação de schemas.
  - CD staging/main: `supabase db push`, `supabase functions deploy`, smoke
    tests.
- Definir estrategia de variaveis/segredos (`SUPABASE_ACCESS_TOKEN`,
  `PROJECT_REF`, `SERVICE_ROLE`).
- Planejar protecoes de branch e processos de revisao (require approvals, PR
  checks).

# 8. Observabilidade e Segurança

- Logs: definir estrutura em banco (`audit_logs`), rotacionar storage
  `logs/edge/{date}.jsonl`.
- Metricas: registrar contadores por funcao (`calls`, `error_rate`,
  `latency_p50/p95`).
- Validacao de webhooks (HMAC) e tokens (Evolution, Meta).
- Revisar backups: snapshot diario (Supabase) + export semanal para bucket
  `exports`.
- Checklist de compliance (PII, LGPD): mascarar dados, definir politicas de
  retencao.

# 9. Cronograma e Dependencias

- Sequenciar tarefas: projeto → schema → migrations → RLS → functions →
  pipelines.
- Identificar dependencias externas (n8n, Evolution API) e prazos.
- Estimar effort por etapa e mapear recursos (time responsavel, ferramentas).

# 10. Entregaveis

- Projeto Supabase configurado com Auth, Storage, migrations aplicadas e
  policies ativas.
- Funcoes iniciais (hello world ou esqueleto) deployadas.
- Pipelines CI/CD operacionais com deploy automatizado.
- Documentacao atualizada (README, diagramas) refletindo setup e procedimentos.

# Proximos Passos

- Validar plano com stakeholders, ajustar prioridades se necessario.
- Abrir tickets ou tarefas detalhadas para execucao de cada etapa.
- Definir data limite para primeira iteracao (MVP) e revisoes subsequentes.
