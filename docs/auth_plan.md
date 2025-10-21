# Plano de Autenticação (Web — Fresh + Supabase)

Este documento detalha o planejamento técnico e o backlog para implementar o
fluxo completo de autenticação no web (Fresh), usando o SDK oficial do Supabase
(Auth) e a function `user` no Supabase para provisionamento/consulta de usuário.
O módulo de regras ficará em `src/web/features/auth/` seguindo o padrão domain →
data → view. O deploy é via Deno Deploy.

—

## Objetivos

- Fluxo de autenticação por etapas: e‑mail → verificação de existência → senha
  (se existente) ou cadastro (se novo) → verificação OTP de e‑mail (primeiro
  acesso) → sessão ativa → redirecionar para `/home`.
- Proteger `/home` no SSR: apenas usuários autenticados acessam; visitantes são
  redirecionados para `/`.
- Sessão persistente (cookies HTTP‑only) para que qualquer módulo SSR possa
  identificar o usuário atual; endpoint para consulta do status
  (`/api/auth/session`).
- Validação de campos e mensagens de erro claras.

—

## Fluxo Funcional

1. Entrar: usuário clica no CTA (navbar ou call‑to‑action) e abre o modal de
   autenticação.
2. E‑mail: usuário informa e‑mail; validador de formato local; envia.
3. Checar e‑mail: servidor consulta se o e‑mail existe (Auth Admin ou function
   `user`).
   - Existe → Exibir passo “senha”.
   - Não existe → Exibir passo “cadastro”.
4. Autenticar:
   - Existente: informar senha e enviar → `signInWithPassword` → sucesso:
     servidor grava cookies de sessão → redirect `/home`.
   - Novo: informar senha (e confirmação) → `signUp` (envia e‑mail OTP) → exibir
     passo “verificação OTP”.
5. Verificação OTP: usuário digita token recebido por e‑mail → `verifyOtp` →
   sucesso: servidor grava cookies → redirect `/home`.
6. Sessão ativa: `/home` e módulos autenticados leem cookies no SSR e obtêm o
   usuário atual.
7. Logout: limpar cookies e invalidar sessão; redirecionar para `/`.

—

## Arquitetura (Web)

Pastas e responsabilidades:

- `src/web/features/auth/domain/`
  - `auth.repository.ts` (interface):
    - `checkEmailExists(email: string): Promise<boolean>`
    - `signIn(email: string, password: string): Promise<void>`
    - `signUp(email: string, password: string): Promise<void>`
    - `verifyOtp(email: string, token: string): Promise<void>`
    - `getSession(): Promise<{ user: { id: string; email: string } | null }>`
    - `signOut(): Promise<void>`
  - `auth.service.ts` (orquestração de casos de uso e validações):
    - Regras de validação (e‑mail, senha, OTP) e tradução de erros de infra.
  - `entities/`:
    - `auth.entity.ts`: tipos `AuthEmail`, `AuthCredentials`, `OtpCode`,
      `SessionUser` e erros.

- `src/web/features/auth/data/`
  - `auth.repository.ts` (implementação): chama endpoints SSR do próprio web
    (`/api/auth/*`) via `fetch`, retornando Result/erros normalizados ao
    service.
  - `infra/supabase.auth.client.ts`: wrapper SSR para o SDK do Supabase (Auth).
    Expõe `getAnonAuthClient()` e `getAdminAuthClient()` para uso pelos
    endpoints SSR.

- `src/web/features/auth/view/`
  - `components/`
    - `auth.email.form.tsx` (e‑mail + validação)
    - `auth.password.form.tsx` (senha + erros)
    - `auth.signup.form.tsx` (senha + confirmar + termos)
    - `auth.otp.form.tsx` (código OTP + reenvio)
    - `login.modal.tsx` (wrapper SSR)
  - `AuthFlowModal.client.tsx` (island com state → etapas: email | password |
    signup | otp)
  - `login.model.ts` / `login.viewmodel.ts` (já existem; serão expandidos para
    suportar a orquestração do fluxo)

- `src/web/shared/auth/`
  - `session.server.ts` (SSR): helpers de cookie (set/clear) e
    `getUserFromRequest(req)` que resolve o usuário via Supabase usando o
    `access_token` do cookie.
  - `session.types.ts`: tipos de sessão (usuário mínimo) e nomes de cookies
    (ex.: `sb.access`, `sb.refresh`).
  - `useAuth.client.ts` (opcional): hook que consulta `/api/auth/session` no
    mount para UI condicional nas islands.

- `src/web/routes/api/auth/` (SSR endpoints Fresh)
  - `check-email.ts` (POST): `{ email }` → { exists: boolean }
  - `sign-in.ts` (POST): `{ email, password }` → set cookies httpOnly →
    `{ ok: true }`
  - `sign-up.ts` (POST): `{ email, password }` → envia OTP → `{ next: "otp" }`
  - `verify-otp.ts` (POST): `{ email, token }` → set cookies → `{ ok: true }`
  - `sign-out.ts` (POST): limpa cookies → `{ ok: true }`
  - `session.ts` (GET): retorna `{ user: { id, email } | null }`

Observações:

- Os endpoints SSR usam `SupabaseClientFactory` no servidor (Deno Deploy) com
  `serviceRoleKey` apenas onde necessário (ex.: `auth.admin.getUserByEmail` em
  `check-email`). Para `sign-in` e `sign-up`, a credencial `anonKey` é
  suficiente (realizada no servidor, não exposta no cliente).
- A function `user` no Supabase pode ser usada em `sign-up` (após criação do
  usuário Auth) para provisionar um registro de perfil adicional. Alternativa:
  chamar o módulo `src/api/user` se preferir.

—

## Sessão e Cookies

- Cookies HTTP‑only, `Secure`, `SameSite=Lax`, `Path=/`:
  - `sb.access`: access_token (JWT) de sessão
  - `sb.refresh`: refresh_token
  - (Opcional) `sb.expires`: timestamp unix de expiração
- Em `/api/auth/sign-in` e `/api/auth/verify-otp`, após obter `session`,
  escrever ambos os cookies.
- `getUserFromRequest(req)` (SSR) lê `sb.access` e chama
  `supabase.auth.getUser(access_token)` para validar e retornar `{ id, email }`.
  Se inválido/expirado, tentar `refresh_token` quando apropriado.
- Logout: sobrescrever cookies com `Max-Age=0`.

—

## Proteção de Rotas (SSR)

- Em `src/web/routes/home.tsx`, no handler `GET`, usar
  `getUserFromRequest(req)`:
  - Sem usuário → `Response.redirect(new URL("/", req.url), 307)`.
  - Com usuário → `ctx.render(vm)`.
- Opcional: Middleware global que redireciona qualquer rota de `/home` caso não
  autenticado (mantendo a lógica concentrada no handler de `home.tsx` já é
  suficiente neste momento).

—

## Validação e Mensagens

- E‑mail: regex básica, normalizar (trim/lowercase), mensagens amigáveis.
- Senha: mínimo 8 caracteres, pelo menos 1 letra e 1 número; mensagens claras.
- OTP: 6 dígitos; reenvio habilitado após um tempo (ex.: 30–60s).
- Erros comuns: credenciais inválidas, rate limit, código inválido/expirado.

—

## Backlog — Histórias de Usuário (US)

- US‑AUTH‑001 — Checar e‑mail
  - Como visitante, quero informar meu e‑mail para o sistema dizer se já tenho
    conta ou se devo me cadastrar.
  - Critérios:
    - Form valida formato de e‑mail e exibe erro inline.
    - POST `/api/auth/check-email` retorna `exists` corretamente.
    - Próxima etapa muda conforme `exists`.

- US‑AUTH‑002 — Login com senha
  - Como usuário existente, quero informar minha senha para entrar e ser
    redirecionado para `/home`.
  - Critérios:
    - Erro de senha inválida exibido no formulário.
    - Em sucesso, cookies de sessão são gravados (HTTP‑only) e ocorre redirect
      `/home`.

- US‑AUTH‑003 — Cadastro com verificação OTP
  - Como novo usuário, quero criar uma conta com e‑mail/senha e confirmar meu
    e‑mail via token OTP.
  - Critérios:
    - POST `/api/auth/sign-up` envia OTP para o e‑mail informado.
    - Tela/etapa de OTP aceita 6 dígitos, valida e permite reenvio.
    - Em sucesso, cookies são gravados e ocorre redirect `/home`.
    - Após sign‑up, executar provisionamento (function `user` ou módulo `user`).

- US‑AUTH‑004 — Sessão persistente e status
  - Como usuário autenticado, quero que o site reconheça minha sessão ao navegar
    e reflita meu estado (ex.: Navbar “Minha Conta”).
  - Critérios:
    - GET `/api/auth/session` retorna `{ user | null }`.
    - Hook `useAuth` (client) reflete status inicial corretamente.

- US‑AUTH‑005 — Proteger `/home`
  - Como visitante, não devo conseguir acessar `/home`; devo ser redirecionado
    para `/`.
  - Critérios:
    - Handler SSR de `/home` redireciona quando não autenticado.
    - Quando autenticado, renderiza normalmente.

- US‑AUTH‑006 — Logout
  - Como usuário autenticado, quero sair e limpar minha sessão.
  - Critérios:
    - POST `/api/auth/sign-out` limpa cookies HTTP‑only.
    - Navbar e UI refletem estado “deslogado”.

—

## Tarefas Técnicas (com locais)

1. Domain (web)

- `src/web/features/auth/domain/auth.repository.ts`: estender interface conforme
  acima.
- `src/web/features/auth/domain/auth.service.ts`: implementar validações e
  orquestração (email→senha/novo→otp).
- `src/web/features/auth/domain/entities/auth.entity.ts`: adicionar tipos
  `AuthEmail`, `AuthCredentials`, `OtpCode`, `SessionUser`.

2. Data (web)

- `src/web/features/auth/data/auth.repository.ts`: implementar interface
  chamando os endpoints SSR (`/api/auth/*`) com `fetch`.

3. SSR Endpoints (web)

- `src/web/routes/api/auth/check-email.ts`: usa
  `SupabaseClientFactory.withConfig({ serviceRoleKey })` para
  `auth.admin.getUserByEmail` ou function `user`.
- `src/web/routes/api/auth/sign-in.ts`: `auth.signInWithPassword`; escrever
  cookies `sb.access` e `sb.refresh`.
- `src/web/routes/api/auth/sign-up.ts`: `auth.signUp`; inicia envio OTP;
  provisiona perfil (function `user` após sucesso do sign‑up).
- `src/web/routes/api/auth/verify-otp.ts`: `auth.verifyOtp`; escrever cookies.
- `src/web/routes/api/auth/sign-out.ts`: limpar cookies.
- `src/web/routes/api/auth/session.ts`: obter usuário via `getUserFromRequest`.

4. Sessão (helpers SSR)

- `src/web/shared/auth/session.types.ts`: tipos + nomes de cookies.
- `src/web/shared/auth/session.server.ts`: funções
  `setSessionCookies(res, session)`, `clearSessionCookies(res)`,
  `getUserFromRequest(req)`.

5. UI (view)

- `src/web/features/auth/view/AuthFlowModal.client.tsx`: island com etapas e
  controles de envio/erros.
- `src/web/features/auth/view/components/auth.email.form.tsx`.
- `src/web/features/auth/view/components/auth.password.form.tsx`.
- `src/web/features/auth/view/components/auth.signup.form.tsx`.
- `src/web/features/auth/view/components/auth.otp.form.tsx`.
- Atualizar `src/web/features/auth/view/components/login.modal.tsx` para usar
  `AuthFlowModal.client.tsx`.
- (Opcional) `src/web/shared/auth/useAuth.client.ts` para refletir estado global
  em islands (Navbar).

6. Proteção `/home`

- Atualizar `src/web/routes/home.tsx` (handler GET) para usar
  `getUserFromRequest` e redirecionar quando necessário.

7. Integração com function `user`

- Em `sign-up.ts`, após retorno de usuário do Supabase Auth, chamar a function
  `user` (HTTP) ou reutilizar o módulo `src/api/user` para provisionamento do
  perfil (nome/roles/metadados). Tratar idempotência.

—

## Refinamentos e Decisões

- Chaves Supabase:
  - Deno Deploy: manter `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
    `SUPABASE_SERVICE_ROLE_KEY` como env vars.
  - Endpoints SSR usam `anonKey` por padrão; apenas `check-email` precisa de
    `serviceRoleKey` (ou RPC/Function segura).
- Cookies: HTTP‑only evita acesso JS; leitura/refresh de sessão fica
  centralizada no servidor.
- Segurança: validações e mensagens genéricas em erros de login para evitar
  vazamento (ex.: "Credenciais inválidas").
- Observabilidade: logs mínimos de falhas com correlação (sem dados sensíveis).

—

## Entregáveis por Fase

1. Infra SSR (endpoints + cookies) e Domain/Data
2. UI (AuthFlowModal) com validações e mensagens
3. Proteção `/home` e redirecionamentos
4. Integração function `user` + testes manuais do fluxo completo
5. Ajustes finos (resend OTP, estados de loading, empty states na Navbar)

Este plano mantém o Fresh com SSR por padrão, concentra a lógica sensível no
servidor (cookies e chamadas ao Supabase) e entrega uma experiência de
autenticação clara e segura com Supabase Auth.

—

## Confirmação por E‑mail — OTP vs Link (Compatibilidade)

- Suportamos dois modos de confirmação de e‑mail do Supabase:
  - OTP (código de 6 dígitos), validado via
    `verifyOtp({ email, token, type: 'signup' })`.
  - Link mágico (magic link) que redireciona para uma rota callback do app.

- Comportamento no ambiente local (homolog/desenvolvimento):
  - Forçamos OTP localmente para simplificar testes. Mesmo que exista uma
    variável de redirect configurada com host local (localhost/127.*), o
    `signUp()` não envia `emailRedirectTo`, e o Supabase envia OTP.

- Comportamento em produção/staging (host não local):
  - Se `SUPABASE_EMAIL_REDIRECT_TO` estiver definida com um host não local, o
    `signUp()` envia `options.emailRedirectTo`, habilitando magic link.
  - Implementamos a rota callback do link em `src/web/routes/auth/callback.tsx`,
    que:
    1. Lê `?code=...` do URL.
    2. Chama `supabase.auth.exchangeCodeForSession(code)`.
    3. Seta cookies HTTP‑only e redireciona para `/home`.

- Variáveis de ambiente relevantes:
  - `SUPABASE_EMAIL_REDIRECT_TO`: URL de callback usada em produção/staging
    (ex.: `https://app.seudominio.com/auth/callback`). Para local, manter como
    host local fará o client ignorar e cair em OTP.

- UI/Fluxo:
  - OTP: a island `AuthFlowModal.client.tsx` exibe a etapa “otp” e envia
    `{ action: "verify-otp", email, token }` para o `POST /login`.
  - Link: o usuário clica no link recebido e chega em `/auth/callback`, que cria
    a sessão e redireciona para `/home`.
