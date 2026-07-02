import { appDataDir, join } from "@tauri-apps/api/path";
import { exists, mkdir, readDir, readTextFile, writeTextFile } from "@tauri-apps/plugin-fs";

const PROJECTS_ROOT_DIR = "projects";
const DOCUMENT_FILE_NAME = "document.md";
const ASSETS_DIR_NAME = "assets";

const DEFAULT_ARTIFACTS = ["Sources", "Inspiration", "Agents", "Outline"];

const DEFAULT_DOCUMENT_CONTENT = `# This can be a H1

below which there can be a lot of other text with rich text formatting

below which there can be a lot of other text with rich text formatting

below which there can be a lot of other text with rich text formatting

below which there can be a lot of other text with rich text formatting
`;

export type ProjectArtifact = {
    id: string;
    name: string;
    path: string;
    isDefault: boolean;
};

const slugifyArtifactName = (value: string) =>
    value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "")
        .slice(0, 64);

const displayNameFromSlug = (slug: string) =>
    slug
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase());

const defaultArtifactSlugs = DEFAULT_ARTIFACTS.map(slugifyArtifactName);

export async function getProjectDir(projectId: string): Promise<string> {
    const baseDir = await appDataDir();
    return await join(baseDir, PROJECTS_ROOT_DIR, projectId);
}

export async function getProjectDocumentPath(
    projectId: string,
): Promise<string> {
    const projectDir = await getProjectDir(projectId);
    return await join(projectDir, DOCUMENT_FILE_NAME);
}

export async function ensureProjectStructure(projectId: string): Promise<{
    projectDir: string;
    documentPath: string;
}> {
    const projectDir = await getProjectDir(projectId);
    await mkdir(projectDir, { recursive: true });

    const assetsDir = await join(projectDir, ASSETS_DIR_NAME);
    if (!(await exists(assetsDir))) {
        await mkdir(assetsDir, { recursive: true });
    }

    for (const artifactName of DEFAULT_ARTIFACTS) {
        const slug = slugifyArtifactName(artifactName);
        const artifactDir = await join(projectDir, slug);
        if (!(await exists(artifactDir))) {
            await mkdir(artifactDir, { recursive: true });
        }
    }

    const documentPath = await join(projectDir, DOCUMENT_FILE_NAME);
    if (!(await exists(documentPath))) {
        await writeTextFile(documentPath, DEFAULT_DOCUMENT_CONTENT);
    }

    return { projectDir, documentPath };
}

export async function readProjectDocument(projectId: string): Promise<string> {
    const { documentPath } = await ensureProjectStructure(projectId);
    return await readTextFile(documentPath);
}

export async function writeProjectDocument(
    projectId: string,
    contents: string,
): Promise<void> {
    const { documentPath } = await ensureProjectStructure(projectId);
    await writeTextFile(documentPath, contents);
}

export async function listProjectArtifacts(
    projectId: string,
): Promise<ProjectArtifact[]> {
    const { projectDir } = await ensureProjectStructure(projectId);
    const entries = await readDir(projectDir);

    const artifacts = await Promise.all(
        entries
            .filter(
                (entry) =>
                    entry.isDirectory &&
                    entry.name !== ASSETS_DIR_NAME &&
                    !entry.name.startsWith("."),
            )
            .map(async (entry) => {
                const artifactPath = await join(projectDir, entry.name);
                return {
                    id: entry.name,
                    name: displayNameFromSlug(entry.name),
                    path: artifactPath,
                    isDefault: defaultArtifactSlugs.includes(entry.name),
                };
            }),
    );

    const defaultArtifacts = defaultArtifactSlugs
        .map((slug) => artifacts.find((artifact) => artifact.id === slug))
        .filter((artifact): artifact is ProjectArtifact => Boolean(artifact));

    const customArtifacts = artifacts
        .filter((artifact) => !artifact.isDefault)
        .sort((a, b) => a.name.localeCompare(b.name));

    return [...defaultArtifacts, ...customArtifacts];
}

export async function createProjectArtifact(
    projectId: string,
    name: string,
): Promise<ProjectArtifact> {
    const trimmedName = name.trim();
    const slug = slugifyArtifactName(trimmedName);

    if (!slug) {
        throw new Error("Artifact name must include letters or numbers.");
    }

    const projectDir = await getProjectDir(projectId);
    await mkdir(projectDir, { recursive: true });

    const artifactDir = await join(projectDir, slug);
    if (!(await exists(artifactDir))) {
        await mkdir(artifactDir, { recursive: true });
    }

    return {
        id: slug,
        name: trimmedName,
        path: artifactDir,
        isDefault: defaultArtifactSlugs.includes(slug),
    };
}
