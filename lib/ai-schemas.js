import { z } from "zod";

// Shapes of every structured AI response. They double as the JSON schema sent
// to Gemini (lib/ai.js) and as runtime validation of what comes back.

const score = z.number().min(0).max(100);

export const IndustryInsightsSchema = z.object({
  salaryRanges: z
    .array(
      z.object({
        role: z.string(),
        min: z.number().describe("Annual salary in INR"),
        max: z.number().describe("Annual salary in INR"),
        median: z.number().describe("Annual salary in INR"),
        location: z.string().describe("Indian city"),
      })
    )
    .min(5)
    .max(8),
  growthRate: z.number().min(-100).max(1000).describe("Percent per year"),
  demandLevel: z.enum(["High", "Medium", "Low"]),
  topSkills: z.array(z.string()).min(5).max(8),
  marketOutlook: z.enum(["Positive", "Neutral", "Negative"]),
  keyTrends: z.array(z.string()).min(5).max(8),
  recommendedSkills: z.array(z.string()).min(5).max(8),
});

export const QuizSchema = z.object({
  questions: z
    .array(
      z.object({
        question: z.string(),
        options: z.array(z.string()).length(4),
        correctAnswer: z.string().describe("Must be exactly one of the options"),
        explanation: z.string(),
      })
    )
    .min(5)
    .max(10),
});

export const InterviewQuestionsSchema = z.object({
  questions: z
    .array(
      z.object({
        question: z.string(),
        type: z.enum(["behavioral", "technical", "coding", "situational"]),
        difficulty: z.enum(["easy", "medium", "hard"]),
        category: z.string(),
        hints: z.array(z.string()).max(4),
        sampleAnswer: z.string(),
        codeTemplate: z.string().describe("Starter code for coding questions, else empty"),
        expectedOutput: z.string().describe("Expected output for coding questions, else empty"),
      })
    )
    .min(5)
    .max(12),
});

export const AnswerFeedbackSchema = z.object({
  overallFeedback: z.string().describe("2-3 sentences on the whole interview"),
  results: z.array(
    z.object({
      index: z.number().int().describe("0-based question index"),
      score: z.number().min(0).max(10),
      verdict: z.enum(["strong", "acceptable", "needs-work", "unanswered"]),
      strengths: z.array(z.string()).max(3),
      improvements: z.array(z.string()).max(3),
    })
  ),
});

export const CompanyJobsSchema = z.object({
  jobPosts: z
    .array(
      z.object({
        title: z.string(),
        description: z.string(),
        requirements: z.array(z.string()).max(8),
        skills: z.array(z.string()).max(10),
        level: z.enum(["Junior", "Mid", "Senior"]),
        type: z.enum(["Full-time", "Part-time", "Contract", "Internship"]),
      })
    )
    .min(1)
    .max(6),
});

export const CompanySuggestionsSchema = z.object({
  suggestions: z.array(z.string()).max(12),
});

export const ResumeAnalysisSchema = z.object({
  overallScore: score,
  sectionScores: z.object({
    formatting: score,
    content_quality: score,
    experience_description: score,
    skills_presentation: score,
    education: score,
    achievements: score,
  }),
  strengths: z.array(z.string()).max(6),
  improvements: z
    .array(z.object({ area: z.string(), suggestion: z.string() }))
    .max(8),
  metrics: z.object({
    word_count: z.number(),
    page_count_estimate: z.number(),
    keyword_density: z.enum(["good", "average", "poor"]),
    action_verbs_count: z.number(),
  }),
  overall_feedback: z.string(),
});

export const ResumeExtractSchema = z.object({
  personalInfo: z.object({
    fullName: z.string(),
    email: z.string(),
    phone: z.string(),
    location: z.string(),
    linkedIn: z.string(),
  }),
  summary: z.string(),
  skills: z.array(z.string()),
  experience: z.array(
    z.object({
      jobTitle: z.string(),
      company: z.string(),
      duration: z.string(),
      description: z.string(),
    })
  ),
  education: z.array(
    z.object({ degree: z.string(), school: z.string(), graduationDate: z.string() })
  ),
  certifications: z.array(z.string()),
});

export const JobMatchSchema = z.object({
  matchScore: score.describe("How well the resume fits the job, 0-100"),
  summary: z.string().describe("2-3 sentence verdict"),
  matchedKeywords: z.array(z.string()).max(25),
  missingKeywords: z
    .array(
      z.object({
        keyword: z.string(),
        importance: z.enum(["critical", "important", "nice-to-have"]),
        suggestion: z.string().describe("Where/how to add it truthfully"),
      })
    )
    .max(15),
  bulletRewrites: z
    .array(
      z.object({
        original: z.string(),
        improved: z.string(),
        reason: z.string(),
      })
    )
    .max(6),
  gaps: z.array(z.string()).max(6).describe("Requirements the resume doesn't show at all"),
});

export const SkillRoadmapSchema = z.object({
  targetRole: z.string(),
  summary: z.string(),
  skillGaps: z
    .array(
      z.object({
        skill: z.string(),
        priority: z.enum(["high", "medium", "low"]),
        why: z.string(),
      })
    )
    .max(6),
  weeks: z
    .array(
      z.object({
        week: z.number().int(),
        focus: z.string(),
        tasks: z.array(z.string()).min(2).max(5),
        resources: z.array(z.string()).max(3).describe("Free resources by name, no URLs"),
        milestone: z.string(),
      })
    )
    .min(4)
    .max(8),
});

export const LeetCodeSolutionSchema = z.object({
  title: z.string(),
  difficulty: z.enum(["Easy", "Medium", "Hard"]),
  topics: z.array(z.string()).max(8),
  description: z.string(),
  approach: z.string(),
  steps: z.array(z.string()).max(12),
  code: z.string().describe("Complete solution source, no markdown fences"),
  codeLanguage: z.string(),
  timeComplexity: z.string(),
  spaceComplexity: z.string(),
  examples: z.array(z.object({ input: z.string(), output: z.string() })).max(4),
});
