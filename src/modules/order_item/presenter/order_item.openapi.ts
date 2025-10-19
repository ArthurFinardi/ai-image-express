export const orderItemOpenApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "Order Items API",
    description:
      "API para administrar itens associados a pedidos e seus produtos.",
    version: "1.0.0",
  },
  tags: [
    {
      name: "OrderItems",
      description: "Operacoes relacionadas aos itens de um pedido.",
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
        tags: ["OrderItems"],
        summary: "Lista itens de pedido ativos.",
        responses: {
          "200": {
            description: "Lista retornada com sucesso.",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: {
                    $ref: "#/components/schemas/OrderItem",
                  },
                },
              },
            },
          },
          "500": {
            $ref: "#/components/responses/InternalError",
          },
        },
      },
      post: {
        tags: ["OrderItems"],
        summary: "Cria novo item vinculado a um pedido.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CreateOrderItemRequest",
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Item criado com sucesso.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/OrderItem",
                },
              },
            },
          },
          "400": {
            $ref: "#/components/responses/BadRequest",
          },
          "500": {
            $ref: "#/components/responses/InternalError",
          },
        },
      },
    },
    "/search": {
      get: {
        tags: ["OrderItems"],
        summary: "Busca itens por trecho do titulo.",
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
            description: "Trecho do titulo do item.",
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": {
            description: "Itens retornados.",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: {
                    $ref: "#/components/schemas/OrderItem",
                  },
                },
              },
            },
          },
          "400": {
            $ref: "#/components/responses/BadRequest",
          },
          "500": {
            $ref: "#/components/responses/InternalError",
          },
        },
      },
    },
    "/{id}": {
      parameters: [
        {
          $ref: "#/components/parameters/OrderItemId",
        },
      ],
      get: {
        tags: ["OrderItems"],
        summary: "Busca item pelo identificador.",
        responses: {
          "200": {
            description: "Item encontrado.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/OrderItem",
                },
              },
            },
          },
          "404": {
            $ref: "#/components/responses/NotFound",
          },
          "500": {
            $ref: "#/components/responses/InternalError",
          },
        },
      },
      put: {
        tags: ["OrderItems"],
        summary: "Atualiza dados do item de pedido.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/UpdateOrderItemRequest",
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Item atualizado.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/OrderItem",
                },
              },
            },
          },
          "400": {
            $ref: "#/components/responses/BadRequest",
          },
          "404": {
            $ref: "#/components/responses/NotFound",
          },
          "500": {
            $ref: "#/components/responses/InternalError",
          },
        },
      },
      delete: {
        tags: ["OrderItems"],
        summary: "Desativa item de pedido.",
        responses: {
          "200": {
            description: "Item desativado.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/OrderItem",
                },
              },
            },
          },
          "404": {
            $ref: "#/components/responses/NotFound",
          },
          "500": {
            $ref: "#/components/responses/InternalError",
          },
        },
      },
    },
  },
  components: {
    parameters: {
      OrderItemId: {
        name: "id",
        in: "path",
        required: true,
        schema: { type: "string", format: "uuid" },
        description: "Identificador do item de pedido.",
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
        description: "Item nao encontrado.",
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
      OrderItem: {
        type: "object",
        required: [
          "id",
          "orderId",
          "productId",
          "title",
          "quantity",
          "unitPriceCents",
          "totalPriceCents",
          "active",
          "createdAt",
          "updatedAt",
        ],
        properties: {
          id: {
            type: "string",
            format: "uuid",
            description: "Identificador do item.",
          },
          orderId: {
            type: "string",
            format: "uuid",
            description: "Identificador do pedido.",
          },
          productId: {
            type: "string",
            format: "uuid",
            description: "Identificador do produto.",
          },
          title: {
            type: "string",
            description: "Titulo ou nome do item.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            description: "Quantidade de unidades.",
          },
          unitPriceCents: {
            type: "integer",
            minimum: 1,
            description: "Preco unitario em centavos.",
          },
          totalPriceCents: {
            type: "integer",
            minimum: 1,
            description: "Preco total em centavos.",
          },
          active: {
            type: "boolean",
            description: "Indica se o item esta ativo.",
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
          id: "77777777-7777-7777-7777-777777777777",
          orderId: "22222222-2222-2222-2222-222222222222",
          productId: "00000000-0000-0000-0000-000000000000",
          title: "Plano Voice Express",
          quantity: 1,
          unitPriceCents: 9900,
          totalPriceCents: 9900,
          active: true,
          createdAt: "2024-03-01T12:00:00Z",
          updatedAt: "2024-03-01T12:00:00Z",
        },
      },
      CreateOrderItemRequest: {
        type: "object",
        required: [
          "orderId",
          "productId",
          "title",
          "quantity",
          "unitPriceCents",
        ],
        properties: {
          orderId: {
            type: "string",
            format: "uuid",
            description: "Pedido associado.",
          },
          productId: {
            type: "string",
            format: "uuid",
            description: "Produto vendido.",
          },
          title: {
            type: "string",
            description: "Titulo do item.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            description: "Quantidade.",
          },
          unitPriceCents: {
            type: "integer",
            minimum: 1,
            description: "Preco unitario em centavos.",
          },
        },
        example: {
          orderId: "22222222-2222-2222-2222-222222222222",
          productId: "00000000-0000-0000-0000-000000000000",
          title: "Plano Voice Express",
          quantity: 1,
          unitPriceCents: 9900,
        },
      },
      UpdateOrderItemRequest: {
        type: "object",
        description:
          "Campos opcionais para atualizacao do item. O id e informado no path.",
        properties: {
          title: {
            type: "string",
            description: "Novo titulo do item.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            description: "Nova quantidade.",
          },
          unitPriceCents: {
            type: "integer",
            minimum: 1,
            description: "Novo preco unitario em centavos.",
          },
          totalPriceCents: {
            type: "integer",
            minimum: 1,
            description: "Novo total em centavos.",
          },
          active: {
            type: "boolean",
            description: "Permite reativar ou desativar o item.",
          },
        },
      },
      ErrorResponse: {
        type: "object",
        required: ["code", "message"],
        properties: {
          code: {
            type: "string",
            description: "Codigo semantico do erro.",
          },
          message: {
            type: "string",
            description: "Mensagem descritiva.",
          },
          details: {
            nullable: true,
            description: "Detalhes adicionais.",
          },
        },
        example: {
          code: "ORDER_ITEM_INVALID_QUANTITY",
          message: "Quantidade deve ser positiva",
          details: null,
        },
      },
    },
  },
} as const;

export type OrderItemOpenApiDocument = typeof orderItemOpenApiDocument;
