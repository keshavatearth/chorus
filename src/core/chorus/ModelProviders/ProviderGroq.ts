import OpenAI from "openai";
import { StreamResponseParams } from "../Models";
import { IProvider } from "./IProvider";
import { canProceedWithProvider } from "@core/utilities/ProxyUtils";
import OpenAICompletionsAPIUtils from "@core/chorus/OpenAICompletionsAPIUtils";

const ALLOWED_GROQ_MODELS = ["llama-3.3-70b-versatile"] as const;

function getGroqModelName(modelName: string): string | undefined {
    return ALLOWED_GROQ_MODELS.includes(modelName as never)
        ? modelName
        : undefined;
}

export class ProviderGroq implements IProvider {
    async streamResponse({
        llmConversation,
        modelConfig,
        onChunk,
        onComplete,
        apiKeys,
        additionalHeaders,
        onError,
        customBaseUrl,
    }: StreamResponseParams): Promise<void> {
        const modelName = modelConfig.modelId.split("::")[1];
        const groqModelName = getGroqModelName(modelName);
        if (!groqModelName) {
            throw new Error(`Unsupported model: ${modelName}`);
        }

        const { canProceed, reason } = canProceedWithProvider("groq", apiKeys);
        if (!canProceed) {
            throw new Error(
                reason || "Please add your Groq API key in Settings.",
            );
        }

        const baseURL = customBaseUrl || "https://api.groq.com/openai/v1";
        const client = new OpenAI({
            baseURL,
            apiKey: apiKeys.groq,
            dangerouslyAllowBrowser: true,
            defaultHeaders: {
                ...(additionalHeaders ?? {}),
                "Content-Type": "application/json",
            },
        });

        let messages: OpenAI.ChatCompletionMessageParam[] =
            await OpenAICompletionsAPIUtils.convertConversation(
                llmConversation,
                {
                    imageSupport: false,
                    functionSupport: false,
                },
            );

        if (modelConfig.systemPrompt) {
            messages = [
                {
                    role: "system",
                    content: modelConfig.systemPrompt,
                },
                ...messages,
            ];
        }

        try {
            const stream = await client.chat.completions.create({
                model: groqModelName,
                messages,
                stream: true,
            });

            for await (const chunk of stream) {
                const delta = chunk.choices?.[0]?.delta?.content;
                if (typeof delta === "string") {
                    onChunk(delta);
                }
            }
        } catch (error: unknown) {
            if (onError) {
                onError(getErrorMessage(error));
                return;
            }
            throw error;
        }

        await onComplete(undefined, undefined);
    }
}

function getErrorMessage(error: unknown): string {
    if (typeof error === "object" && error !== null && "message" in error) {
        return (error as { message: string }).message;
    }
    if (typeof error === "string") {
        return error;
    }
    return "Unknown error";
}
