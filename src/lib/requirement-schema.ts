import { z } from "zod";
export const requirementForm = z.strictObject({
  employerId: z.string().regex(/^emp-[a-z0-9-]+$/, "Choose an employer"), occupationId: z.string().regex(/^occ-[a-z0-9-]+$/, "Choose an occupation"),
  originalText: z.string().trim().min(3, "Enter the employer's wording, at least 3 characters").max(300, "Keep the wording under 300 characters").refine((t) => !/[<>]/.test(t), "Remove the < and > characters"),
  requiredLevel: z.number().int().min(1).max(5), necessity: z.enum(["mandatory", "preferred"]),
});
