import {
  type AppError,
  createAppError,
  createOpenApiDocs,
  type Result,
  result,
} from "../../../core/index.ts";
import { type Context, Hono } from "../../../deps.ts";
import type { IConversationsViewModel } from "./conversations.viewmodel.ts";

type ApiResult<T> = Result<T, AppError>;
type JsonOutput = Record<string, unknown> | Array<Record<string, unknown>>;

export const createConversationsApi = (vm: IConversationsViewModel) => {
  const app = new Hono();
  const docs = createOpenApiDocs({
    title: "Conversations API",
    specUrl: "./openapi.conversations.json",
  });
  app.get("/scalar", docs.scalar);
  app.get("/swagger", docs.swagger);

  app.post("/", async (c: Context) => {
    const body = result.from(
      await safeJson<
        {
          userId?: string;
          anonChatId?: string;
          channel?: string;
          forceNew?: boolean;
        }
      >(
        c,
      ),
    );
    if (body.isError()) return respondError(c, body.ErrorValue());
    const b = body.SuccessValue();
    const open = b.forceNew
      ? await vm.startNew({
        userId: b.userId ?? null,
        anonChatId: b.anonChatId ?? null,
        channel: b.channel ?? "web",
      })
      : await vm.openOrGet({
        userId: b.userId ?? null,
        anonChatId: b.anonChatId ?? null,
        channel: b.channel ?? "web",
      });
    return handleResult(
      c,
      open,
      (conv) => (conv.toSnapshot() as unknown as Record<string, unknown>),
      201,
    );
  });

  app.get("/:id", async (c: Context) => {
    const out = await vm.get(c.req.param("id"));
    return handleResult(
      c,
      out,
      (conv) => (conv.toSnapshot() as unknown as Record<string, unknown>),
    );
  });

  app.patch("/:id", async (c: Context) => {
    const body = result.from(
      await safeJson<
        {
          status?: "open" | "pending" | "closed";
          assignedAgentId?: string | null;
          title?: string | null;
          pinned?: boolean;
          archived?: boolean;
          active?: boolean;
        }
      >(
        c,
      ),
    );
    if (body.isError()) return respondError(c, body.ErrorValue());
    const out = await vm.update({
      id: c.req.param("id"),
      status: body.SuccessValue().status,
      assignedAgentId: body.SuccessValue().assignedAgentId,
      title: body.SuccessValue().title ?? null,
      pinned: body.SuccessValue().pinned,
      archived: body.SuccessValue().archived,
      active: body.SuccessValue().active,
    });
    return handleResult(
      c,
      out,
      (conv) => (conv.toSnapshot() as unknown as Record<string, unknown>),
    );
  });

  app.get("/:id/messages", async (c: Context) => {
    const after = c.req.query("after") ?? undefined;
    const limit = Number(c.req.query("limit") ?? 50);
    const out = await vm.listMessages({
      conversationId: c.req.param("id"),
      limit,
      after,
    });
    return handleResult(
      c,
      out,
      (list) =>
        list.map((
          m,
        ) => (m.toSnapshot() as unknown as Record<string, unknown>)) as Array<
          Record<string, unknown>
        >,
    );
  });

  app.get("/", async (c: Context) => {
    const userId = c.req.query("userId") ?? undefined;
    const anonChatId = c.req.query("anonChatId") ?? undefined;
    const limit = Number(c.req.query("limit") ?? 20);
    if (!userId && !anonChatId) {
      return respondError(
        c,
        createAppError(
          "CHAT_CONV_ACTOR_REQUIRED",
          "userId ou anonChatId obrigatorio",
        ),
      );
    }
    const out = await vm.listForActor({
      userId: userId ?? null,
      anonChatId: anonChatId ?? null,
      limit,
    });
    return handleResult(
      c,
      out,
      (list) =>
        list.map((
          conv,
        ) => (conv.toSnapshot() as unknown as Record<string, unknown>)),
    );
  });

  app.post("/:id/messages", async (c: Context) => {
    const body = result.from(
      await safeJson<
        {
          senderId?: string | null;
          senderRole: "user" | "agent" | "system";
          content: string;
          contentType?: string;
          metadata?: Record<string, unknown>;
        }
      >(
        c,
      ),
    );
    if (body.isError()) return respondError(c, body.ErrorValue());
    const b = body.SuccessValue();
    const out = await vm.sendMessage({
      conversationId: c.req.param("id"),
      senderId: b.senderId ?? null,
      senderRole: b.senderRole,
      content: b.content,
      contentType: b.contentType ?? "text",
      metadata: b.metadata,
    });
    return handleResult(
      c,
      out,
      (m) => (m.toSnapshot() as unknown as Record<string, unknown>),
      201,
    );
  });

  return app;
};

const safeJson = async <T>(c: Context): Promise<Result<T, AppError>> => {
  try {
    return result.Success(await c.req.json<T>()).unwrap();
  } catch (e) {
    return result.Error(
      createAppError(
        "CHAT_INVALID_JSON",
        e instanceof Error ? e.message : "json invalido",
      ),
    ).unwrap();
  }
};

const handleResult = <T>(
  c: Context,
  out: ApiResult<T>,
  map: (v: T) => JsonOutput,
  status = 200,
) => {
  const r = result.from(out);
  if (r.isError()) return respondError(c, r.ErrorValue());
  return c.json(map(r.SuccessValue()), { status });
};

const respondError = (c: Context, err: AppError) =>
  c.json(
    { code: err.code, message: err.message, details: err.details ?? null },
    { status: err.status ?? 400 },
  );
