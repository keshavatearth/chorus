import { ProviderName } from "./Models";

type Idea = {
    idea: string;
    advantage?: string;
};

export function parseIdeaMessage(text: string): Idea[] {
    const matches = Array.from(text.matchAll(/<idea>([\s\S]*?)<\/idea>/g));
    const ideasRaw = matches.map((match) => match[1]);
    const ideas = ideasRaw.map((idea) => {
        const advantageMatch = idea.match(/<advantage>([\s\S]*?)<\/advantage>/);
        const ideaWithoutAdvantage = idea.replace(
            /<advantage>([\s\S]*?)<\/advantage>/,
            "",
        );
        return { idea: ideaWithoutAdvantage, advantage: advantageMatch?.[1] };
    });
    return ideas || [];
}

/**
 * If you ever remove keys from this object,
 * it will break existing chats.
 */
export const BRAINSTORMER_NAMES: {
    [key: string]: {
        longName: string;
        shortName?: string;
        provider: ProviderName;
    };
} = {
    "anthropic::claude-sonnet-4-5-20250929": {
        longName: "Claude Sonnet 4.5",
        shortName: "Claude",
        provider: "anthropic",
    },
    "google::gemini-3-flash-preview": {
        longName: "Gemini 3 Flash (Preview)",
        shortName: "Gemini",
        provider: "google",
    },
    "openai::gpt-5": {
        longName: "GPT-5",
        shortName: "GPT",
        provider: "openai",
    },
    "groq::llama-3.3-70b-versatile": {
        longName: "Groq Llama 3.3 (70B)",
        shortName: "Llama",
        provider: "groq",
    },
    // "perplexity::sonar-pro": {
    //     longName: "Perplexity Sonar Pro",
    //     shortName: "Perplexity",
    //     provider: "perplexity",
    // },
};

export const BRAINSTORMERS: (keyof typeof BRAINSTORMER_NAMES)[] = [
    "anthropic::claude-sonnet-4-5-20250929",
    "google::gemini-3-flash-preview",
];
