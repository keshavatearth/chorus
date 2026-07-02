import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Plus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@ui/lib/utils";
import { Button } from "@ui/components/ui/button";
import { Input } from "@ui/components/ui/input";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@ui/components/ui/dialog";
import RetroSpinner from "@ui/components/ui/retro-spinner";
import { EditableTitle } from "@ui/components/EditableTitle";
import ProjectChatPanel from "@ui/components/writing/ProjectChatPanel";
import ProjectDocumentEditor from "@ui/components/writing/ProjectDocumentEditor";
import {
    ProjectArtifact,
    createProjectArtifact,
    listProjectArtifacts,
} from "@core/chorus/ProjectFiles";
import * as ProjectAPI from "@core/chorus/api/ProjectAPI";

export default function ProjectWorkspace() {
    const { projectId } = useParams<{ projectId: string }>();
    const navigate = useNavigate();
    const projectsQuery = useQuery(ProjectAPI.projectQueries.list());
    const renameProject = ProjectAPI.useRenameProject();
    const [artifacts, setArtifacts] = useState<ProjectArtifact[]>([]);
    const [activeArtifactId, setActiveArtifactId] = useState<string | null>(
        null,
    );
    const [isArtifactsLoading, setIsArtifactsLoading] = useState(true);
    const [isAddArtifactOpen, setIsAddArtifactOpen] = useState(false);
    const [newArtifactName, setNewArtifactName] = useState("");

    const project = useMemo(
        () =>
            projectsQuery.data?.find((candidate) => candidate.id === projectId),
        [projectsQuery.data, projectId],
    );

    const loadArtifacts = useCallback(async () => {
        if (!projectId) return;
        setIsArtifactsLoading(true);
        try {
            const items = await listProjectArtifacts(projectId);
            setArtifacts(items);
            if (items.length > 0) {
                setActiveArtifactId((current) => current ?? items[0].id);
            }
        } catch (error) {
            console.error("Failed to load artifacts", error);
            toast.error("Unable to load artifacts");
        } finally {
            setIsArtifactsLoading(false);
        }
    }, [projectId]);

    useEffect(() => {
        void loadArtifacts();
    }, [loadArtifacts]);

    if (!projectId) {
        return (
            <div className="flex h-screen items-center justify-center text-sm text-muted-foreground">
                Project not found.
            </div>
        );
    }

    if (projectsQuery.isPending) {
        return (
            <div className="flex h-screen items-center justify-center">
                <RetroSpinner />
            </div>
        );
    }

    if (projectsQuery.isError || !project) {
        return (
            <div className="flex h-screen items-center justify-center text-sm text-muted-foreground">
                Unable to load this project.
            </div>
        );
    }

    const handleAddArtifact = async () => {
        if (!projectId || !newArtifactName.trim()) return;

        try {
            const artifact = await createProjectArtifact(
                projectId,
                newArtifactName,
            );
            setArtifacts((prev) => [...prev, artifact]);
            setActiveArtifactId(artifact.id);
            setNewArtifactName("");
            setIsAddArtifactOpen(false);
        } catch (error) {
            console.error("Failed to create artifact", error);
            toast.error("Unable to create artifact");
        }
    };

    return (
        <div className="min-h-screen bg-background px-6 py-8">
            <div className="mx-auto max-w-7xl rounded-[32px] border border-border/80 bg-card/60 shadow-diffuse">
                <div className="flex flex-wrap items-center gap-3 border-b border-border/60 px-6 py-4">
                    <Button
                        variant="ghost"
                        size="iconSm"
                        onClick={() => navigate("/")}
                        className="h-8 w-8"
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <span className="text-xs uppercase tracking-widest text-muted-foreground">
                        Project
                    </span>
                    <EditableTitle
                        title={project.name || ""}
                        onUpdate={async (newName) => {
                            await renameProject.mutateAsync({
                                projectId,
                                newName,
                            });
                        }}
                        className="text-lg font-medium"
                        editClassName="h-8 text-lg px-1 py-0 border-none"
                        placeholder="Untitled project"
                        showEditIcon={false}
                        disabled={false}
                    />
                </div>

                <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-[180px_minmax(0,1fr)_minmax(0,1.1fr)]">
                    <div className="flex flex-col gap-3">
                        <div className="text-xs uppercase tracking-widest text-muted-foreground">
                            Artifacts
                        </div>
                        <div className="flex flex-col gap-3">
                            {isArtifactsLoading ? (
                                <div className="flex items-center justify-center rounded-2xl border border-border/70 bg-background/60 py-6">
                                    <RetroSpinner />
                                </div>
                            ) : (
                                artifacts.map((artifact) => (
                                    <button
                                        key={artifact.id}
                                        onClick={() =>
                                            setActiveArtifactId(artifact.id)
                                        }
                                        className={cn(
                                            "rounded-2xl border px-4 py-3 text-left text-sm font-medium transition",
                                            "border-border/70 bg-background/60 hover:border-foreground/30 hover:bg-muted/40",
                                            activeArtifactId === artifact.id &&
                                                "border-foreground/40 bg-muted/50",
                                        )}
                                    >
                                        {artifact.name}
                                    </button>
                                ))
                            )}
                            <button
                                onClick={() => setIsAddArtifactOpen(true)}
                                className="rounded-2xl border border-dashed border-border/70 bg-background/60 px-4 py-3 text-left text-sm text-muted-foreground transition hover:border-foreground/30 hover:text-foreground"
                            >
                                <span className="flex items-center gap-2">
                                    <Plus className="h-4 w-4" />
                                    add new artifact type
                                </span>
                            </button>
                        </div>
                    </div>

                    <div className="flex min-h-[520px] flex-col overflow-hidden rounded-3xl border border-border/70 bg-background/60">
                        <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
                            <div className="text-sm font-medium">Chat</div>
                            <div className="text-xs text-muted-foreground">
                                Draft alongside your document
                            </div>
                        </div>
                        <ProjectChatPanel projectId={projectId} />
                    </div>

                    <div className="flex min-h-[520px] flex-col overflow-hidden rounded-3xl border border-border/70 bg-background/60">
                        <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
                            <div className="text-sm font-medium">Document</div>
                            <div className="text-xs text-muted-foreground">
                                document.md
                            </div>
                        </div>
                        <ProjectDocumentEditor projectId={projectId} />
                    </div>
                </div>
            </div>

            <Dialog open={isAddArtifactOpen} onOpenChange={setIsAddArtifactOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Add an artifact type</DialogTitle>
                        <DialogDescription>
                            Create a new folder for notes or references in this
                            project.
                        </DialogDescription>
                    </DialogHeader>
                    <Input
                        value={newArtifactName}
                        onChange={(event) =>
                            setNewArtifactName(event.target.value)
                        }
                        placeholder="Artifact name"
                        className="h-10 select-text"
                    />
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setIsAddArtifactOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button onClick={() => void handleAddArtifact()}>
                            Create
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
