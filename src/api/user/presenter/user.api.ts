import {
  type AppError,
  createAppError,
  createOpenApiDocs,
  type Result,
  result,
} from "../../../core/index.ts";
import { type Context, Hono } from "../../../deps.ts";
import type { User, UserSnapshot } from "../domain/index.ts";
import type {
  CreateUserRequest,
  IUserViewModel,
  UpdateUserRequest,
} from "./user.viewmodel.ts";
import { userOpenApiDocument } from "./user.openapi.ts";

type ApiResult<T> = Result<T, AppError>;
type JsonOutput = Record<string, unknown> | Array<Record<string, unknown>>;

/**
 * Cria rotas HTTP para usuarios.
 * Exemplo de uso:
 * ```ts
 * const app = createUserApi(viewModel);
 * ```
 */
export const createUserApi = (viewModel: IUserViewModel): Hono => {
  const app = new Hono();
  const docs = createOpenApiDocs({
    title: "Users API",
    specUrl: "./openapi.json",
  });

  app.get("/openapi.json", (c: Context) => c.json(userOpenApiDocument));
  app.get("/scalar", docs.scalar);
  app.get("/swagger", docs.swagger);

  app.get("/", async (c: Context) => {
    const outcome = await viewModel.list();
    return handleResult<User[]>(
      c,
      outcome,
      (list) => list.map((user) => toUserJson(user.toSnapshot())),
    );
  });

  app.get("/search", async (c: Context) => {
    const term = c.req.query("name") ?? c.req.query("q") ?? "";
    const outcome = await viewModel.findByName(term);
    return handleResult<User[]>(
      c,
      outcome,
      (list) => list.map((user) => toUserJson(user.toSnapshot())),
    );
  });

  app.get("/by-email", async (c: Context) => {
    const email = c.req.query("email") ?? "";
    if (!email) {
      return respondError(
        c,
        createAppError("USER_INVALID_EMAIL", "Email obrigatorio", {
          status: 400,
        }),
      );
    }
    const outcome = await viewModel.getByEmail(email);
    const handled = result.from(outcome);
    if (handled.isError()) {
      const err = handled.ErrorValue();
      // mapeia not found para 404
      if (err.code === "USER_NOT_FOUND") {
        return c.json({ code: err.code, message: err.message, details: null }, {
          status: 404,
        });
      }
      return respondError(c, err);
    }
    const user = handled.SuccessValue();
    return c.json(toUserJson(user.toSnapshot()));
  });

  app.get("/:id", async (c: Context) => {
    const outcome = await viewModel.get(c.req.param("id"));
    return handleResult<User>(
      c,
      outcome,
      (user) => toUserJson(user.toSnapshot()),
    );
  });

  app.post("/", async (c: Context) => {
    const payload = result.from(await parseJson<CreateUserRequest>(c));
    if (payload.isError()) {
      return respondError(c, payload.ErrorValue());
    }
    const outcome = await viewModel.create(payload.SuccessValue());
    return handleResult<User>(
      c,
      outcome,
      (user) => toUserJson(user.toSnapshot()),
      201,
    );
  });

  app.put("/:id", async (c: Context) => {
    const body = result.from(await parseJson<Partial<UpdateUserRequest>>(c));
    if (body.isError()) {
      return respondError(c, body.ErrorValue());
    }
    const outcome = await viewModel.update({
      ...body.SuccessValue(),
      id: c.req.param("id"),
    });
    return handleResult<User>(
      c,
      outcome,
      (user) => toUserJson(user.toSnapshot()),
    );
  });

  app.delete("/:id", async (c: Context) => {
    const outcome = await viewModel.deactivate(c.req.param("id"));
    return handleResult<User>(
      c,
      outcome,
      (user) => toUserJson(user.toSnapshot()),
    );
  });

  return app;
};

const handleResult = <T>(
  c: Context,
  outcome: ApiResult<T>,
  mapper: (value: T) => JsonOutput,
  successStatus = 200,
) => {
  const handled = result.from(outcome);
  if (handled.isError()) {
    return respondError(c, handled.ErrorValue());
  }
  return c.json(mapper(handled.SuccessValue()), { status: successStatus });
};

const respondError = (c: Context, error: AppError) => {
  return c.json(
    {
      code: error.code,
      message: error.message,
      details: error.details ?? null,
    },
    { status: error.status ?? 400 },
  );
};

const parseJson = async <T>(c: Context): Promise<Result<T, AppError>> => {
  try {
    const body = await c.req.json<T>();
    return result.Success<T, AppError>(body).unwrap();
  } catch (error) {
    return result.Error<T, AppError>(
      createAppError(
        "USER_INVALID_JSON",
        error instanceof Error ? error.message : "JSON invalido",
      ),
    ).unwrap();
  }
};

const toUserJson = (
  snapshot: UserSnapshot,
): Record<string, unknown> => ({
  ...snapshot,
  roles: [...snapshot.roles],
});
