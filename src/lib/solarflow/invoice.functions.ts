import { createServerFn } from "@tanstack/react-start";
import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import {
  invoiceFileInputSchema,
  parseInvoiceExtraction,
  type InvoiceExtractionResult,
} from "./invoice";

const EXTRACTION_PROMPT = `Extraia os dados da fatura de energia anexa. Não invente nem complete dados por suposição.

Retorne:
- holder: nome completo do titular da unidade consumidora;
- street: logradouro, sem o número;
- number: número do imóvel;
- district: bairro;
- city: cidade;
- state: UF com duas letras;
- cep: CEP;
- utility: nome da distribuidora;
- bill: valor total da fatura atual em reais, usando ponto como separador decimal;
- months: histórico de consumo efetivamente faturado em kWh, com até 12 meses mais recentes.

Em months, use o rótulo de mês/ano impresso na fatura e o consumo de cada mês em kWh. Não confunda consumo com valores monetários, demanda, energia compensada ou geração. Se algum campo de texto não estiver legível, devolva uma string vazia. Se o valor da fatura não estiver legível, devolva 0. Não inclua meses sem consumo legível.`;

const INVOICE_SCHEMA = {
  type: "object",
  properties: {
    holder: { type: "string" },
    street: { type: "string" },
    number: { type: "string" },
    district: { type: "string" },
    city: { type: "string" },
    state: { type: "string" },
    cep: { type: "string" },
    utility: { type: "string" },
    bill: { type: "number" },
    months: {
      type: "array",
      items: {
        type: "object",
        properties: {
          month: { type: "string" },
          kwh: { type: "number" },
        },
        required: ["month", "kwh"],
        additionalProperties: false,
      },
    },
  },
  required: [
    "holder",
    "street",
    "number",
    "district",
    "city",
    "state",
    "cep",
    "utility",
    "bill",
    "months",
  ],
  additionalProperties: false,
};

export const extractInvoiceWithAi = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => invoiceFileInputSchema.parse(input))
  .handler(async ({ data }): Promise<InvoiceExtractionResult> => {
    const dataUrl = `data:${data.fileType};base64,${data.fileData}`;
    let output = "";
    let refused = false;

    try {
      const stream = await streamResponse({
        model: "openai/gpt-6-astra",
        instructions:
          "Você é um extrator rigoroso de faturas de energia elétrica brasileiras. Responda somente com os campos solicitados no schema JSON.",
        input: [
          {
            role: "user",
            content: [
              { type: "input_text", text: EXTRACTION_PROMPT },
              data.fileType === "application/pdf"
                ? {
                    type: "input_file",
                    filename: data.fileName,
                    file_data: dataUrl,
                  }
                : {
                    type: "input_image",
                    image_url: dataUrl,
                    detail: "high",
                  },
            ],
          },
        ],
        reasoning: { effort: "low" },
        text: {
          format: {
            type: "json_schema",
            name: "invoice_extraction",
            schema: INVOICE_SCHEMA,
            strict: true,
          },
        },
      });

      for await (const event of stream) {
        if (event.type === "response.output_text.delta") output += event.delta;
        if (event.type === "response.refusal.delta") refused = true;
      }
    } catch (error) {
      if (error instanceof GatewayError) {
        console.error("Falha do AI Gateway na leitura da fatura", {
          code: error.code,
          httpStatus: error.httpStatus,
          ids: error.ids,
        });
        return {
          data: null,
          error: "Não foi possível ler a fatura agora. Aguarde um momento e tente novamente.",
        };
      }
      throw error;
    }

    if (refused || !output) {
      return {
        data: null,
        error: "Não foi possível interpretar esta fatura. Envie um arquivo mais nítido.",
      };
    }

    try {
      return { data: parseInvoiceExtraction(JSON.parse(output)), error: null };
    } catch {
      console.error("A IA devolveu dados de fatura incompletos ou inválidos.");
      return {
        data: null,
        error:
          "Não encontramos um histórico de consumo legível. Envie outra imagem ou PDF e tente novamente.",
      };
    }
  });
