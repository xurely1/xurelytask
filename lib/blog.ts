export type BlogSection = {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
};

export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  publishedAt: string;
  readTime: string;
  sections: BlogSection[];
};

export const blogPosts: BlogPost[] = [
  {
    slug: "durable-execution-for-ai-agents",
    title: "Why AI agents need durable execution, not just longer prompts",
    excerpt: "A useful agent must survive more than a long response. Learn how checkpoints, retries and persistent state turn fragile runs into dependable workflows.",
    category: "AI infrastructure",
    publishedAt: "December 9, 2026",
    readTime: "5 min read",
    sections: [
      {
        heading: "A prompt is not a workflow",
        paragraphs: [
          "A model can produce a thoughtful answer and still be a poor execution engine. Real work involves multiple steps: calling tools, waiting for an external system, processing files, asking for approval and reporting the outcome.",
          "A browser tab closing, a worker restarting or a provider returning a temporary error should not erase the progress already made. That is the problem durable execution is designed to solve."
        ]
      },
      {
        heading: "Make progress resumable",
        paragraphs: [
          "Break a long task into meaningful steps and persist the result of each completed step. When a later step fails, resume from the last confirmed checkpoint rather than starting the entire task again.",
          "A checkpoint should capture enough state to continue safely: the task input, completed work, current step, relevant outputs and the next action."
        ],
        bullets: [
          "Persist task state outside the browser session.",
          "Record attempts and outcomes so failures are explainable.",
          "Use idempotency keys when repeating an external action could create duplicates.",
          "Keep a clear distinction between retrying a step and restarting a task."
        ]
      },
      {
        heading: "Retries need context",
        paragraphs: [
          "Not every failure should be retried in the same way. A network timeout may be temporary. An invalid API key needs a credential fix. A rate limit may require a wait. A billing restriction should never be treated as an invitation to bypass a provider's controls.",
          "Reliable systems classify failures, apply bounded retry policies and preserve enough context for a person to understand what is happening."
        ]
      },
      {
        heading: "Design for a clear finish",
        paragraphs: [
          "A durable agent needs an explicit definition of done. Capture acceptance criteria when the task is created, verify the result against those criteria and send a concise completion summary with links to the full run history.",
          "That is the idea behind Xurely TaskFlow: an execution layer built around persistent AI work, provider choice and understandable task status. The execution engine and provider integrations are being rolled out in stages."
        ]
      }
    ]
  },
  {
    slug: "bring-your-own-model-keys",
    title: "Bring your own model keys: separate AI usage from execution infrastructure",
    excerpt: "Your model bill and your workflow bill are different things. A practical look at BYO provider accounts, cost ownership and portability.",
    category: "Cost & architecture",
    publishedAt: "December 9, 2026",
    readTime: "4 min read",
    sections: [
      {
        heading: "Two costs are often mixed together",
        paragraphs: [
          "An AI workflow has at least two distinct cost centres. The first is model usage: the tokens, images, audio or other provider services consumed by your application. The second is the infrastructure that schedules work, stores state, manages retries and exposes run history.",
          "Combining both into one opaque credit balance can make it harder to understand where money is going and which provider is responsible for a charge."
        ]
      },
      {
        heading: "Keep provider ownership with the customer",
        paragraphs: [
          "With a bring-your-own-key model, you connect an account with the provider you choose. The provider bills that account directly, according to its own pricing and usage rules. The orchestration platform charges separately for the execution infrastructure it provides.",
          "This model gives teams clearer ownership of provider accounts, billing limits and model choices. It also makes it easier to change providers without treating model credits as part of the platform subscription."
        ],
        bullets: [
          "Use provider accounts that you control.",
          "Set usage limits and billing alerts with each provider.",
          "Keep credentials encrypted and server-side; never expose secret keys in browser code.",
          "Review provider terms, data handling and regional requirements before sending sensitive data."
        ]
      },
      {
        heading: "What the platform should charge for",
        paragraphs: [
          "An orchestration subscription should be understandable on its own: projects, active concurrency, team members, communication channels and execution history are examples of infrastructure capacity a customer can compare.",
          "Xurely TaskFlow follows this separation: a flat platform plan for execution infrastructure, while model usage is billed directly by the customer's selected provider. Provider integrations and the full execution engine are being introduced progressively."
        ]
      },
      {
        heading: "Portability is a product decision",
        paragraphs: [
          "BYO credentials alone do not guarantee portability. A good design also keeps provider configuration explicit, records which provider handled each attempt and avoids hiding model-specific assumptions inside task definitions.",
          "The goal is not to pretend every model is interchangeable. It is to make the trade-offs visible and give the customer control over the providers they authorize."
        ]
      }
    ]
  },
  {
    slug: "quota-aware-retries-and-fallbacks",
    title: "Rate limits, retries and fallbacks: a safer pattern for AI workflows",
    excerpt: "A quota-aware workflow does not hammer an unavailable provider. It understands the failure, respects limits and uses only fallbacks you approve.",
    category: "Engineering",
    publishedAt: "December 9, 2026",
    readTime: "6 min read",
    sections: [
      {
        heading: "Treat provider failures as different states",
        paragraphs: [
          "An AI request can fail for several reasons: a transient network issue, a rate limit, an exhausted quota, invalid credentials, a billing problem or a provider-side outage. Those states should not all trigger the same retry loop.",
          "A useful execution system records the provider response, classifies the failure and selects a policy that matches the cause."
        ]
      },
      {
        heading: "Use bounded retries for transient failures",
        paragraphs: [
          "For a temporary transport error or retryable server response, use a bounded retry policy with backoff and jitter. Record each attempt and stop when the retry budget is exhausted. This prevents a failing dependency from creating an uncontrolled request storm."
        ],
        bullets: [
          "Set a maximum attempt count and total retry window.",
          "Use exponential backoff with jitter for transient errors.",
          "Respect provider-provided retry guidance when available.",
          "Do not retry authentication or billing errors until the underlying issue is fixed."
        ]
      },
      {
        heading: "Fallback should be explicit",
        paragraphs: [
          "A fallback model can help a task continue, but switching providers may change cost, latency, privacy, output quality or tool behaviour. The customer should choose and authorize eligible fallbacks in advance.",
          "If no approved fallback is available, the safe action is to pause or wait—not silently switch to an account the customer did not authorize."
        ]
      },
      {
        heading: "Never invent a quota reset time",
        paragraphs: [
          "Some providers return a retry-after value or a reset timestamp; others expose only partial information. A workflow should distinguish a provider-advertised reset from an estimated next retry. Do not present a guess as a guaranteed quota refresh.",
          "The result is a calmer operational model: clear statuses, fewer pointless retries and a useful notification when a person needs to act. These principles guide the quota-aware recovery design being developed for Xurely TaskFlow."
        ]
      }
    ]
  }
];