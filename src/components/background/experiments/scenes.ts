export const SCENES = [
    {
        id: "nebula",
        name: "Cloud nursery",
        number: 3,
        kind: "nebula",
        seconds: 18,
        image: "/space/cosmic-cliffs.webp",
        ink: [
            "274a66",
            "3e748b",
            "62acaf",
            "95cdbc",
            "a47046",
            "d19758",
            "eebd77",
            "ffe4ae",
        ],
        paper: [
            "8aa7ae",
            "5d919e",
            "387f88",
            "286d73",
            "aa8a60",
            "a1723f",
            "925827",
            "78451f",
        ],
    },
    {
        id: "stars",
        name: "Night archive",
        number: 4,
        kind: "stars",
        seconds: 12,
        image: null,
        ink: [
            "435373",
            "677f9e",
            "93abc8",
            "b7cde4",
            "d8e2f1",
            "ede4ca",
            "f7d19d",
            "fff5dc",
        ],
        paper: [
            "9ca8b3",
            "7f93a8",
            "5c7b98",
            "3e6586",
            "315472",
            "946c42",
            "a35b2f",
            "774020",
        ],
    },
    {
        id: "polar-jet",
        name: "Polar jet",
        number: 9,
        kind: "photo",
        seconds: 16,
        image: "/space/polar-jet-extended.webp",
        ink: [
            "66351f",
            "a65e2d",
            "d88943",
            "edb866",
            "f6d89d",
            "fff0cd",
            "427dac",
            "83b6d8",
        ],
        paper: [
            "a78a6f",
            "a16c40",
            "a9622e",
            "a35826",
            "8d481e",
            "70361c",
            "2465a8",
            "174d8e",
        ],
    },
    {
        id: "golden-vortex",
        name: "Golden vortex",
        number: 10,
        kind: "photo",
        seconds: 20,
        image: "/space/golden-vortex.webp",
        ink: [
            "64301e",
            "9d4823",
            "d16c29",
            "ed983d",
            "ffc561",
            "ffe69e",
            "fff6d9",
            "566f9e",
        ],
        paper: [
            "a08b71",
            "a27047",
            "af612e",
            "b05a22",
            "9a4a1c",
            "81381c",
            "632b21",
            "475c85",
        ],
    },
    {
        id: "pastel-lens-gold",
        name: "Golden lens",
        number: 15,
        kind: "photo",
        seconds: 20,
        image: "/space/pastel-lens-gold.webp",
        ink: [
            "494338",
            "796140",
            "b27d45",
            "d79d59",
            "edbb73",
            "f9d99b",
            "fff0bf",
            "fff9e7",
        ],
        paper: [
            "968d77",
            "8d7650",
            "966337",
            "a4642c",
            "91501f",
            "77401f",
            "60331f",
            "442b24",
        ],
    },
] as const;

export type Scene = (typeof SCENES)[number];
export type SceneId = Scene["id"];

const scenesById = new Map<string, Scene>(
    SCENES.map((scene) => [scene.id, scene]),
);
export function getScene(id: SceneId): Scene {
    const scene = scenesById.get(id);
    if (!scene) throw new RangeError(`Unknown background: ${id}`);
    return scene;
}
export function isSceneId(value: unknown): value is SceneId {
    return typeof value === "string" && scenesById.has(value);
}
export function isPhotoScene(id: SceneId) {
    return getScene(id).kind === "photo";
}
