# Objetivo
Recriar a estrutura de diretorios do projeto para suportar o setup arquitetural atual sem incluir arquivos ou conteudo adicional.

# Instrucao
1. Dentro da raiz do repositorio, crie as seguintes pastas (preservando hierarquia e nomes exatos):
   - `src`
   - `src/core`
   - `src/core/helpers`
   - `src/core/adapters`
   - `src/core/infrastructure`
   - `src/core/infrastructure/configs`
   - `src/core/infrastructure/db`
   - `src/modules`
   - `src/modules/products`
   - `src/modules/products/domain`
   - `src/modules/products/domain/entities`
   - `src/modules/products/domain/repositories`
   - `src/modules/products/domain/services`
   - `src/modules/products/data`
   - `src/modules/products/data/datasource`
   - `src/modules/products/data/model`
   - `src/modules/products/presenter`
   - `src/modules/products/presenter/api`
   - `src/modules/products/presenter/function`

# Checagem
- Confirme que nenhuma pasta adicional foi criada.
- Verifique que nenhuma pasta contem arquivos ou subpastas nao listados acima.
