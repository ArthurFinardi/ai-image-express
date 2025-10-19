export const agentOpenApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "Agents API",
    description: "API para gerenciar agentes virtuais utilizados no produto.",
    version: "1.0.0",
  },
  tags: [
    {
      name: "Agents",
      description: "Operacoes para cadastro e manutencao de agentes.",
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
        tags: ["Agents"],
        summary: "Lista agentes ativos ordenados por nome.",
        responses: {
          "200": {
            description: "Lista retornada com sucesso.",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/Agent" },
                },
              },
            },
          },
          "500": { $ref: "#/components/responses/InternalError" },
        },
      },
      post: {
        tags: ["Agents"],
        summary: "Cria um novo agente.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CreateAgentRequest",
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Agente criado.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Agent" },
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
        tags: ["Agents"],
        summary: "Busca agentes pelo nome.",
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
            description: "Resultados da busca.",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/Agent" },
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
        {
          $ref: "#/components/parameters/AgentId",
        },
      ],
      get: {
        tags: ["Agents"],
        summary: "Busca agente pelo identificador.",
        responses: {
          "200": {
            description: "Agente encontrado.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Agent" },
              },
            },
          },
          "404": { $ref: "#/components/responses/NotFound" },
          "500": { $ref: "#/components/responses/InternalError" },
        },
      },
      put: {
        tags: ["Agents"],
        summary: "Atualiza agente existente.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/UpdateAgentRequest",
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Agente atualizado.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Agent" },
              },
            },
          },
          "400": { $ref: "#/components/responses/BadRequest" },
          "404": { $ref: "#/components/responses/NotFound" },
          "500": { $ref: "#/components/responses/InternalError" },
        },
      },
      delete: {
        tags: ["Agents"],
        summary: "Desativa agente (delete logico).",
        responses: {
          "200": {
            description: "Agente desativado.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Agent" },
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
      AgentId: {
        name: "id",
        in: "path",
        required: true,
        schema: { type: "string", format: "uuid" },
        description: "Identificador do agente.",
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
      Agent: {
        type: "object",
        required: [
          "id",
          "name",
          "prompt",
          "active",
          "createdAt",
          "updatedAt",
        ],
        properties: {
          id: {
            type: "string",
            format: "uuid",
            description: "Identificador do agente.",
          },
          name: {
            type: "string",
            description: "Nome de exibicao do agente.",
          },
          prompt: {
            type: "string",
            description: "Prompt base utilizado pelo agente.",
          },
          active: {
            type: "boolean",
            description: "Indica se o agente esta ativo.",
          },
          createdAt: {
            type: "string",
            format: "date-time",
            description: "Timestamp de criacao.",
          },
          updatedAt: {
            type: "string",
            format: "date-time",
            description: "Timestamp da ultima atualizacao.",
          },
        },
        example: {
          id: "44444444-4444-4444-4444-444444444444",
          name: "Aurora",
          prompt: "Voce e Aurora, agente virtual...",
          active: true,
          createdAt: "2023-12-10T10:00:00Z",
          updatedAt: "2024-01-05T08:00:00Z",
        },
      },
      CreateAgentRequest: {
        type: "object",
        required: ["name", "prompt"],
        properties: {
          name: {
            type: "string",
            description: "Nome do agente.",
          },
          prompt: {
            type: "string",
            description: "Prompt que define o comportamento do agente.",
          },
          active: {
            type: "boolean",
            description: "Define se o agente inicia ativo.",
          },
        },
        example: {
          name: "Aurora",
          prompt: "Voce e Aurora, agente virtual...",
          active: true,
        },
      },
      UpdateAgentRequest: {
        type: "object",
        description:
          "Campos opcionais para atualizar agente. Id informado no path.",
        properties: {
          name: {
            type: "string",
            description: "Novo nome do agente.",
          },
          prompt: {
            type: "string",
            description: "Prompt atualizado.",
          },
          active: {
            type: "boolean",
            description: "Permite ativar ou desativar agente.",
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
          code: "AGENT_INVALID_NAME",
          message: "Nome obrigatorio",
          details: null,
        },
      },
    },
  },
} as const;

export type AgentOpenApiDocument = typeof agentOpenApiDocument;
