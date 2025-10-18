# Objetivo
Orientar a criacao sequencial dos helpers `errors.ts`, `api_errors.ts` e `result.ts` em `src/core/helpers`, garantindo que o codigo final coincida com a implementacao atual, incluindo comentarios e exemplos de uso.

# Instrucoes
1. Crie `src/core/helpers/errors.ts` com:
   - Interfaces `AppError` e `AppErrorOptions`.
   - Funcao `createAppError` retornando objeto com `code`, `message`, `status`, `cause`, `details` e comentario JSDoc contendo descricao + bloco `Exemplo de uso`.
   - Funcao `isAppError` como type guard, com comentario JSDoc e exemplo.
   - Interface `NormalizeAppErrorOptions` estendendo `AppErrorOptions` e com campos opcionais `code` e `message`.
   - Funcao `normalizeAppError` convertendo qualquer valor desconhecido em `AppError`, utilizando `createAppError` e preservando `cause`; inclua comentario JSDoc com exemplo.
   - Comentarios em portugues brasileiro, apenas caracteres ASCII.
2. Crie `src/core/helpers/api_errors.ts` com:
   - Import de `createAppError` e `normalizeAppError` (ambos) e import de tipo para `AppError`.
   - Interface `ApiErrorOptions` documentada com JSDoc.
   - Classe `ApiErrors` contendo metodos estaticos para cada status padrao (`badRequest`, `unauthorized`, `forbidden`, `notFound`, `methodNotAllowed`, `conflict`, `gone`, `preconditionFailed`, `unsupportedMediaType`, `unprocessableEntity`, `tooManyRequests`, `internal`, `notImplemented`, `badGateway`, `serviceUnavailable`, `gatewayTimeout`, `custom`) e o utilitario `fromUnknown`.
   - Cada metodo deve delegar para o helper privado `create`, manter o mesmo `defaultCode`, `status` e assinatura, e possuir comentario JSDoc com descricao e bloco `Exemplo de uso` (em ASCII).
   - O metodo `fromUnknown` deve usar `normalizeAppError`, aceitar fallback opcional com `code`, `status`, `message`, `details` e possuir exemplo.
   - Garanta que o metodo privado `create` preserve `options?.details` e `options?.cause`.
3. Atualize/Crie `src/core/helpers/result.ts` para:
   - Importar `AppError` via import de tipo.
   - Exportar `Result<T>` como uniao de `Success<T>` e `Failure<T>`.
   - `Success<T>` com propriedade `ok = true as const`, construtor armazenando `value`, metodos `isSuccess`/`isError` com type guards, comentarios JSDoc e exemplos de uso.
   - `Failure<T>` com `ok = false as const`, construtor recebendo `AppError`, metodos `isSuccess`/`isError` documentados com exemplos (usando `createAppError`).
   - Helpers internos `success`, `error`, `isSuccess`, `isError`, `value` com comentarios JSDoc e exemplos; `error` deve aceitar `AppError` e `value` retornar `T | AppError`.
   - Exportar objeto `result` listando os helpers na ordem `success`, `error`, `isSuccess`, `isError`, `value` precedido por comentario JSDoc.
   - Garantir que texto dos comentarios esteja em portugues brasileiro sem acentuacao.

# Checagem
- Confirme que as importacoes e exportacoes correspondem exatamente aos arquivos de referencia.
- Verifique que todos os comentarios possuem bloco `Exemplo de uso` quando aplicavel.
- Cheque que nao ha dependencias externas adicionais ou variacao de assinatura.
