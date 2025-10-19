import {
  type AppError,
  createAppError,
  createOpenApiDocs,
  type Result,
  result,
} from "../../../core/index.ts";
import { type Context, Hono } from "../../../deps.ts";
import type { SystemLog, SystemLogSnapshot } from "../domain/index.ts";
import type {
  CreateSystemLogRequest,
  ISystemLogViewModel,
  SystemLogFilters,
  UpdateSystemLogRequest,
} from "./system_log.viewmodel.ts";
import { systemLogOpenApiDocument } from "./system_log.openapi.ts";

type ApiResult<T> = Result<T, AppError>;
type JsonOutput =
  | Record<string, unknown>
  | Array<Record<string, unknown>>;

export const createSystemLogApi = (
  viewModel: ISystemLogViewModel,
): Hono => {
  const app = new Hono();
  const docs = createOpenApiDocs({
    title: "System Logs API",
    specUrl: "./openapi.json",
  });

  app.get("/openapi.json", (c: Context) => c.json(systemLogOpenApiDocument));
  app.get("/scalar", docs.scalar);
  app.get("/swagger", docs.swagger);

  app.get("/", async (c: Context) => {
    const outcome = await viewModel.list();
    return handleResult<SystemLog[]>(
      c,
      outcome,
      (list) => list.map((log) => toSystemLogJson(log.toSnapshot())),
    );
  });

  app.get("/search", async (c: Context) => {
    const term = c.req.query("name") ?? c.req.query("q") ?? "";
    const outcome = await viewModel.findByName(term);
    return handleResult<SystemLog[]>(
      c,
      outcome,
      (list) => list.map((log) => toSystemLogJson(log.toSnapshot())),
    );
  });

  app.get("/filter", async (c: Context) => {
    const filtersOutcome = result.from(parseFilters(c));
    if (filtersOutcome.isError()) {
      return respondError(c, filtersOutcome.ErrorValue());
    }
    const outcome = await viewModel.findByFilters(
      filtersOutcome.SuccessValue(),
    );
    return handleResult<SystemLog[]>(
      c,
      outcome,
      (list) => list.map((log) => toSystemLogJson(log.toSnapshot())),
    );
  });

  app.get("/:id", async (c: Context) => {
    const outcome = await viewModel.get(c.req.param("id"));
    return handleResult<SystemLog>(
      c,
      outcome,
      (log) => toSystemLogJson(log.toSnapshot()),
    );
  });

  app.post("/", async (c: Context) => {
    const payload = result.from(
      await parseJson<CreateSystemLogRequest>(c),
    );
    if (payload.isError()) {
      return respondError(c, payload.ErrorValue());
    }
    const outcome = await viewModel.create(payload.SuccessValue());
    return handleResult<SystemLog>(
      c,
      outcome,
      (log) => toSystemLogJson(log.toSnapshot()),
      201,
    );
  });

  app.put("/:id", async (c: Context) => {
    const body = result.from(
      await parseJson<Partial<UpdateSystemLogRequest>>(c),
    );
    if (body.isError()) {
      return respondError(c, body.ErrorValue());
    }
    const outcome = await viewModel.update({
      ...body.SuccessValue(),
      id: c.req.param("id"),
    });
    return handleResult<SystemLog>(
      c,
      outcome,
      (log) => toSystemLogJson(log.toSnapshot()),
    );
  });

  app.delete("/:id", async (c: Context) => {
    const outcome = await viewModel.deactivate(c.req.param("id"));
    return handleResult<SystemLog>(
      c,
      outcome,
      (log) => toSystemLogJson(log.toSnapshot()),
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

const parseJson = async <T>(c: Context) => {
  try {
    const body = await c.req.json<T>();
    return result.Success<T, AppError>(body).unwrap();
  } catch (error) {
    return result.Error<T, AppError>(
      createAppError(
        "SYSTEM_LOG_INVALID_JSON",
        error instanceof Error ? error.message : "JSON invalido",
      ),
    ).unwrap();
  }
};

const parseFilters = (c: Context): Result<SystemLogFilters, AppError> => {
  const level = c.req.query("level") ?? undefined;
  const source = c.req.query("source") ?? undefined;
  const message = c.req.query("message") ?? undefined;
  const createdFrom = c.req.query("from") ?? undefined;
  const createdTo = c.req.query("to") ?? undefined;

  if (
    !level && !source?.trim() && !message?.trim() && !createdFrom && !createdTo
  ) {
    return result.Error<SystemLogFilters, AppError>(
      createAppError(
        "SYSTEM_LOG_INVALID_FILTERS",
        "Informe ao menos um filtro",
      ),
    ).unwrap();
  }

  return result.Success<SystemLogFilters, AppError>({
    level: level as SystemLogFilters["level"],
    source,
    message,
    createdFrom,
    createdTo,
  }).unwrap();
};

const toSystemLogJson = (
  snapshot: SystemLogSnapshot,
) => ({
  ...snapshot,
});
