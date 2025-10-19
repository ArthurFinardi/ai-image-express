export const productSummaryOpenApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "Product Summary API",
    description:
      "API para consultar e atualizar resumos agregados de produtos.",
    version: "1.0.0",
  },
  tags: [
    {
      name: "ProductSummary",
      description: "Operacoes de resumo de produtos.",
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
        tags: ["ProductSummary"],
        summary: "Lista resumos ativos ordenados por titulo.",
        responses: {
          "200": {
            description: "Resumos retornados.",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/ProductSummary" },
                },
              },
            },
          },
          "500": { $ref: "#/components/responses/InternalError" },
        },
      },
      post: {
        tags: ["ProductSummary"],
        summary: "Cria um novo resumo de produto.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CreateProductSummaryRequest",
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Resumo criado.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ProductSummary",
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
        tags: ["ProductSummary"],
        summary: "Busca resumos por titulo.",
        parameters: [
          {
            name: "name",
            in: "query",
            description: "Trecho do titulo (alias q).",
            schema: { type: "string" },
          },
          {
            name: "q",
            in: "query",
            description: "Trecho do titulo do produto.",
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
                    $ref: "#/components/schemas/ProductSummary",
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
          $ref: "#/components/parameters/ProductSummaryId",
        },
      ],
      get: {
        tags: ["ProductSummary"],
        summary: "Consulta resumo especifico.",
        responses: {
          "200": {
            description: "Resumo encontrado.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ProductSummary",
                },
              },
            },
          },
          "404": { $ref: "#/components/responses/NotFound" },
          "500": { $ref: "#/components/responses/InternalError" },
        },
      },
      put: {
        tags: ["ProductSummary"],
        summary: "Atualiza resumo de produto.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/UpdateProductSummaryRequest",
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
                  $ref: "#/components/schemas/ProductSummary",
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
        tags: ["ProductSummary"],
        summary: "Desativa resumo (delete logico).",
        responses: {
          "200": {
            description: "Resumo desativado.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ProductSummary",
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
      ProductSummaryId: {
        name: "id",
        in: "path",
        required: true,
        schema: { type: "string", format: "uuid" },
        description: "Identificador do resumo de produto.",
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
      ProductSummary: {
        type: "object",
        required: [
          "id",
          "productId",
          "title",
          "active",
          "totalOrders",
          "revenueCents",
          "createdAt",
          "updatedAt",
        ],
        properties: {
          id: {
            type: "string",
            format: "uuid",
            description: "Identificador do resumo.",
          },
          productId: {
            type: "string",
            format: "uuid",
            description: "Produto relacionado.",
          },
          title: {
            type: "string",
            description: "Titulo do produto.",
          },
          active: {
            type: "boolean",
            description: "Indica se o produto esta ativo.",
          },
          totalOrders: {
            type: "integer",
            minimum: 0,
            description: "Total de pedidos.",
          },
          revenueCents: {
            type: "integer",
            minimum: 0,
            description: "Receita acumulada em centavos.",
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
          id: "00000000-0000-0000-0000-000000000000",
          productId: "00000000-0000-0000-0000-000000000000",
          title: "Plano Voice Express",
          active: true,
          totalOrders: 12,
          revenueCents: 118800,
          createdAt: "2024-02-02T14:22:00Z",
          updatedAt: "2024-02-02T14:22:00Z",
        },
      },
      CreateProductSummaryRequest: {
        type: "object",
        required: ["productId", "title", "totalOrders", "revenueCents"],
        properties: {
          productId: {
            type: "string",
            format: "uuid",
            description: "Produto do resumo.",
          },
          title: {
            type: "string",
            description: "Titulo do produto.",
          },
          totalOrders: {
            type: "integer",
            minimum: 0,
            description: "Total de pedidos.",
          },
          revenueCents: {
            type: "integer",
            minimum: 0,
            description: "Receita em centavos.",
          },
          active: {
            type: "boolean",
            description: "Define se o resumo inicia ativo.",
          },
        },
        example: {
          productId: "00000000-0000-0000-0000-000000000000",
          title: "Plano Voice Express",
          totalOrders: 12,
          revenueCents: 118800,
          active: true,
        },
      },
      UpdateProductSummaryRequest: {
        type: "object",
        description:
          "Campos opcionais para atualizar o resumo. Id informado no path.",
        properties: {
          title: {
            type: "string",
            description: "Novo titulo de exibicao.",
          },
          totalOrders: {
            type: "integer",
            minimum: 0,
            description: "Total de pedidos atualizado.",
          },
          revenueCents: {
            type: "integer",
            minimum: 0,
            description: "Receita atualizada em centavos.",
          },
          active: {
            type: "boolean",
            description: "Permite ativar/desativar resumo.",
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
          code: "PRODUCT_SUMMARY_INVALID_REVENUE",
          message: "Receita deve ser inteiro nao negativo",
          details: null,
        },
      },
    },
  },
} as const;

export type ProductSummaryOpenApiDocument =
  typeof productSummaryOpenApiDocument;
