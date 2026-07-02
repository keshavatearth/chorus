import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChatInput } from "@ui/components/ChatInput";
import { ToolsMessageView, UserMessageView } from "@ui/components/MultiChat";
import { MouseTrackingEyeRef } from "@ui/components/MouseTrackingEye";
import RetroSpinner from "@ui/components/ui/retro-spinner";
import * as ChatAPI from "@core/chorus/api/ChatAPI";
import * as MessageAPI from "@core/chorus/api/MessageAPI";

type ProjectChatPanelProps = {
    projectId: string;
};

export default function ProjectChatPanel({ projectId }: ProjectChatPanelProps) {
    const chatsQuery = useQuery(ChatAPI.chatQueries.list());
    const createNewChat = ChatAPI.useCreateNewChat();
    const [createdChatId, setCreatedChatId] = useState<string | null>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const eyeRef = useRef<MouseTrackingEyeRef>(null);
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setCreatedChatId(null);
    }, [projectId]);

    const projectChats = useMemo(() => {
        if (!chatsQuery.data) return [];
        return chatsQuery.data
            .filter((chat) => chat.projectId === projectId)
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }, [chatsQuery.data, projectId]);

    const activeChatId = createdChatId ?? projectChats[0]?.id ?? null;

    useEffect(() => {
        if (chatsQuery.isLoading || chatsQuery.isError) return;
        if (!projectId || activeChatId) return;
        if (createNewChat.isPending) return;

        void (async () => {
            const chatId = await createNewChat.mutateAsync({ projectId });
            setCreatedChatId(chatId);
        })();
    }, [
        activeChatId,
        chatsQuery.isError,
        chatsQuery.isLoading,
        createNewChat,
        projectId,
    ]);

    const messageSetsQuery = MessageAPI.useMessageSets(activeChatId || "");
    const currentMessageSet =
        messageSetsQuery.data && messageSetsQuery.data.length > 0
            ? messageSetsQuery.data[messageSetsQuery.data.length - 1]
            : undefined;

    useEffect(() => {
        if (!scrollContainerRef.current) return;
        scrollContainerRef.current.scrollTop =
            scrollContainerRef.current.scrollHeight;
    }, [messageSetsQuery.data?.length]);

    const scrollToLatestMessageSet = () => {
        if (!scrollContainerRef.current) return;
        scrollContainerRef.current.scrollTo({
            top: scrollContainerRef.current.scrollHeight,
            behavior: "smooth",
        });
    };

    if (chatsQuery.isLoading || !activeChatId) {
        return (
            <div className="flex flex-1 items-center justify-center">
                <RetroSpinner />
            </div>
        );
    }

    if (chatsQuery.isError) {
        return (
            <div className="text-sm text-destructive">
                Unable to load chats for this project.
            </div>
        );
    }

    if (messageSetsQuery.isPending) {
        return (
            <div className="flex flex-1 items-center justify-center">
                <RetroSpinner />
            </div>
        );
    }

    if (messageSetsQuery.isError) {
        return (
            <div className="text-sm text-destructive">
                Unable to load chat history.
            </div>
        );
    }

    const messageSets = messageSetsQuery.data ?? [];

    return (
        <div className="flex h-full flex-col">
            <div
                ref={scrollContainerRef}
                className="flex-1 overflow-y-auto px-4 py-4 select-text"
            >
                {messageSets.length === 0 && (
                    <div className="text-sm text-muted-foreground">
                        No messages yet. Ask for help as you write.
                    </div>
                )}
                <div className="space-y-6">
                    {messageSets.map((messageSet) => (
                        <div key={messageSet.id} className="space-y-4">
                            {messageSet.userBlock.message && (
                                <div className="flex w-full max-w-prose">
                                    <UserMessageView
                                        message={messageSet.userBlock.message}
                                        isQuickChatWindow={false}
                                    />
                                </div>
                            )}

                            {messageSet.toolsBlock.chatMessages
                                .filter((message) => message.selected)
                                .map((message) => (
                                    <div
                                        key={message.id}
                                        className="flex w-full"
                                    >
                                        <ToolsMessageView
                                            message={message}
                                            isQuickChatWindow={false}
                                            isLastRow={false}
                                            isOnlyMessage={true}
                                        />
                                    </div>
                                ))}
                        </div>
                    ))}
                </div>
            </div>

            <div className="border-t border-border/70 px-3 pb-3">
                <ChatInput
                    chatId={activeChatId}
                    isNewChat={projectChats[0]?.isNewChat}
                    currentMessageSet={currentMessageSet}
                    inputRef={inputRef}
                    eyeRef={eyeRef}
                    scrollToLatestMessageSet={scrollToLatestMessageSet}
                    sentAttachmentTypes={[]}
                    placeholderOverride="how do I make the last paragraph a bit stronger?"
                />
            </div>
        </div>
    );
}
