import { ProviderName } from "./Models";

export type ReviewUnvalidated = {
    decision?: string;
    explanation?: string;
    revision?: string;
};

export function parseReview(
    text: string,
    isComplete: boolean,
): ReviewUnvalidated {
    const decision = text.match(/<decision>([\s\S]*?)<\/decision>/)?.[1];
    const explanation = text.match(
        /<explanation>([\s\S]*?)<\/explanation>/,
    )?.[1];
    let revision = text.match(/<revision>([\s\S]*?)<\/revision>/)?.[1];

    if (!revision && text.match(/<revision>/) && isComplete) {
        console.warn(
            `No revision end tag found in ${text}. Assuming it goes till end of response.`,
        );
        revision = text.match(/<revision>([\s\S]*?)$/)?.[1];
    } else if (decision !== "AGREE" && !revision && isComplete) {
        console.warn(`Hopeless revision ${text}`);
    }

    return {
        decision,
        explanation,
        revision,
    };
}

export const REVIEWERS: {
    [key: string]: {
        longName: string;
        shortName?: string;
        provider: ProviderName;
    };
} = {
    "openai::o3-pro": {
        longName: "OpenAI o3-pro",
        shortName: "o3",
        provider: "openai",
    },
    "anthropic::claude-opus-4-5-20251101": {
        longName: "Anthropic Claude Opus 4.5",
        shortName: "Claude",
        provider: "anthropic",
    },
    "google::gemini-3-pro-preview": {
        longName: "Google Gemini 3 Pro (Preview)",
        shortName: "Gemini",
        provider: "google",
    },
};

export const ACTIVE_REVIEWERS_ORDER: (keyof typeof REVIEWERS)[] = [
    "openai::o3-pro",
    "anthropic::claude-opus-4-5-20251101",
    "google::gemini-3-pro-preview",
];
