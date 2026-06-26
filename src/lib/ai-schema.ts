import { z } from "zod";

export const aiReviewSchema = z.object({
  summary: z.string().describe("A concise summary of the trader's session or week."),
  factual_observations: z.array(z.string()).describe("Factual performance statements, strictly citing numbers from the journal."),
  rule_violations: z.array(z.string()).describe("List of rules violated during the trading period."),
  positive_behaviours: z.array(z.string()).describe("Positive actions or choices the trader made."),
  repeated_mistakes: z.array(z.string()).describe("Mistakes that were repeated multiple times during the period."),
  risk_flags: z.array(z.string()).describe("Risk alerts related to drawdown, leverage, or scaling issues."),
  next_session_focus: z.string().describe("The primary behavioral or risk objective for the next session."),
  reflection_question: z.string().describe("A challenging question for the trader to answer to prompt mindfulness."),
  confidence_level: z.enum(["HIGH", "MEDIUM", "LOW"]).describe("The analyst's level of certainty based on the data provided."),
  sample_size_warning: z.boolean().describe("Whether there is insufficient data to draw statistically significant conclusions."),
});

export type AiReview = z.infer<typeof aiReviewSchema>;
