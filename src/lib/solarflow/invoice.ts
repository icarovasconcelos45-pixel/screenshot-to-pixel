import { z } from "zod";

export const MAX_INVOICE_FILE_SIZE = 8 * 1024 * 1024;

const invoiceFileTypeSchema = z.enum(["image/jpeg", "image/png", "application/pdf"]);

export const invoiceFileInputSchema = z.object({
  fileName: z.string().trim().min(1).max(200),
  fileType: invoiceFileTypeSchema,
  fileData: z.string().min(1).max(12_000_000),
});

const invoiceMonthSchema = z.object({
  month: z.string().trim().min(1).max(30),
  kwh: z.number().finite().positive().max(1_000_000),
});

export const invoiceExtractionSchema = z.object({
  holder: z.string().trim().max(160),
  street: z.string().trim().max(200),
  number: z.string().trim().max(30),
  district: z.string().trim().max(120),
  city: z.string().trim().max(120),
  state: z.string().trim().max(2),
  cep: z.string().trim().max(12),
  utility: z.string().trim().max(120),
  bill: z.number().finite().nonnegative().max(1_000_000),
  months: z.array(invoiceMonthSchema).min(1).max(12),
});

export type InvoiceData = z.infer<typeof invoiceExtractionSchema>;
export type InvoiceExtractionResult =
  | { data: InvoiceData; error: null }
  | { data: null; error: string };

export function parseInvoiceExtraction(input: unknown): InvoiceData {
  const result = invoiceExtractionSchema.safeParse(input);
  if (!result.success) {
    throw new Error("Os dados extraídos estão incompletos ou em um formato inválido.");
  }
  return result.data;
}

export async function invoiceFileToBase64(file: File): Promise<string> {
  if (!invoiceFileTypeSchema.safeParse(file.type).success) {
    throw new Error("Envie uma fatura em JPG, PNG ou PDF.");
  }
  if (file.size > MAX_INVOICE_FILE_SIZE) {
    throw new Error("A fatura deve ter no máximo 8 MB.");
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Não foi possível abrir a fatura."));
        return;
      }
      const separator = reader.result.indexOf(",");
      if (separator < 0) {
        reject(new Error("Não foi possível abrir a fatura."));
        return;
      }
      resolve(reader.result.slice(separator + 1));
    });
    reader.addEventListener("error", () => reject(new Error("Não foi possível abrir a fatura.")));
    reader.readAsDataURL(file);
  });
}
