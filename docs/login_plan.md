Visão Geral

Definir uma camada de autenticação completa (cadastro, login, recuperação e
troca de senha) modularizada em src/web/features/auth. Integrar com a API
existente de usuários (src/api/user) para cadastro, validação de credenciais e
atualização de dados. Garantir proteção de rotas: /login e /signup públicas;
/home somente com sessão ativa. Principais Entregas

Feature Auth (src/web/features/auth)

models: payloads de login/cadastro/recuperação/senha nova e modelo de sessão.
services: wrappers HTTP usando o módulo user (prefira reusar helpers de
src/api/user ou criar um client dedicado em
src/web/shared/services/api.client.ts). viewmodels: gerar estados para páginas
LoginView, SignupView, ForgotPasswordView, ResetPasswordView. views: páginas em
view/*.view.tsx com formulários usando Tailwind/daisyUI. state/hooks:
useAuthState, useAuthGuard para consumo nas rotas. Gestão de Sessão

Definir onde armazenar o token (cookie HTTP-only via API? storage client? ideal:
cookie + middleware). Criar utilitário em src/web/shared/session/session.ts
(leitura/escrita de cookies, helpers para saber se usuário está autenticado no
SSR). Se usar Fresh handlers, realizar verificação no handler.GET das rotas
privadas (/home) e redirecionar via Response.redirect. Novas Rotas

/login, /signup, /forgot-password, /reset-password, /home. Atualizar
fresh.gen.ts (auto) e criar handlers para GET/POST quando necessário. Para
formulários, usar handler.POST com FormData ou via fetch client-side (definir a
abordagem). Integração com API

Confirmar endpoints no módulo user (provavelmente POST /api/user, POST
/api/user/login, etc.). Garantir que tasks/permissions (CORS, headers) estejam
configuradas. Criar cliente compartilhado (fetch wrapper) para reutilizar nos
serviços. Proteção de Rotas

Middleware ou guard: em Fresh podemos usar handlers com ctx.state ou
ctx.renderNotFound. Exemplo: routes/home.tsx → handler GET verifica sessão; se
não autenticado, return Response.redirect("/login"). Atualizar a página atual /
para redirecionar conforme estado de sessão (ex.: se logado, envia para /home).
Testes e Documentação

Adicionar prompt interno (ex.: docs/prompts/22-auth_module.md) descrevendo
setup. Validar fluxo com deno task web -- --run. (Opcional) Escrever testes
unitários para services (usando assertEquals). Considerações Extras

Precisaremos de um mecanismo de hashing/validar senha na API (confirmar com
backend). Avaliar UX de email de recuperação (simulação vs. real). Se for
simulado, exibir token na tela ou armazenar em memória. Cuidar do i18n/mensagens
(usar português consistente com o projeto). Manter a arquitetura modular atual:
cada view com viewmodel/estado, sem quebrar padrão.

Próximos passos: 1) mapear endpoints da API user, 2) definir esquema de sessão
(cookies/tokens), 3) desenhar estrutura de pastas features/auth, 4) criar rotas
e guards iniciais.
