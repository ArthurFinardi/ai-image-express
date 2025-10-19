# Prompt: Pipeline de Deploy Geral

Você é responsável por criar (ou atualizar) o workflow
`.github/workflows/deploy.yml` que dispara, manualmente, o deploy de todos os
módulos do projeto em sequência. Siga as regras abaixo à risca.

## Objetivo

- Expor um pipeline chamado **Deploy All Modules** que, quando acionado via
  `workflow_dispatch`, despacha cada workflow de deploy existente no repositório
  e aguarda sua conclusão antes de iniciar o próximo.

## Requisitos obrigatórios

1. O workflow deve conter apenas o gatilho `workflow_dispatch` com um input
   obrigatório `ref` (descrição: _Branch ou tag que será utilizada para os
   deploys_, valor padrão `main`).
2. Deve existir um único job chamado `deploy-sequentially` rodando em
   `ubuntu-latest`.
3. O job precisa ter permissões:
   - `contents: read`
   - `actions: write`
4. O job deve executar um único passo utilizando `actions/github-script@v7` com:
   - `env.DEPLOY_REF = ${{ inputs.ref }}`
   - `with.github-token = ${{ github.token }}`
   - Script JavaScript que:
     - Define, na ordem, o array abaixo (sem alterar os nomes):
       ```js
       const workflows = [
         "apply-migrations.yml",
         "agent-deploy.yml",
         "chat_message-deploy.yml",
         "customer_summary-deploy.yml",
         "customers-deploy.yml",
         "order_counters-deploy.yml",
         "order_item-deploy.yml",
         "order_request-deploy.yml",
         "product_summary-deploy.yml",
         "products-deploy.yml",
         "system_log-deploy.yml",
         "user-deploy.yml",
       ];
       ```
     - Calcula `ref` a partir de `env.DEPLOY_REF` (default `main`) e define
       `branch` removendo `refs/heads/` se necessário.
     - Para cada workflow:
       1. Abre um `core.startGroup`.
       2. Usa `github.rest.actions.createWorkflowDispatch` com
          `{ owner, repo, workflow_id, ref }`.
       3. Aguarda iniciar (loop até 30 tentativas, 5s cada) usando
          `github.rest.actions.listWorkflowRuns` filtrando
          `event: "workflow_dispatch"`, `branch`, `per_page: 10` e pegando o
          primeiro run criado após o dispatch.
       4. Se não encontrar run, chama `core.setFailed` com a mensagem
          `Não foi possível localizar a execução de ${workflow_id} após o dispatch.`,
          encerra o grupo e interrompe.
       5. Se encontrar, aguarda concluir usando
          `github.rest.actions.getWorkflowRun` a cada 10s até
          `status === "completed"`.
       6. Se `conclusion !== "success"`, chama `core.setFailed` com a mensagem
          `Workflow ${workflow_id} finalizou com status: ${run.conclusion}.`,
          encerra o grupo e interrompe.
       7. Caso contrário, registra sucesso e fecha o grupo com
          `core.endGroup()`.

## Saída esperada

O workflow deve ser idêntico ao descrito acima, utilizando
`actions/github-script@v7` e garantindo que todos os módulos sejam deployados em
sequência, abortando em caso de falha.
