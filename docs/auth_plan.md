Para alinhar com os padrões atuais do projeto (vide docs/prompts/10-module.md) o
módulo auth precisa repetir a mesma arquitetura em três camadas (domain → data →
presenter), usar o SupabaseClientFactory de src/core/infra/index.ts e expor um
task.ts/index.ts idêntico ao que já existe em src/api/user. Toda autenticação
(cadastro, login, refresh, reset) deve ser tratada exclusivamente pelo SDK
oficial do Supabase (`supabase.auth.*`). O módulo `user` continua responsável
apenas por dados e configurações adicionais do perfil (metadados, preferências,
roles), nunca por validar senha ou emitir tokens.

Camada Domain (src/api/auth/domain/**)

Entidades: AuthCredentials, SignupRequest, PasswordResetRequest, AuthSession.
Cada uma valida inputs usando os helpers de src/core/helpers (result,
createAppError). Repositório (IAuth.repository.ts): métodos padrão adaptados
para auth: signUp, signIn, signOut, refreshSession, requestPasswordReset,
resetPassword, getSession. Serviço (auth.service.ts): implementa AuthService
chamando o repositório e orquestrando passos extras (ex.: após sign up
bem-sucedido, acionar o módulo user). Inclua validação de email/senha, TTL de
tokens etc. Crie os barrels (entities/index.ts, repositories/index.ts,
services/index.ts, domain/index.ts). Camada Data (src/api/auth/data/**)

Modelos (auth.model.ts): convertem payloads ↔ objetos Supabase (AuthResponse,
UserMetadata, Session). Datasource (auth.datasource.ts): usar
SupabaseClientProvider. Implemente: signUp: client.auth.signUp({ email,
password, options: { data: metadata } }). signIn:
client.auth.signInWithPassword(...). signOut: client.auth.signOut().
refreshSession: client.auth.refreshSession(refresh_token). requestPasswordReset:
client.auth.resetPasswordForEmail(email, { redirectTo }). resetPassword:
client.auth.updateUser({ password }). Sempre traduza os retornos/erros para
Result. Repositório (auth.repository.ts): adapta AuthDataSource →
entidades/domain. Se precisar persistir dados adicionais do usuário, chame a
função Supabase “user” via HTTP (ou importe createUserModule e use o UserService
diretamente). Padrão: após signUp, montar payload e chamar userService.create().
Inclua barrels (model/index.ts, datasource/index.ts, repositories/index.ts,
data/index.ts). Migration: auth não cria tabelas novas (Supabase Auth já
gerencia). No entanto, se precisar de tabela auxiliar (tokens, audit), adicione
SQL em src/api/auth/data/migrations/auth.migration_01.sql. Camada Presenter
(src/api/auth/presenter/**)

ViewModel (auth.viewmodel.ts): expõe métodos signUp, signIn, signOut, etc.,
consumindo AuthService. OpenAPI (auth.openapi.ts): descreve rotas /login,
/signup, /logout, /session, /password/request, /password/reset. API
(auth.api.ts): rotas Hono: POST /signup → chama viewmodel.signUp (ao finalizar,
dispara gravação via módulo user). POST /login POST /logout POST /refresh POST
/password/request POST /password/reset GET /session (consulta cookie/token).
Monte docs com createOpenApiDocs (como em user.api.ts). presenter/index.ts: cria
createAuthModule(provider) instanciando datasource → repository → service →
viewmodel → api. Raiz do módulo (src/api/auth)

index.ts: copie o padrão de src/api/user/index.ts, mudando prefixo para /auth.
Instancie SupabaseClientFactory, aplique createLoggerMiddleware, reescreva o
path para Supabase Functions e exporte authApp / authFetch. task.ts: replica
fluxo do user (flags --deploy, --migrations, server local). Atualize
deploy.script e deno.json ("auth": "deno run --allow-env --allow-net
--allow-read --allow-run --env-file=.env ./src/api/auth/task.ts"). GitHub Action
dedicada (ex.: .github/workflows/auth-deploy.yml) seguindo o template de outros
módulos. Integração com a função user

Após signUp, o serviço AuthService deve pegar o retorno do Supabase (user.id,
user.email, metadata) e chamar o módulo user somente para persistir dados extras
(nome, roles, preferências). Todas as operações sensíveis de autenticação (hash
de senha, tokens, refresh) permanecem no Supabase Auth. Você pode injetar o
UserService no AuthServiceImpl via createAuthModule(provider, { userService }).
Se não quiser acoplar diretamente, exponha chamada HTTP interna para a function
user (endpoint /user). Para login, use SupabaseClientFactory.withConfig({
anonKey }) (não service role). Para operações administrativas (reset password
pelo admin), use serviceRoleKey. Sessão e cookies

O módulo auth deve padronizar o retorno (por exemplo, enviar access_token,
refresh_token, expires_at) e, se o front optar por cookies HTTP-only, gerar
Set-Cookie no presenter. Defina helpers para serializar cookies em
src/core/helpers. Documente o formato da sessão em auth.viewmodel.ts para o
front web consumir (SessionViewModel).

Interface web (/login)

- A rota `/login` utiliza componentes em
  `src/web/features/auth/view/components/`.
- Navbar fixa no topo exibindo “Image Express AI”.
- Formulário centralizado com campos de e-mail, senha, botão “Entrar” e links
  para criar conta e recuperar acesso.
- O cartão do formulário usa o mesmo gradient do hero da landing page
  (`linear-gradient(135deg, #FFFFFF 0%, #BEDBFF 35%, #7BF1A8 65%, #FFDA1F 100%)`).
- Rodapé com texto institucional replicando o padrão das demais páginas
  públicas. Documentação e prompts

Crie um prompt interno docs/prompts/22-auth_module.md (seguindo os anteriores)
para descrever esse setup passo a passo (facilita reconstrução futura). Atualize
docs/login_plan.md se surgir endpoint novo ou ajuste de fluxo. Seguindo esse
roteiro você monta o módulo auth totalmente alinhado ao restante do projeto,
reaproveitando a infraestrutura Supabase existente e garantindo que qualquer
função de usuário criada via signUp também seja persistida pela função user.
