import z from "zod";

export const CustomerProfileSchema = z.object({
  id: z.number(),
  user_id: z.string(),
  customer_type: z.enum(['individual', 'business']).nullable(),
  full_name: z.string().nullable(),
  tax_id: z.string().nullable(),
  company_name: z.string().nullable(),
  phone: z.string().nullable(),
  cep: z.string().nullable(),
  street: z.string().nullable(),
  number: z.string().nullable(),
  complement: z.string().nullable(),
  neighborhood: z.string().nullable(),
  city: z.string().nullable(),
  state: z.string().nullable(),
  subscription_status: z.enum(['pending', 'active', 'expired', 'cancelled']),
  subscription_plan: z.enum(['one_time', 'silver', 'gold', 'coupon']).nullable(),
  subscription_start_date: z.string().nullable(),
  subscription_end_date: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type CustomerProfile = z.infer<typeof CustomerProfileSchema>;

export const QuotationRequestSchema = z.object({
  id: z.number(),
  user_id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  status: z.enum(['pending', 'under_evaluation', 'quotes_received', 'closed', 'cancelled']),
  selected_quote_id: z.number().nullable(),
  cancellation_reason: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type QuotationRequest = z.infer<typeof QuotationRequestSchema>;

export const UploadedFileSchema = z.object({
  id: z.number(),
  quotation_request_id: z.number(),
  filename: z.string(),
  file_key: z.string(),
  file_size: z.number().nullable(),
  content_type: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type UploadedFile = z.infer<typeof UploadedFileSchema>;

export const QuoteSchema = z.object({
  id: z.number(),
  quotation_request_id: z.number(),
  supplier_name: z.string(),
  price: z.number(),
  delivery_days: z.number().nullable(),
  conditions: z.string().nullable(),
  file_key: z.string().nullable(),
  filename: z.string().nullable(),
  file_size: z.number().nullable(),
  content_type: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Quote = z.infer<typeof QuoteSchema>;

export interface QuotationRequestDetail extends QuotationRequest {
  files: UploadedFile[];
  quotes: Quote[];
}
