export const userOpenApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "Users API",
    description:
      "API para gerenciamento de usuarios internos da Image Express IA.",
    version: "1.0.0",
  },
  tags: [
    {
      name: "Users",
      description: "Operacoes para cadastro e manutencao de usuarios.",
    },
  ],
  servers: [
    {
      url: ".",
      description: "Servidor atual",
    },
  ],
  paths: {
    "/": {
      get: {
        tags: ["Users"],
        summary: "Lista usuarios ativos.",
        responses: {
          "200": {
            description: "Usuarios retornados.",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/User" },
                },
              },
            },
          },
          "500": { $ref: "#/components/responses/InternalError" },
        },
      },
      post: {
        tags: ["Users"],
        summary: "Cria um novo usuario.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CreateUserRequest",
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Usuario criado.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/User" },
              },
            },
          },
          "400": { $ref: "#/components/responses/BadRequest" },
          "500": { $ref: "#/components/responses/InternalError" },
        },
      },
    },
    "/search": {
      get: {
        tags: ["Users"],
        summary: "Busca usuarios pelo nome.",
        parameters: [
          {
            name: "name",
            in: "query",
            description: "Trecho do nome (alias q).",
            schema: { type: "string" },
          },
          {
            name: "q",
            in: "query",
            description: "Trecho do nome.",
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": {
            description: "Resultados retornados.",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: {
                    $ref: "#/components/schemas/User",
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/BadRequest" },
          "500": { $ref: "#/components/responses/InternalError" },
        },
      },
    },
    "/{id}": {
      parameters: [
        { $ref: "#/components/parameters/UserId" },
      ],
      get: {
        tags: ["Users"],
        summary: "Recupera usuario pelo id.",
        responses: {
          "200": {
            description: "Usuario encontrado.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/User" },
              },
            },
          },
          "404": { $ref: "#/components/responses/NotFound" },
          "500": { $ref: "#/components/responses/InternalError" },
        },
      },
      put: {
        tags: ["Users"],
        summary: "Atualiza usuario existente.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/UpdateUserRequest",
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Usuario atualizado.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/User" },
              },
            },
          },
          "400": { $ref: "#/components/responses/BadRequest" },
          "404": { $ref: "#/components/responses/NotFound" },
          "500": { $ref: "#/components/responses/InternalError" },
        },
      },
      delete: {
        tags: ["Users"],
        summary: "Desativa usuario (delete logico).",
        responses: {
          "200": {
            description: "Usuario desativado.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/User" },
              },
            },
          },
          "404": { $ref: "#/components/responses/NotFound" },
          "500": { $ref: "#/components/responses/InternalError" },
        },
      },
    },
  },
  components: {
    parameters: {
      UserId: {
        name: "id",
        in: "path",
        required: true,
        schema: { type: "string", format: "uuid" },
        description: "Identificador do usuario.",
      },
    },
    responses: {
      BadRequest: {
        description: "Requisicao invalida.",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/ErrorResponse" },
          },
        },
      },
      NotFound: {
        description: "Recurso nao encontrado.",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/ErrorResponse" },
          },
        },
      },
      InternalError: {
        description: "Erro inesperado.",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/ErrorResponse" },
          },
        },
      },
    },
    schemas: {
      User: {
        type: "object",
        required: [
          "id",
          "name",
          "email",
          "roles",
          "active",
          "createdAt",
          "updatedAt",
          "lastLoginAt",
        ],
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string" },
          email: { type: "string", format: "email" },
          roles: {
            type: "array",
            items: { type: "string" },
          },
          active: { type: "boolean" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
          lastLoginAt: {
            type: "string",
            format: "date-time",
            nullable: true,
          },
        },
        example: {
          id: "55555555-5555-5555-5555-555555555555",
          name: "Joao Henrique",
          email: "admin@imageexpress.ai",
          roles: [
            "clients",
            "orders",
            "integrations",
            "products",
            "agents",
            "chat",
            "logs",
          ],
          active: true,
          createdAt: "2023-11-01T09:30:00Z",
          updatedAt: "2024-02-01T10:00:00Z",
          lastLoginAt: "2024-02-02T08:15:00Z",
        },
      },
      CreateUserRequest: {
        type: "object",
        required: ["name", "email", "roles"],
        properties: {
          name: { type: "string" },
          email: { type: "string", format: "email" },
          roles: {
            type: "array",
            minItems: 1,
            items: { type: "string" },
          },
          active: { type: "boolean" },
          lastLoginAt: {
            type: "string",
            format: "date-time",
            nullable: true,
          },
        },
        example: {
          name: "Joao Henrique",
          email: "admin@imageexpress.ai",
          roles: ["clients", "orders"],
          active: true,
        },
      },
      UpdateUserRequest: {
        type: "object",
        description:
          "Campos opcionais para atualizar usuario. Id informado no path.",
        properties: {
          name: { type: "string" },
          email: { type: "string", format: "email" },
          roles: {
            type: "array",
            items: { type: "string" },
          },
          active: { type: "boolean" },
          lastLoginAt: {
            type: "string",
            format: "date-time",
            nullable: true,
          },
        },
      },
      ErrorResponse: {
        type: "object",
        required: ["code", "message"],
        properties: {
          code: { type: "string" },
          message: { type: "string" },
          details: { nullable: true },
        },
        example: {
          code: "USER_INVALID_EMAIL",
          message: "Email invalido",
          details: null,
        },
      },
    },
  },
} as const;

export type UserOpenApiDocument = typeof userOpenApiDocument;
