export const orderRequestOpenApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "Order Requests API",
    description:
      "API para gerenciamento das solicitacoes de pedidos e cobrancas associadas.",
    version: "1.0.0",
  },
  tags: [
    {
      name: "OrderRequests",
      description: "Operacoes para criar, listar e atualizar pedidos.",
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
        tags: ["OrderRequests"],
        summary: "Lista solicitacoes de pedido ativas.",
        responses: {
          "200": {
            description: "Lista retornada com sucesso.",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: {
                    $ref: "#/components/schemas/OrderRequest",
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
        tags: ["OrderRequests"],
        summary: "Cria nova solicitacao de pedido.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CreateOrderRequest",
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Solicitacao criada com sucesso.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/OrderRequest",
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
        tags: ["OrderRequests"],
        summary: "Busca solicitacoes filtrando por notas.",
        parameters: [
          {
            name: "name",
            in: "query",
            description: "Trecho das notas (alias q).",
            schema: { type: "string" },
          },
          {
            name: "q",
            in: "query",
            description: "Trecho das notas do pedido.",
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
                    $ref: "#/components/schemas/OrderRequest",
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
          $ref: "#/components/parameters/OrderRequestId",
        },
      ],
      get: {
        tags: ["OrderRequests"],
        summary: "Recupera solicitacao especifica.",
        responses: {
          "200": {
            description: "Solicitacao encontrada.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/OrderRequest",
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
        tags: ["OrderRequests"],
        summary: "Atualiza solicitacao existente.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/UpdateOrderRequest",
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Solicitacao atualizada.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/OrderRequest",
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
        tags: ["OrderRequests"],
        summary: "Desativa solicitacao (delete logico).",
        responses: {
          "200": {
            description: "Solicitacao desativada.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/OrderRequest",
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
      OrderRequestId: {
        name: "id",
        in: "path",
        required: true,
        schema: { type: "string", format: "uuid" },
        description: "Identificador da solicitacao.",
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
      OrderRequest: {
        type: "object",
        required: [
          "id",
          "customerId",
          "productId",
          "status",
          "amountCents",
          "asaasChargeId",
          "asaasInvoiceUrl",
          "items",
          "notes",
          "active",
          "createdAt",
          "updatedAt",
        ],
        properties: {
          id: {
            type: "string",
            format: "uuid",
            description: "Identificador da solicitacao.",
          },
          customerId: {
            type: "string",
            format: "uuid",
            description: "Cliente relacionado.",
          },
          productId: {
            type: "string",
            format: "uuid",
            description: "Produto principal relacionado.",
          },
          status: {
            type: "string",
            enum: [
              "pending_payment",
              "paid",
              "canceled",
              "failed",
              "refunded",
            ],
            description: "Status atual da cobranca.",
          },
          amountCents: {
            type: "integer",
            minimum: 1,
            description: "Valor total em centavos.",
          },
          asaasChargeId: {
            type: "string",
            nullable: true,
            description: "Identificador do charge na Asaas.",
          },
          asaasInvoiceUrl: {
            type: "string",
            nullable: true,
            description: "URL da fatura na Asaas.",
          },
          items: {
            type: "array",
            items: {
              $ref: "#/components/schemas/OrderRequestItem",
            },
            description: "Itens associados ao pedido.",
          },
          notes: {
            type: "string",
            nullable: true,
            description: "Observacoes adicionais.",
          },
          active: {
            type: "boolean",
            description: "Indica se a solicitacao esta ativa.",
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
          id: "22222222-2222-2222-2222-222222222222",
          customerId: "11111111-1111-1111-1111-111111111111",
          productId: "00000000-0000-0000-0000-000000000000",
          status: "pending_payment",
          amountCents: 9900,
          asaasChargeId: "ch_8Lf3A7",
          asaasInvoiceUrl: "https://www.asaas.com/i/ch_8Lf3A7",
          items: [
            {
              productId: "00000000-0000-0000-0000-000000000000",
              title: "Plano Voice Express",
              quantity: 1,
              unitPriceCents: 9900,
              totalPriceCents: 9900,
            },
          ],
          notes: "Cliente solicitou ligacao de confirmacao.",
          active: true,
          createdAt: "2024-02-02T14:22:00Z",
          updatedAt: "2024-02-02T14:22:00Z",
        },
      },
      OrderRequestItem: {
        type: "object",
        required: [
          "productId",
          "title",
          "quantity",
          "unitPriceCents",
          "totalPriceCents",
        ],
        properties: {
          productId: {
            type: "string",
            format: "uuid",
            description: "Produto associado.",
          },
          title: {
            type: "string",
            description: "Titulo do item.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            description: "Quantidade do item.",
          },
          unitPriceCents: {
            type: "integer",
            minimum: 1,
            description: "Preco unitario em centavos.",
          },
          totalPriceCents: {
            type: "integer",
            minimum: 1,
            description: "Total do item em centavos.",
          },
        },
      },
      CreateOrderRequest: {
        type: "object",
        required: [
          "customerId",
          "productId",
          "status",
          "amountCents",
          "items",
        ],
        properties: {
          customerId: {
            type: "string",
            format: "uuid",
            description: "Cliente relacionado.",
          },
          productId: {
            type: "string",
            format: "uuid",
            description: "Produto principal.",
          },
          status: {
            type: "string",
            enum: [
              "pending_payment",
              "paid",
              "canceled",
              "failed",
              "refunded",
            ],
            description: "Status inicial.",
          },
          amountCents: {
            type: "integer",
            minimum: 1,
            description: "Valor total em centavos.",
          },
          asaasChargeId: {
            type: "string",
            nullable: true,
            description: "Identificador do charge na Asaas.",
          },
          asaasInvoiceUrl: {
            type: "string",
            nullable: true,
            description: "URL da fatura.",
          },
          items: {
            type: "array",
            minItems: 1,
            items: {
              $ref: "#/components/schemas/OrderRequestItem",
            },
            description: "Lista de itens do pedido.",
          },
          notes: {
            type: "string",
            nullable: true,
            description: "Observacoes adicionais.",
          },
        },
        example: {
          customerId: "11111111-1111-1111-1111-111111111111",
          productId: "00000000-0000-0000-0000-000000000000",
          status: "pending_payment",
          amountCents: 9900,
          items: [
            {
              productId: "00000000-0000-0000-0000-000000000000",
              title: "Plano Voice Express",
              quantity: 1,
              unitPriceCents: 9900,
              totalPriceCents: 9900,
            },
          ],
        },
      },
      UpdateOrderRequest: {
        type: "object",
        description:
          "Campos para atualizar a solicitacao. O id e fornecido no path.",
        properties: {
          status: {
            type: "string",
            enum: [
              "pending_payment",
              "paid",
              "canceled",
              "failed",
              "refunded",
            ],
            description: "Novo status.",
          },
          amountCents: {
            type: "integer",
            minimum: 1,
            description: "Novo valor em centavos.",
          },
          asaasChargeId: {
            type: "string",
            nullable: true,
            description: "Atualiza charge na Asaas.",
          },
          asaasInvoiceUrl: {
            type: "string",
            nullable: true,
            description: "Atualiza URL da nota.",
          },
          notes: {
            type: "string",
            nullable: true,
            description: "Atualiza observacoes.",
          },
          active: {
            type: "boolean",
            description: "Permite reativar ou desativar.",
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
            description: "Descricao legivel do erro.",
          },
          details: {
            nullable: true,
            description: "Detalhes adicionais.",
          },
        },
        example: {
          code: "ORDER_REQUEST_INVALID_AMOUNT",
          message: "Valor deve ser inteiro positivo",
          details: null,
        },
      },
    },
  },
} as const;

export type OrderRequestOpenApiDocument = typeof orderRequestOpenApiDocument;
