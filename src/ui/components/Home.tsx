import { useEffect } from "react";
import { useAppContext } from "@ui/hooks/useAppContext";
import RetroSpinner from "./ui/retro-spinner";
import * as ChatAPI from "@core/chorus/api/ChatAPI";
import WritingHome from "@ui/components/writing/WritingHome";

export default function Home() {
    const { isQuickChatWindow } = useAppContext();
    const getOrCreateNewQuickChat = ChatAPI.useGetOrCreateNewQuickChat();

    useEffect(() => {
        if (isQuickChatWindow && getOrCreateNewQuickChat.isIdle) {
            getOrCreateNewQuickChat.mutate();
        }
    }, [getOrCreateNewQuickChat, isQuickChatWindow]);

    if (isQuickChatWindow) {
        return (
            <div className="flex h-screen items-center justify-center">
                <RetroSpinner />
            </div>
        );
    }

    return <WritingHome />;
}
