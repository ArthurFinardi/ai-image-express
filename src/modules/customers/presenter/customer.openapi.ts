export const customerOpenApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "Customers API",
    description:
      "API para gerenciamento de clientes incluindo criacao, listagem, atualizacao e desativacao.",
    version: "1.0.0",
  },
  tags: [
    {
      name: "Customers",
      description: "Operacoes relacionadas a clientes.",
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
        tags: ["Customers"],
        summary: "Lista clientes ativos ordenados pelo nome.",
        responses: {
          "200": {
            description: "Lista de clientes retornada com sucesso.",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: {
                    $ref: "#/components/schemas/Customer",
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
        tags: ["Customers"],
        summary: "Cria um novo cliente.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CreateCustomerRequest",
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Cliente criado com sucesso.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/Customer",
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
        tags: ["Customers"],
        summary: "Busca clientes ativos por trecho do nome.",
        parameters: [
          {
            name: "name",
            in: "query",
            description: "Termo parcial do nome (alias q).",
            schema: { type: "string" },
          },
          {
            name: "q",
            in: "query",
            description: "Termo parcial do nome.",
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
                    $ref: "#/components/schemas/Customer",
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
          $ref: "#/components/parameters/CustomerId",
        },
      ],
      get: {
        tags: ["Customers"],
        summary: "Busca cliente pelo identificador.",
        responses: {
          "200": {
            description: "Cliente encontrado.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/Customer",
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
        tags: ["Customers"],
        summary: "Atualiza dados do cliente.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/UpdateCustomerRequest",
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Cliente atualizado.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/Customer",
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
        tags: ["Customers"],
        summary: "Desativa cliente (delete logico).",
        responses: {
          "200": {
            description: "Cliente desativado.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/Customer",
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
      CustomerId: {
        name: "id",
        in: "path",
        required: true,
        schema: { type: "string", format: "uuid" },
        description: "Identificador do cliente.",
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
      Customer: {
        type: "object",
        required: [
          "id",
          "externalRef",
          "name",
          "email",
          "phone",
          "active",
          "createdAt",
          "updatedAt",
        ],
        properties: {
          id: {
            type: "string",
            format: "uuid",
            description: "Identificador do cliente.",
          },
          externalRef: {
            type: "string",
            description: "Referencia externa do CRM.",
          },
          name: {
            type: "string",
            description: "Nome completo do cliente.",
          },
          email: {
            type: "string",
            format: "email",
            description: "Email principal.",
          },
          phone: {
            type: "string",
            description: "Telefone de contato.",
          },
          active: {
            type: "boolean",
            description: "Indica se o cliente esta ativo.",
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
          externalRef: "CRM-4582",
          name: "Maria Oliveira",
          email: "maria.oliveira@example.com",
          phone: "+55 11 91234-5678",
          active: true,
          createdAt: "2024-01-15T13:45:00Z",
          updatedAt: "2024-01-20T09:12:00Z",
        },
      },
      CreateCustomerRequest: {
        type: "object",
        required: ["externalRef", "name", "email", "phone"],
        properties: {
          externalRef: {
            type: "string",
            description: "Identificador externo (CRM).",
          },
          name: {
            type: "string",
            description: "Nome completo.",
          },
          email: {
            type: "string",
            format: "email",
            description: "Email principal.",
          },
          phone: {
            type: "string",
            description: "Telefone de contato.",
          },
        },
        example: {
          externalRef: "CRM-4582",
          name: "Maria Oliveira",
          email: "maria.oliveira@example.com",
          phone: "+55 11 91234-5678",
        },
      },
      UpdateCustomerRequest: {
        type: "object",
        description: "Campos opcionais para atualizacao. Id informado no path.",
        properties: {
          externalRef: {
            type: "string",
            description: "Nova referencia externa.",
          },
          name: {
            type: "string",
            description: "Novo nome do cliente.",
          },
          email: {
            type: "string",
            format: "email",
            description: "Novo email.",
          },
          phone: {
            type: "string",
            description: "Novo telefone.",
          },
          active: {
            type: "boolean",
            description: "Atualiza flag de atividade.",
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
            description: "Descricao legivel.",
          },
          details: {
            nullable: true,
            description: "Informacoes adicionais sobre o erro.",
          },
        },
        example: {
          code: "CUSTOMER_INVALID_NAME",
          message: "Nome obrigatorio",
          details: null,
        },
      },
    },
  },
} as const;

export type CustomerOpenApiDocument = typeof customerOpenApiDocument;
