import { type OpenAPIDocument } from "../../../core/index.ts";

export const systemLogOpenApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "System Logs API",
    version: "1.0.0",
    description:
      "API para consulta e registro de logs de sistema, com suporte a filtros avançados por nível, fonte, mensagem e intervalo de datas.",
  },
  tags: [
    {
      name: "SystemLogs",
      description: "Operações para leitura e manutenção de logs do sistema.",
    },
  ],
  paths: {
    "/": {
      get: {
        tags: ["SystemLogs"],
        summary: "Lista logs ativos",
        responses: {
          "200": {
            description: "Listado com sucesso",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/SystemLog" },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ["SystemLogs"],
        summary: "Registra novo log",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CreateSystemLogRequest" },
            },
          },
        },
        responses: {
          "201": {
            description: "Log cadastrado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SystemLog" },
              },
            },
          },
        },
      },
    },
    "/search": {
      get: {
        tags: ["SystemLogs"],
        summary: "Busca logs por mensagem",
        parameters: [
          {
            in: "query",
            name: "name",
            schema: { type: "string" },
            description: "Termo de busca (pode utilizar também parâmetro q)",
          },
          {
            in: "query",
            name: "q",
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": {
            description: "Resultado da busca",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/SystemLog" },
                },
              },
            },
          },
        },
      },
    },
    "/filter": {
      get: {
        tags: ["SystemLogs"],
        summary: "Busca logs utilizando filtros avançados",
        parameters: [
          {
            in: "query",
            name: "level",
            schema: {
              type: "string",
              enum: ["info", "error", "warn", "debug"],
            },
          },
          {
            in: "query",
            name: "source",
            schema: { type: "string" },
          },
          {
            in: "query",
            name: "message",
            schema: { type: "string" },
          },
          {
            in: "query",
            name: "from",
            schema: { type: "string", format: "date-time" },
          },
          {
            in: "query",
            name: "to",
            schema: { type: "string", format: "date-time" },
          },
        ],
        responses: {
          "200": {
            description: "Resultado da busca",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/SystemLog" },
                },
              },
            },
          },
        },
      },
    },
    "/{id}": {
      get: {
        tags: ["SystemLogs"],
        summary: "Busca log por ID",
        parameters: [
          {
            in: "path",
            name: "id",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],
        responses: {
          "200": {
            description: "Log encontrado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SystemLog" },
              },
            },
          },
        },
      },
      put: {
        tags: ["SystemLogs"],
        summary: "Atualiza log existente",
        parameters: [
          {
            in: "path",
            name: "id",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/UpdateSystemLogRequest" },
            },
          },
        },
        responses: {
          "200": {
            description: "Log atualizado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SystemLog" },
              },
            },
          },
        },
      },
      delete: {
        tags: ["SystemLogs"],
        summary: "Desativa log",
        parameters: [
          {
            in: "path",
            name: "id",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],
        responses: {
          "200": {
            description: "Log desativado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SystemLog" },
              },
            },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      SystemLog: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          level: {
            type: "string",
            enum: ["info", "error", "warn", "debug"],
          },
          source: { type: "string" },
          message: { type: "string" },
          meta: { type: "object", additionalProperties: true, nullable: true },
          active: { type: "boolean" },
          createdAt: { type: "string", format: "date-time" },
        },
        required: [
          "id",
          "level",
          "source",
          "message",
          "active",
          "createdAt",
        ],
      },
      CreateSystemLogRequest: {
        type: "object",
        properties: {
          level: {
            type: "string",
            enum: ["info", "error", "warn", "debug"],
          },
          source: { type: "string" },
          message: { type: "string" },
          meta: {
            type: "object",
            additionalProperties: true,
            nullable: true,
          },
          active: { type: "boolean" },
          createdAt: { type: "string", format: "date-time" },
        },
        required: ["level", "source", "message"],
      },
      UpdateSystemLogRequest: {
        type: "object",
        properties: {
          level: {
            type: "string",
            enum: ["info", "error", "warn", "debug"],
          },
          source: { type: "string" },
          message: { type: "string" },
          meta: {
            type: "object",
            additionalProperties: true,
            nullable: true,
          },
          active: { type: "boolean" },
        },
      },
    },
  },
} as const satisfies OpenAPIDocument;
