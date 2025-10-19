export const customerSummaryOpenApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "Customer Summary API",
    description: "API para consultar e manter resumos agregados de clientes.",
    version: "1.0.0",
  },
  tags: [
    {
      name: "CustomerSummary",
      description: "Operacoes para resumos de clientes.",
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
        tags: ["CustomerSummary"],
        summary: "Lista resumos ativos ordenados por nome.",
        responses: {
          "200": {
            description: "Lista retornada com sucesso.",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/CustomerSummary" },
                },
              },
            },
          },
          "500": { $ref: "#/components/responses/InternalError" },
        },
      },
      post: {
        tags: ["CustomerSummary"],
        summary: "Cria um novo resumo de cliente.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CreateCustomerSummaryRequest",
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Resumo criado com sucesso.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/CustomerSummary",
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
        tags: ["CustomerSummary"],
        summary: "Busca resumos por trecho do nome.",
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
                    $ref: "#/components/schemas/CustomerSummary",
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
          $ref: "#/components/parameters/CustomerSummaryId",
        },
      ],
      get: {
        tags: ["CustomerSummary"],
        summary: "Busca resumo pelo identificador.",
        responses: {
          "200": {
            description: "Resumo encontrado.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/CustomerSummary",
                },
              },
            },
          },
          "404": { $ref: "#/components/responses/NotFound" },
          "500": { $ref: "#/components/responses/InternalError" },
        },
      },
      put: {
        tags: ["CustomerSummary"],
        summary: "Atualiza dados agregados do resumo.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/UpdateCustomerSummaryRequest",
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Resumo atualizado.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/CustomerSummary",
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
        tags: ["CustomerSummary"],
        summary: "Desativa resumo (delete logico).",
        responses: {
          "200": {
            description: "Resumo desativado.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/CustomerSummary",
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
      CustomerSummaryId: {
        name: "id",
        in: "path",
        required: true,
        schema: { type: "string", format: "uuid" },
        description: "Identificador do resumo.",
      },
    },
    responses: {
      BadRequest: {
        description: "Requisicao invalida.",
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/ErrorResponse",
            },
          },
        },
      },
      NotFound: {
        description: "Recurso nao encontrado.",
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/ErrorResponse",
            },
          },
        },
      },
      InternalError: {
        description: "Erro inesperado.",
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/ErrorResponse",
            },
          },
        },
      },
    },
    schemas: {
      CustomerSummary: {
        type: "object",
        required: [
          "id",
          "customerId",
          "name",
          "email",
          "totalOrders",
          "lastOrderAt",
          "active",
          "createdAt",
          "updatedAt",
        ],
        properties: {
          id: {
            type: "string",
            format: "uuid",
            description: "Identificador do resumo.",
          },
          customerId: {
            type: "string",
            format: "uuid",
            description: "Cliente associado.",
          },
          name: {
            type: "string",
            description: "Nome do cliente.",
          },
          email: {
            type: "string",
            format: "email",
            description: "Email do cliente.",
          },
          totalOrders: {
            type: "integer",
            minimum: 0,
            description: "Quantidade total de pedidos.",
          },
          lastOrderAt: {
            type: "string",
            format: "date-time",
            nullable: true,
            description: "Data do ultimo pedido.",
          },
          active: {
            type: "boolean",
            description: "Indica se o resumo esta ativo.",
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
          id: "11111111-1111-1111-1111-111111111111",
          customerId: "11111111-1111-1111-1111-111111111111",
          name: "Maria Oliveira",
          email: "maria.oliveira@example.com",
          totalOrders: 3,
          lastOrderAt: "2024-02-02T14:22:00Z",
          active: true,
          createdAt: "2024-02-02T14:22:00Z",
          updatedAt: "2024-02-02T14:22:00Z",
        },
      },
      CreateCustomerSummaryRequest: {
        type: "object",
        required: [
          "customerId",
          "name",
          "email",
          "totalOrders",
        ],
        properties: {
          customerId: {
            type: "string",
            format: "uuid",
            description: "Cliente associado.",
          },
          name: {
            type: "string",
            description: "Nome do cliente.",
          },
          email: {
            type: "string",
            format: "email",
            description: "Email do cliente.",
          },
          totalOrders: {
            type: "integer",
            minimum: 0,
            description: "Total de pedidos.",
          },
          lastOrderAt: {
            type: "string",
            format: "date-time",
            nullable: true,
            description: "Data do ultimo pedido.",
          },
        },
        example: {
          customerId: "11111111-1111-1111-1111-111111111111",
          name: "Maria Oliveira",
          email: "maria.oliveira@example.com",
          totalOrders: 3,
          lastOrderAt: "2024-02-02T14:22:00Z",
        },
      },
      UpdateCustomerSummaryRequest: {
        type: "object",
        description:
          "Campos opcionais para atualizar o resumo. O id e informado no path.",
        properties: {
          name: {
            type: "string",
            description: "Novo nome do cliente.",
          },
          email: {
            type: "string",
            format: "email",
            description: "Novo email.",
          },
          totalOrders: {
            type: "integer",
            minimum: 0,
            description: "Total de pedidos atualizado.",
          },
          lastOrderAt: {
            type: "string",
            format: "date-time",
            nullable: true,
            description: "Nova data do ultimo pedido.",
          },
          active: {
            type: "boolean",
            description: "Permite ativar/desativar o resumo.",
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
          code: "CUSTOMER_SUMMARY_INVALID_EMAIL",
          message: "Email invalido",
          details: null,
        },
      },
    },
  },
} as const;

export type CustomerSummaryOpenApiDocument =
  typeof customerSummaryOpenApiDocument;
