export const orderCountersOpenApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "Order Counters API",
    description:
      "API para consultar e atualizar contadores agregados de pedidos por status.",
    version: "1.0.0",
  },
  tags: [
    {
      name: "OrderCounters",
      description: "Operacoes para contadores de pedidos.",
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
        tags: ["OrderCounters"],
        summary: "Lista contadores ativos.",
        responses: {
          "200": {
            description: "Lista de contadores retornada.",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: {
                    $ref: "#/components/schemas/OrderCounters",
                  },
                },
              },
            },
          },
          "500": { $ref: "#/components/responses/InternalError" },
        },
      },
      post: {
        tags: ["OrderCounters"],
        summary: "Cria novo contador de pedidos.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CreateOrderCountersRequest",
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Contador criado.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/OrderCounters",
                },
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
        tags: ["OrderCounters"],
        summary: "Busca contadores por status (case insensitive).",
        parameters: [
          {
            name: "name",
            in: "query",
            description: "Trecho do status (alias q).",
            schema: { type: "string" },
          },
          {
            name: "q",
            in: "query",
            description: "Trecho do status.",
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
                  items: {
                    $ref: "#/components/schemas/OrderCounters",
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
        {
          $ref: "#/components/parameters/OrderCountersId",
        },
      ],
      get: {
        tags: ["OrderCounters"],
        summary: "Recupera contador especifico.",
        responses: {
          "200": {
            description: "Contador retornado.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/OrderCounters",
                },
              },
            },
          },
          "404": { $ref: "#/components/responses/NotFound" },
          "500": { $ref: "#/components/responses/InternalError" },
        },
      },
      put: {
        tags: ["OrderCounters"],
        summary: "Atualiza contadores agregados.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/UpdateOrderCountersRequest",
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Contador atualizado.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/OrderCounters",
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/BadRequest" },
          "404": { $ref: "#/components/responses/NotFound" },
          "500": { $ref: "#/components/responses/InternalError" },
        },
      },
      delete: {
        tags: ["OrderCounters"],
        summary: "Desativa contador (delete logico).",
        responses: {
          "200": {
            description: "Contador desativado.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/OrderCounters",
                },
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
      OrderCountersId: {
        name: "id",
        in: "path",
        required: true,
        schema: { type: "string", format: "uuid" },
        description: "Identificador do contador.",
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
      OrderCounters: {
        type: "object",
        required: [
          "id",
          "status",
          "totalOrders",
          "totalAmountCents",
          "active",
          "createdAt",
          "updatedAt",
        ],
        properties: {
          id: {
            type: "string",
            format: "uuid",
            description: "Identificador do contador.",
          },
          status: {
            type: "string",
            description: "Status agregado (ex.: pending_payment).",
          },
          totalOrders: {
            type: "integer",
            minimum: 0,
            description: "Total de pedidos nesse status.",
          },
          totalAmountCents: {
            type: "integer",
            minimum: 0,
            description: "Total acumulado em centavos.",
          },
          active: {
            type: "boolean",
            description: "Indica se o registro esta ativo.",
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
          id: "d9fa8180-5c9e-4a40-aec5-3d6b92758a4d",
          status: "pending_payment",
          totalOrders: 5,
          totalAmountCents: 49500,
          active: true,
          createdAt: "2024-03-01T10:00:00Z",
          updatedAt: "2024-03-01T10:00:00Z",
        },
      },
      CreateOrderCountersRequest: {
        type: "object",
        required: ["status", "totalOrders", "totalAmountCents"],
        properties: {
          status: {
            type: "string",
            description: "Status do pedido agregado.",
          },
          totalOrders: {
            type: "integer",
            minimum: 0,
            description: "Total de pedidos.",
          },
          totalAmountCents: {
            type: "integer",
            minimum: 0,
            description: "Total em centavos.",
          },
        },
        example: {
          status: "pending_payment",
          totalOrders: 5,
          totalAmountCents: 49500,
        },
      },
      UpdateOrderCountersRequest: {
        type: "object",
        description:
          "Campos opcionais para atualizar contadores. Id fornecido no path.",
        properties: {
          status: {
            type: "string",
            description: "Novo status agregado.",
          },
          totalOrders: {
            type: "integer",
            minimum: 0,
            description: "Total de pedidos atualizado.",
          },
          totalAmountCents: {
            type: "integer",
            minimum: 0,
            description: "Total em centavos atualizado.",
          },
          active: {
            type: "boolean",
            description: "Permite ativar/desativar contador.",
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
          code: "ORDER_COUNTERS_INVALID_STATUS",
          message: "Status invalido",
          details: null,
        },
      },
    },
  },
} as const;

export type OrderCountersOpenApiDocument = typeof orderCountersOpenApiDocument;
