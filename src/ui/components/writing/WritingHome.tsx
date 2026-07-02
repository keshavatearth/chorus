import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FolderOpen, Plus } from "lucide-react";
import { Input } from "@ui/components/ui/input";
import { Button } from "@ui/components/ui/button";
import RetroSpinner from "@ui/components/ui/retro-spinner";
import * as ProjectAPI from "@core/chorus/api/ProjectAPI";

export default function WritingHome() {
    const navigate = useNavigate();
    const projectsQuery = useQuery(ProjectAPI.projectQueries.list());
    const createProject = ProjectAPI.useCreateProject();
    const renameProject = ProjectAPI.useRenameProject();
    const [draftName, setDraftName] = useState("");

    const projects = useMemo(
        () =>
            (projectsQuery.data ?? []).filter(
                (project) =>
                    !["default", "quick-chat"].includes(project.id),
            ),
        [projectsQuery.data],
    );

    const handleCreateProject = async (name?: string) => {
        const trimmedName = name?.trim();
        const projectId = await createProject.mutateAsync();
        if (trimmedName) {
            await renameProject.mutateAsync({ projectId, newName: trimmedName });
        }
        setDraftName("");
    };

    if (projectsQuery.isPending) {
        return (
            <div className="flex h-screen items-center justify-center">
                <RetroSpinner />
            </div>
        );
    }

    if (projectsQuery.isError) {
        return (
            <div className="flex h-screen items-center justify-center text-sm text-destructive">
                Unable to load projects.
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background px-6 py-12">
            <div className="mx-auto max-w-5xl rounded-[32px] border border-border/80 bg-card/60 p-8 shadow-diffuse">
                <div className="mx-auto max-w-2xl space-y-6">
                    <form
                        className="flex flex-col gap-3 sm:flex-row"
                        onSubmit={(event) => {
                            event.preventDefault();
                            if (createProject.isPending) return;
                            void handleCreateProject(draftName);
                        }}
                    >
                        <Input
                            value={draftName}
                            onChange={(event) => setDraftName(event.target.value)}
                            placeholder="What do you want to write today?"
                            className="h-12 text-base select-text"
                        />
                        <Button
                            type="submit"
                            className="h-12 px-5"
                            disabled={createProject.isPending}
                        >
                            Start project
                        </Button>
                    </form>

                    <Button
                        variant="outline"
                        className="h-12 w-full justify-center gap-2 text-sm sm:w-auto"
                        onClick={() => void handleCreateProject()}
                        disabled={createProject.isPending}
                    >
                        <Plus className="h-4 w-4" />
                        or just start a new blank project
                    </Button>

                    <div className="pt-6">
                        <div className="text-xs uppercase tracking-widest text-muted-foreground">
                            past projects
                        </div>
                        <div className="mt-3 space-y-2">
                            {projects.length === 0 && (
                                <div className="text-sm text-muted-foreground">
                                    No projects yet. Start one above.
                                </div>
                            )}
                            {projects.map((project) => (
                                <button
                                    key={project.id}
                                    onClick={() =>
                                        navigate(`/projects/${project.id}`)
                                    }
                                    className="flex w-full items-center justify-between rounded-2xl border border-border/70 bg-background/60 px-4 py-3 text-left text-sm font-medium text-foreground transition hover:border-foreground/30 hover:bg-muted/40"
                                >
                                    <span className="flex items-center gap-3">
                                        <FolderOpen className="h-4 w-4 text-muted-foreground" />
                                        {project.name || "Untitled project"}
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                        {new Date(
                                            project.updatedAt,
                                        ).toLocaleDateString()}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
