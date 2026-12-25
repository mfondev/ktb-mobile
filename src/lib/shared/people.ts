import { z } from "zod";

export const plateColours = ["red", "blue"] as const;
export type PlateColour = (typeof plateColours)[number];

export interface Person {
  id: string;
  name: string;
  username: string;
  plate_colour: PlateColour;
  avatar_id: string | null;
}

export const emailSchema = z.email("Enter a full email address, such as ada@example.com");
export const codeSchema = z.string().regex(/^\d{6}$/, "The code has 6 digits");
export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,20}$/, "Use 3 to 20 letters, numbers or underscores");

export const profileSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(60),
  username: usernameSchema,
  weight_unit: z.enum(["kg", "lb"]),
  length_unit: z.enum(["cm", "in"]),
  plate_colour: z.enum(plateColours),
  goal: z.string().trim().max(200).optional(),
});
export type ProfileInput = z.infer<typeof profileSchema>;

/**
 * Colours for two people side by side. If both picked the same plate, the one whose ID sorts
 * second gets the next colour, so both screens always agree.
 */
export function pairColours(people: Pick<Person, "id" | "plate_colour">[]): Record<string, PlateColour> {
  const result: Record<string, PlateColour> = {};
  for (const person of [...people].sort((a, b) => (a.id < b.id ? -1 : 1))) {
    let colour = person.plate_colour;
    while (Object.values(result).includes(colour))
      colour = plateColours[(plateColours.indexOf(colour) + 1) % plateColours.length] as PlateColour;
    result[person.id] = colour;
  }
  return result;
}

export const reportReasons = ["harassment", "sexual", "spam", "self_harm", "other"] as const;
export type ReportReason = (typeof reportReasons)[number];
