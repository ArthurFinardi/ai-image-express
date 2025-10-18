export const productOpenApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "Products API",
    description:
      "API para gerenciamento de produtos, incluindo criação, listagem, atualização e desativação.",
    version: "1.0.0",
  },
  tags: [
    {
      name: "Products",
      description: "Operações para administrar produtos da plataforma.",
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
        tags: ["Products"],
        summary: "Lista todos os produtos ativos e inativos.",
        responses: {
          "200": {
            description: "Lista de produtos retornada com sucesso.",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: {
                    $ref: "#/components/schemas/Product",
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
        tags: ["Products"],
        summary: "Cria um novo produto.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CreateProductRequest",
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Produto criado com sucesso.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/Product",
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
          $ref: "#/components/parameters/ProductId",
        },
      ],
      get: {
        tags: ["Products"],
        summary: "Busca um produto pelo identificador.",
        responses: {
          "200": {
            description: "Produto encontrado.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/Product",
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
        tags: ["Products"],
        summary: "Atualiza um produto existente.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/UpdateProductRequest",
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Produto atualizado com sucesso.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/Product",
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
        tags: ["Products"],
        summary: "Desativa um produto.",
        responses: {
          "200": {
            description: "Produto desativado com sucesso.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/Product",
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
    "/search": {
      get: {
        tags: ["Products"],
        summary:
          "Busca produtos pelo nome. Suporta correspondencia parcial (case insensitive).",
        parameters: [
          {
            name: "name",
            in: "query",
            required: true,
            description:
              "Termo utilizado para filtrar produtos pelo titulo. Aceita correspondencia parcial.",
            schema: {
              type: "string",
            },
            example: "voice",
          },
        ],
        responses: {
          "200": {
            description: "Lista de produtos que correspondem ao termo.",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: {
                    $ref: "#/components/schemas/Product",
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
  },
  components: {
    parameters: {
      ProductId: {
        name: "id",
        in: "path",
        required: true,
        description: "Identificador único do produto.",
        schema: {
          type: "string",
          format: "uuid",
        },
      },
    },
    responses: {
      BadRequest: {
        description: "Requisição inválida.",
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/ErrorResponse",
            },
          },
        },
      },
      NotFound: {
        description: "Recurso não encontrado.",
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/ErrorResponse",
            },
          },
        },
      },
      InternalError: {
        description: "Erro interno inesperado.",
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
      Product: {
        type: "object",
        required: [
          "id",
          "title",
          "description",
          "priceCents",
          "active",
          "createdAt",
          "updatedAt",
        ],
        properties: {
          id: {
            type: "string",
            format: "uuid",
            description: "Identificador do produto.",
          },
          title: {
            type: "string",
            description: "Título do produto.",
            examples: ["Plano Voice Express"],
          },
          description: {
            type: "string",
            description: "Descrição detalhada do produto.",
            examples: ["Plano com IA para atendimento automatizado."],
          },
          priceCents: {
            type: "integer",
            minimum: 1,
            description: "Preço em centavos de real.",
            examples: [9900],
          },
          active: {
            type: "boolean",
            description: "Indica se o produto está ativo.",
          },
          createdAt: {
            type: "string",
            format: "date-time",
            description: "Timestamp de criação.",
          },
          updatedAt: {
            type: "string",
            format: "date-time",
            description: "Timestamp da última atualização.",
          },
        },
      },
      CreateProductRequest: {
        type: "object",
        required: ["title", "description", "priceCents"],
        properties: {
          title: {
            type: "string",
            description: "Título do produto.",
          },
          description: {
            type: "string",
            description: "Descrição do produto.",
          },
          priceCents: {
            type: "integer",
            minimum: 1,
            description: "Preço em centavos.",
          },
        },
        example: {
          title: "Plano Voice Express",
          description: "Plano com IA para atendimento automatizado.",
          priceCents: 9900,
        },
      },
      UpdateProductRequest: {
        type: "object",
        description:
          "Campos opcionais para atualização do produto. O id é informado no path.",
        properties: {
          title: {
            type: "string",
            description: "Novo título do produto.",
          },
          description: {
            type: "string",
            description: "Nova descrição do produto.",
          },
          priceCents: {
            type: "integer",
            minimum: 1,
            description: "Novo preço em centavos.",
          },
          active: {
            type: "boolean",
            description: "Define se o produto permanece ativo.",
          },
        },
      },
      ErrorResponse: {
        type: "object",
        required: ["code", "message"],
        properties: {
          code: {
            type: "string",
            description: "Código de erro semântico.",
          },
          message: {
            type: "string",
            description: "Descrição legível do erro.",
          },
          details: {
            description: "Informações adicionais sobre o erro.",
            nullable: true,
          },
        },
        example: {
          code: "PRODUCT_INVALID_TITLE",
          message: "Titulo obrigatorio",
          details: null,
        },
      },
    },
  },
} as const;

export type ProductOpenApiDocument = typeof productOpenApiDocument;
