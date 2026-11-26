import { z } from "zod";
import { QUESTION_BANK } from "./questions/question-bank";

/**
 * Colombian phone regex: 10 digits starting with 3 (mobile),
 * or 7-10 digits (landline), or international with +country code
 */
const colombianPhoneRegex = /^(\+?57)?[3][0-9]{9}$|^[1-9][0-9]{6,9}$/;

const LeadFormSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, { error: "El nombre debe tener al menos 2 caracteres" })
    .max(100, { error: "El nombre no puede tener más de 100 caracteres" }),
  email: z.email({ error: "Ingresa un correo electrónico válido" }),
  celular: z
    .string()
    .trim()
    .regex(colombianPhoneRegex, { error: "Ingresa un número de teléfono válido" }),
  consentimiento: z.literal(true, {
    error: "Debes aceptar el tratamiento de datos personales para continuar",
  }),
});

const AnswerSchema = z.custom<Record<string, number>>((value) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  if (Object.keys(value).length !== QUESTION_BANK.length) return false;
  const answers = value as Record<string, unknown>;
  return QUESTION_BANK.every((question) => {
    const answer = answers[question.id];
    const first = question.type === "likert-5" ? 1 : 0;
    return (
      Object.hasOwn(answers, question.id) &&
      typeof answer === "number" &&
      Number.isInteger(answer) &&
      answer >= first &&
      answer < first + question.options.length
    );
  });
}, { error: "Las respuestas del test están incompletas o desactualizadas. Vuelve a hacer el test." });

export const LeadPayloadSchema = LeadFormSchema.extend({
  email: LeadFormSchema.shape.email.max(200, {
    error: "El correo no puede superar 200 caracteres",
  }),
  respuestas: AnswerSchema,
  requestId: z.string().max(100).optional(),
  esPrueba: z.boolean().default(false),
});

export const LEAD_STATUSES = ["nuevo", "contactado", "en_proceso", "admitido", "descartado"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

/** ID numérico real de Postgres; acepta también string numérica (compat con clientes viejos). */
const LeadIdSchema = z.union([
  z.int().positive(),
  z.string().regex(/^\d+$/).transform(Number),
]);

export const LeadUpdateSchema = z
  .object({
    id: LeadIdSchema,
    estado: z.enum(LEAD_STATUSES).optional(),
    notas: z.string().max(2000, { error: "Las notas no pueden superar 2000 caracteres" }).optional(),
  })
  .refine((d) => d.estado !== undefined || d.notas !== undefined, {
    message: "Debes enviar estado o notas",
  });
