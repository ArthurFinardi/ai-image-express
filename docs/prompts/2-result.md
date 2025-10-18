# Objetivo
Gerar o helper `src/core/helpers/result.ts` exatamente como o descrito a seguir: um modulo TypeScript que encapsula sucesso com valor generico e falha sempre representada por `AppError`, incluindo comentarios descritivos e exemplos de uso.

# Instrucoes
1. Adicione um comentario explicativo no topo informando que o helper encapsula o resultado de uma operacao e evita uso de excecoes.
2. Importe `AppError` de `./errors.ts` usando import de tipo.
3. Exporte um alias de tipo chamado `Result<T>` que combine as classes `Success<T>` e `Failure<T>`.
4. Implemente a classe `Success<T>` com:
   - Propriedade publica `readonly ok` inicializada com o literal booleano `true`.
   - Construtor que recebe o valor bem-sucedido `value` (armazenado como `public readonly`).
   - Metodos `isSuccess()` e `isError()` retornando literais `true` e `false`, respectivamente, e utilizando guarda de tipo (`this is ...`).
   - Comentario JSDoc descrevendo a classe como involucro de sucesso.
   - Comentarios JSDoc individuais para cada metodo contendo descricao e um bloco `Exemplo de uso` com snippet TypeScript claro.
5. Implemente a classe `Failure<T>` espelhando a anterior, mudando `ok` para `false`, e armazenando `value` como `AppError`. Inclua comentario JSDoc analogamente e garanta exemplos de uso nos metodos.
6. Crie funcoes auxiliares internas, nao exportadas individualmente, nas seguintes ordens e nomes:
   - `success<T>`: retorna instancia de `Success`.
   - `error<T>`: recebe um `AppError` e retorna instancia de `Failure`.
   - `isSuccess<T>`: retorna resultado de `resultValue.ok`, com comentario informando que e type guard.
   - `isError<T>`: retorna negacao de `resultValue.ok`, com comentario similar.
   - `value<T>`: devolve `T` ou `AppError`, com comentario descrevendo que recupera o payload.
   Cada helper deve receber comentarios JSDoc com descricao e um bloco `Exemplo de uso` que demonstre a chamada esperada.
7. Exporte um objeto constante chamado `result` contendo as funcoes acima exatamente nessa ordem (`success`, `error`, `isSuccess`, `isError`, `value`) e preceda o objeto com comentario JSDoc indicando que centraliza a API do helper.
8. Garanta que todos os comentarios usem apenas ASCII, e que o arquivo nao contenha nenhum codigo fora dessa especificacao.

# Checagem
- Certifique-se de que a assinatura generica e os nomes de metodos correspondam letra por letra.
- Verifique que as classes e helpers utilizam `as const` onde apropriado para o discriminador `ok`.
- Confirme que o helper importa `AppError` de `./errors.ts` e nao apresenta exportacoes adicionais ou importacoes externas.
