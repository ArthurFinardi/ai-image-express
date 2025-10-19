export const chatMessageOpenApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "Chat Messages API",
    description:
      "API para administrar mensagens trocadas entre cliente e agente.",
    version: "1.0.0",
  },
  tags: [
    {
      name: "ChatMessages",
      description: "Operacoes para gerenciar mensagens de chat.",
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
        tags: ["ChatMessages"],
        summary: "Lista mensagens ativas ordenadas por criacao.",
        responses: {
          "200": {
            description: "Mensagens retornadas com sucesso.",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: {
                    $ref: "#/components/schemas/ChatMessage",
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
        tags: ["ChatMessages"],
        summary: "Cria nova mensagem de chat.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CreateChatMessageRequest",
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Mensagem criada com sucesso.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ChatMessage",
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
        tags: ["ChatMessages"],
        summary: "Busca mensagens ativas usando trecho do conteudo.",
        parameters: [
          {
            name: "name",
            in: "query",
            description: "Trecho do conteudo a ser buscado (alias q).",
            required: false,
            schema: { type: "string" },
          },
          {
            name: "q",
            in: "query",
            description: "Trecho do conteudo a ser buscado.",
            required: false,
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
                    $ref: "#/components/schemas/ChatMessage",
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
          $ref: "#/components/parameters/ChatMessageId",
        },
      ],
      get: {
        tags: ["ChatMessages"],
        summary: "Recupera mensagem pelo identificador.",
        responses: {
          "200": {
            description: "Mensagem encontrada.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ChatMessage",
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
        tags: ["ChatMessages"],
        summary: "Atualiza conteudo ou audio da mensagem.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/UpdateChatMessageRequest",
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Mensagem atualizada.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ChatMessage",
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
        tags: ["ChatMessages"],
        summary: "Desativa mensagem de chat (delete logico).",
        responses: {
          "200": {
            description: "Mensagem desativada.",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ChatMessage",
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
      ChatMessageId: {
        name: "id",
        in: "path",
        required: true,
        schema: { type: "string", format: "uuid" },
        description: "Identificador da mensagem.",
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
        description: "Mensagem nao encontrada.",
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
      ChatMessage: {
        type: "object",
        required: [
          "id",
          "customerId",
          "orderId",
          "role",
          "content",
          "audioUrl",
          "active",
          "createdAt",
          "updatedAt",
        ],
        properties: {
          id: {
            type: "string",
            format: "uuid",
            description: "Identificador unico da mensagem.",
          },
          customerId: {
            type: "string",
            format: "uuid",
            description: "Identificador do cliente.",
          },
          orderId: {
            type: "string",
            format: "uuid",
            description: "Identificador do pedido relacionado.",
          },
          role: {
            type: "string",
            enum: ["agent", "customer", "system"],
            description: "Papel de quem enviou a mensagem.",
          },
          content: {
            type: "string",
            description: "Conteudo textual enviado.",
          },
          audioUrl: {
            type: "string",
            nullable: true,
            description: "URL do audio associado se existir.",
          },
          active: {
            type: "boolean",
            description: "Indica se a mensagem esta ativa.",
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
          id: "33333333-3333-3333-3333-333333333333",
          customerId: "11111111-1111-1111-1111-111111111111",
          orderId: "22222222-2222-2222-2222-222222222222",
          role: "agent",
          content: "Ola, seu atendimento iniciou.",
          audioUrl: null,
          active: true,
          createdAt: "2024-02-02T14:25:10Z",
          updatedAt: "2024-02-02T14:25:10Z",
        },
      },
      CreateChatMessageRequest: {
        type: "object",
        required: ["customerId", "orderId", "role", "content"],
        properties: {
          customerId: {
            type: "string",
            format: "uuid",
            description: "Cliente relacionado.",
          },
          orderId: {
            type: "string",
            format: "uuid",
            description: "Pedido relacionado.",
          },
          role: {
            type: "string",
            enum: ["agent", "customer", "system"],
            description: "Papel de quem envia.",
          },
          content: {
            type: "string",
            description: "Conteudo textual da mensagem.",
          },
          audioUrl: {
            type: "string",
            nullable: true,
            description: "URL do audio se existir.",
          },
        },
        example: {
          customerId: "11111111-1111-1111-1111-111111111111",
          orderId: "22222222-2222-2222-2222-222222222222",
          role: "agent",
          content: "Ola, estou verificando seu pedido.",
        },
      },
      UpdateChatMessageRequest: {
        type: "object",
        description:
          "Campos opcionais para alterar conteudo ou audio. Id fornecido no path.",
        properties: {
          content: {
            type: "string",
            description: "Novo conteudo textual.",
          },
          audioUrl: {
            type: "string",
            nullable: true,
            description: "Nova URL de audio.",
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
            description: "Descricao legivel.",
          },
          details: {
            nullable: true,
            description: "Informacoes adicionais.",
          },
        },
        example: {
          code: "CHAT_MESSAGE_INVALID_CONTENT",
          message: "Conteudo obrigatorio",
          details: null,
        },
      },
    },
  },
} as const;

export type ChatMessageOpenApiDocument = typeof chatMessageOpenApiDocument;
