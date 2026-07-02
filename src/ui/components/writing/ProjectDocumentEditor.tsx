import { useEffect, useMemo, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Image from "@tiptap/extension-image";
import {
    Bold,
    Italic,
    Underline as UnderlineIcon,
    Strikethrough,
    Code,
    List,
    ListOrdered,
    Quote,
    Undo,
    Redo,
    Link2,
    Image as ImageIcon,
    Heading1,
    Heading2,
    Heading3,
    Minus,
} from "lucide-react";
import debounce from "lodash/debounce";
import { watch } from "@tauri-apps/plugin-fs";
import { cn } from "@ui/lib/utils";
import RetroSpinner from "@ui/components/ui/retro-spinner";
import { markdownToHtml, htmlToMarkdown } from "@ui/lib/markdown";
import {
    ensureProjectStructure,
    readProjectDocument,
    writeProjectDocument,
} from "@core/chorus/ProjectFiles";

type ProjectDocumentEditorProps = {
    projectId: string;
};

type ToolbarButtonProps = {
    label: string;
    active?: boolean;
    disabled?: boolean;
    onClick: () => void;
    children: React.ReactNode;
};

function ToolbarButton({
    label,
    active,
    disabled,
    onClick,
    children,
}: ToolbarButtonProps) {
    return (
        <button
            type="button"
            aria-label={label}
            disabled={disabled}
            onClick={onClick}
            className={cn(
                "h-8 w-8 rounded-md border border-transparent text-muted-foreground transition-colors",
                "hover:text-foreground hover:bg-muted/60",
                active && "bg-muted text-foreground",
                disabled && "opacity-40 pointer-events-none",
            )}
        >
            {children}
        </button>
    );
}

export default function ProjectDocumentEditor({
    projectId,
}: ProjectDocumentEditorProps) {
    const [isReady, setIsReady] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [initialHtml, setInitialHtml] = useState("");
    const [documentPath, setDocumentPath] = useState<string | null>(null);
    const lastSavedMarkdownRef = useRef<string>("");
    const isApplyingRemoteUpdate = useRef(false);
    const isMountedRef = useRef(true);

    useEffect(() => {
        return () => {
            isMountedRef.current = false;
        };
    }, []);

    const debouncedSave = useMemo(
        () =>
            debounce(async (markdown: string) => {
                lastSavedMarkdownRef.current = markdown;
                await writeProjectDocument(projectId, markdown);
                if (isMountedRef.current) {
                    setIsSaving(false);
                }
            }, 500),
        [projectId],
    );

    useEffect(() => {
        return () => {
            debouncedSave.cancel();
        };
    }, [debouncedSave]);

    const editor = useEditor({
        extensions: [
            StarterKit,
            Underline,
            Link.configure({
                openOnClick: false,
                autolink: true,
            }),
            Image.configure({
                inline: false,
            }),
            Placeholder.configure({
                placeholder: "Start writing here...",
            }),
        ],
        content: "",
        editorProps: {
            attributes: {
                class: "tiptap min-h-[420px] focus:outline-none select-text",
            },
        },
        onUpdate: ({ editor }) => {
            if (isApplyingRemoteUpdate.current) return;

            const markdown = htmlToMarkdown(editor.getHTML());
            if (markdown.trim() === lastSavedMarkdownRef.current.trim()) {
                return;
            }

            setIsSaving(true);
            debouncedSave(markdown);
        },
    });

    useEffect(() => {
        let isCancelled = false;

        void (async () => {
            const { documentPath } = await ensureProjectStructure(projectId);
            const markdown = await readProjectDocument(projectId);

            if (isCancelled) return;

            setDocumentPath(documentPath);
            lastSavedMarkdownRef.current = markdown;
            setInitialHtml(markdownToHtml(markdown));
            setIsReady(true);
        })();

        return () => {
            isCancelled = true;
        };
    }, [projectId]);

    useEffect(() => {
        if (!editor || !initialHtml) return;
        editor.commands.setContent(initialHtml, false);
    }, [editor, initialHtml]);

    useEffect(() => {
        if (!documentPath || !editor) return;

        let unwatch: (() => void) | null = null;
        let isActive = true;

        const startWatching = async () => {
            unwatch = await watch(
                documentPath,
                async () => {
                    if (!isActive) return;

                    const markdown = await readProjectDocument(projectId);
                    if (
                        markdown.trim() ===
                        lastSavedMarkdownRef.current.trim()
                    ) {
                        return;
                    }

                    const html = markdownToHtml(markdown);
                    isApplyingRemoteUpdate.current = true;
                    editor.commands.setContent(html, false);
                    isApplyingRemoteUpdate.current = false;
                    lastSavedMarkdownRef.current = markdown;
                },
                { delayMs: 200 },
            );
        };

        void startWatching();

        return () => {
            isActive = false;
            if (unwatch) {
                unwatch();
            }
        };
    }, [documentPath, editor, projectId]);

    const handleSetLink = () => {
        if (!editor) return;
        const previousUrl = editor.getAttributes("link").href as
            | string
            | undefined;
        const url = window.prompt("Link URL", previousUrl || "");

        if (url === null) return;
        if (url === "") {
            editor.chain().focus().unsetLink().run();
            return;
        }

        editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    };

    const handleInsertImage = () => {
        if (!editor) return;
        const url = window.prompt("Image path or URL");
        if (!url) return;
        editor.chain().focus().setImage({ src: url }).run();
    };

    if (!isReady || !editor) {
        return (
            <div className="flex h-full items-center justify-center">
                <RetroSpinner />
            </div>
        );
    }

    return (
        <div className="flex h-full flex-col">
            <div className="flex flex-wrap items-center gap-1 border-b border-border/70 px-2 py-2">
                <ToolbarButton
                    label="Undo"
                    onClick={() => editor.chain().focus().undo().run()}
                    disabled={!editor.can().undo()}
                >
                    <Undo className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                    label="Redo"
                    onClick={() => editor.chain().focus().redo().run()}
                    disabled={!editor.can().redo()}
                >
                    <Redo className="h-4 w-4" />
                </ToolbarButton>

                <div className="mx-2 h-5 w-px bg-border/60" />

                <ToolbarButton
                    label="Heading 1"
                    active={editor.isActive("heading", { level: 1 })}
                    onClick={() =>
                        editor.chain().focus().toggleHeading({ level: 1 }).run()
                    }
                >
                    <Heading1 className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                    label="Heading 2"
                    active={editor.isActive("heading", { level: 2 })}
                    onClick={() =>
                        editor.chain().focus().toggleHeading({ level: 2 }).run()
                    }
                >
                    <Heading2 className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                    label="Heading 3"
                    active={editor.isActive("heading", { level: 3 })}
                    onClick={() =>
                        editor.chain().focus().toggleHeading({ level: 3 }).run()
                    }
                >
                    <Heading3 className="h-4 w-4" />
                </ToolbarButton>

                <div className="mx-2 h-5 w-px bg-border/60" />

                <ToolbarButton
                    label="Bold"
                    active={editor.isActive("bold")}
                    onClick={() => editor.chain().focus().toggleBold().run()}
                >
                    <Bold className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                    label="Italic"
                    active={editor.isActive("italic")}
                    onClick={() => editor.chain().focus().toggleItalic().run()}
                >
                    <Italic className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                    label="Underline"
                    active={editor.isActive("underline")}
                    onClick={() =>
                        editor.chain().focus().toggleUnderline().run()
                    }
                >
                    <UnderlineIcon className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                    label="Strikethrough"
                    active={editor.isActive("strike")}
                    onClick={() => editor.chain().focus().toggleStrike().run()}
                >
                    <Strikethrough className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                    label="Code"
                    active={editor.isActive("code")}
                    onClick={() => editor.chain().focus().toggleCode().run()}
                >
                    <Code className="h-4 w-4" />
                </ToolbarButton>

                <div className="mx-2 h-5 w-px bg-border/60" />

                <ToolbarButton
                    label="Bulleted list"
                    active={editor.isActive("bulletList")}
                    onClick={() =>
                        editor.chain().focus().toggleBulletList().run()
                    }
                >
                    <List className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                    label="Numbered list"
                    active={editor.isActive("orderedList")}
                    onClick={() =>
                        editor.chain().focus().toggleOrderedList().run()
                    }
                >
                    <ListOrdered className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                    label="Blockquote"
                    active={editor.isActive("blockquote")}
                    onClick={() =>
                        editor.chain().focus().toggleBlockquote().run()
                    }
                >
                    <Quote className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                    label="Horizontal rule"
                    onClick={() =>
                        editor.chain().focus().setHorizontalRule().run()
                    }
                >
                    <Minus className="h-4 w-4" />
                </ToolbarButton>

                <div className="mx-2 h-5 w-px bg-border/60" />

                <ToolbarButton
                    label="Link"
                    active={editor.isActive("link")}
                    onClick={handleSetLink}
                >
                    <Link2 className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton label="Image" onClick={handleInsertImage}>
                    <ImageIcon className="h-4 w-4" />
                </ToolbarButton>

                <div className="ml-auto mr-2 text-xs text-muted-foreground">
                    {isSaving ? "Saving..." : "Saved"}
                </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4">
                <EditorContent editor={editor} />
            </div>
        </div>
    );
}
