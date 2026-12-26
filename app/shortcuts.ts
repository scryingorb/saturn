import { normalizeTaskTime } from "@/lib/saturn";
import { display as formatTaskTime, type Entry } from "@/lib/planner";
type ModelContextLike = {
  registerTool: (
    tool: {
      name: string;
      title?: string;
      description: string;
      inputSchema: Record<string, unknown>;
      annotations?: {
        readOnlyHint?: boolean;
        untrustedContentHint?: boolean;
      };
      execute: (input: unknown) => unknown | Promise<unknown>;
    },
    options?: { signal?: AbortSignal },
  ) => void | Promise<void>;
};

export function registerShortcuts(
  lifecycle: AbortController,
  addTask: (title: string, time: string) => Entry,
  askSaturn: (question: string) => { message: string; source: string },
) {
  const modelContext = (
    document as Document & { modelContext?: ModelContextLike }
  ).modelContext;
  if (!modelContext?.registerTool) return;

  const register = async () => {
    await modelContext.registerTool(
      {
        name: "add_plan_item",
        title: "Add plan item",
        description:
          "Add one item to today’s Saturn plan and show it in the visible task list.",
        inputSchema: {
          type: "object",
          properties: {
            title: { type: "string", minLength: 1, maxLength: 100 },
            time: {
              type: "string",
              description: "Optional time in 12-hour format, such as 9:30 AM.",
              pattern: "^(1[0-2]|[1-9]):[0-5][0-9] ?([AaPp][Mm])$",
            },
          },
          required: ["title"],
          additionalProperties: false,
        },
        annotations: { readOnlyHint: false, untrustedContentHint: false },
        execute(input) {
          const candidate = input as { title?: unknown; time?: unknown };
          if (
            typeof candidate.title !== "string" ||
            !candidate.title.trim() ||
            candidate.title.trim().length > 100
          ) {
            throw new Error("title is required");
          }
          const requestedTime =
            typeof candidate.time === "string" ? candidate.time : "";
          const normalizedTime = normalizeTaskTime(requestedTime);
          if (requestedTime && !normalizedTime)
            throw new Error("Use a time like 9:30 AM");
          const task = addTask(candidate.title.trim(), normalizedTime);
          if (!task) throw new Error("Could not add that plan item");
          return {
            id: task.id,
            title: task.title,
            time: formatTaskTime(task.time),
            status: "added",
          };
        },
      },
      { signal: lifecycle.signal },
    );

    await modelContext.registerTool(
      {
        name: "ask_saturn",
        title: "Ask Saturn",
        description:
          "Ask Saturn’s positive Magic 8 Ball a question and show its supportive answer.",
        inputSchema: {
          type: "object",
          properties: {
            question: { type: "string", minLength: 1, maxLength: 180 },
          },
          required: ["question"],
          additionalProperties: false,
        },
        annotations: { readOnlyHint: false, untrustedContentHint: true },
        async execute(input) {
          const candidate = input as { question?: unknown };
          if (
            typeof candidate.question !== "string" ||
            !candidate.question.trim() ||
            candidate.question.trim().length > 180
          ) {
            throw new Error("question is required");
          }
          const answer = await askSaturn(candidate.question.trim());
          return { answer: answer.message, source: answer.source };
        },
      },
      { signal: lifecycle.signal },
    );
  };

  void register().catch(() => undefined);
}
