
/* ============================================
   BUILD LOGIC TERRAIN GENERATOR
   Minecraft-style procedural terrain
   Roblox block save-string compatible
============================================ */

let currentSaveString = "";

// --------------------------------------------
// MATERIALS
// Roblox material identifiers
// --------------------------------------------

const MATERIAL = {
    grass: "5",
    dirt: "d",       // Concrete
    stone: "e",      // Cobblestone
    wood: "8",
    leaves: "5",
    water: "2",      // Glass, hollow block
    snow: "7",       // Sand
    ore: "b"         // Metal
};

// --------------------------------------------
// COLORS
// --------------------------------------------

const COLORS = {
    grass: [80, 175, 65],
    darkGrass: [55, 135, 45],
    dirt: [115, 77, 48],
    stone: [115, 115, 115],
    mountainStone: [135, 135, 135],
    snow: [235, 240, 245],
    wood: [110, 75, 43],
    leaves: [45, 130, 45],
    water: [35, 115, 220],

    coal: [35, 35, 35],
    iron: [190, 160, 135],
    gold: [240, 190, 45],
    diamond: [50, 220, 220],
    redstone: [190, 35, 35],

    default: [255, 255, 255]
};

// --------------------------------------------
// CONFIGURATION
// --------------------------------------------

const CONFIG = {
    seaLevel: 0.25,

    terrain: {
        base: 0.29,
        amplitude: 0.22,
        scale: 0.018,

        mountainScale: 0.009,
        mountainStrength: 0.24
    },

    dirtDepth: 4,

    mountains: {
        stoneHeight: 0.43,
        snowHeight: 0.57,
        steepness: 4
    },

    trees: {
        density: 0.018,
        minHeight: 4,
        maxHeight: 6
    },

    caves: {
        scale: 0.045,
        threshold: 0.66,
        minDepth: 4,
        maxDepth: 0.78
    },

    entrances: {
        spacing: 23,
        radius: 3,
        length: 13
    },

    water: {
        variation: 3
    },

    ores: [
        {
            name: "coal",
            color: COLORS.coal,
            minY: 3,
            maxDepth: 0.75,
            chance: 0.035,
            size: [3, 9]
        },
        {
            name: "iron",
            color: COLORS.iron,
            minY: 3,
            maxDepth: 0.55,
            chance: 0.019,
            size: [2, 6]
        },
        {
            name: "gold",
            color: COLORS.gold,
            minY: 2,
            maxDepth: 0.32,
            chance: 0.008,
            size: [2, 5]
        },
        {
            name: "diamond",
            color: COLORS.diamond,
            minY: 1,
            maxDepth: 0.17,
            chance: 0.003,
            size: [1, 4]
        },
        {
            name: "redstone",
            color: COLORS.redstone,
            minY: 2,
            maxDepth: 0.25,
            chance: 0.012,
            size: [2, 6]
        }
    ]
};

// --------------------------------------------
// SEEDED RANDOM
// --------------------------------------------

let worldSeed = 0;

function setSeed(seed) {
    worldSeed = seed >>> 0;
}

function hash2D(x, z) {
    let h = Math.imul(x | 0, 374761393);
    h = (h + Math.imul(z | 0, 668265263)) | 0;
    h = (h + Math.imul(worldSeed | 0, 1103515245)) | 0;

    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;

    return (h >>> 0) / 4294967296;
}

function hash3D(x, y, z) {
    let h = Math.imul(x | 0, 374761393);
    h ^= Math.imul(y | 0, 668265263);
    h ^= Math.imul(z | 0, 1442695041);
    h ^= worldSeed;

    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;

    return (h >>> 0) / 4294967296;
}

function randomAt(x, y, z) {
    return hash3D(x, y, z);
}

function smooth(t) {
    return t * t * (3 - 2 * t);
}

// --------------------------------------------
// 2D VALUE NOISE
// --------------------------------------------

function noise2D(x, z) {
    const ix = Math.floor(x);
    const iz = Math.floor(z);

    const fx = smooth(x - ix);
    const fz = smooth(z - iz);

    const a = hash2D(ix, iz);
    const b = hash2D(ix + 1, iz);
    const c = hash2D(ix, iz + 1);
    const d = hash2D(ix + 1, iz + 1);

    const ab = a + (b - a) * fx;
    const cd = c + (d - c) * fx;

    return ab + (cd - ab) * fz;
}

// --------------------------------------------
// 3D VALUE NOISE
// --------------------------------------------

function noise3D(x, y, z) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);

    const fx = smooth(x - ix);
    const fy = smooth(y - iy);
    const fz = smooth(z - iz);

    const a = noise2D(ix, iz);
    const b = noise2D(ix + 1, iz);
    const c = noise2D(ix, iz + 1);
    const d = noise2D(ix + 1, iz + 1);

    const e = noise2D(ix, iz);
    const f = noise2D(ix + 1, iz);
    const g = noise2D(ix, iz + 1);
    const h = noise2D(ix + 1, iz + 1);

    // Independent vertical variation.
    const n000 = hash3D(ix, iy, iz);
    const n100 = hash3D(ix + 1, iy, iz);
    const n010 = hash3D(ix, iy + 1, iz);
    const n110 = hash3D(ix + 1, iy + 1, iz);

    const n001 = hash3D(ix, iy, iz + 1);
    const n101 = hash3D(ix + 1, iy, iz + 1);
    const n011 = hash3D(ix, iy + 1, iz + 1);
    const n111 = hash3D(ix + 1, iy + 1, iz + 1);

    const x00 = n000 + (n100 - n000) * fx;
    const x10 = n010 + (n110 - n010) * fx;
    const x01 = n001 + (n101 - n001) * fx;
    const x11 = n011 + (n111 - n011) * fx;

    const y0 = x00 + (x10 - x00) * fy;
    const y1 = x01 + (x11 - x01) * fy;

    return y0 + (y1 - y0) * fz;
}

// --------------------------------------------
// FRACTAL BROWNIAN MOTION
// --------------------------------------------

function fbm2D(x, z, octaves = 4) {
    let value = 0;
    let amplitude = 1;
    let frequency = 1;
    let total = 0;

    for (let i = 0; i < octaves; i++) {
        value += noise2D(x * frequency, z * frequency) * amplitude;

        total += amplitude;
        amplitude *= 0.5;
        frequency *= 2;
    }

    return value / total;
}

function getHeight(x, z, h) {
    const t = CONFIG.terrain;

    const broad = fbm2D(
        x * t.scale,
        z * t.scale,
        5
    );

    const mountains = fbm2D(
        x * t.mountainScale,
        z * t.mountainScale,
        4
    );

    const ridge = 1 - Math.abs(mountains * 2 - 1);

    let height =
        h * t.base +
        (broad - 0.5) * h * t.amplitude +
        Math.pow(ridge, 2) * h * t.mountainStrength;

    // Smaller surface details.
    height += (noise2D(x * 0.075, z * 0.075) - 0.5) * 3;

    return Math.max(
        4,
        Math.min(h - 5, Math.floor(height))
    );
}

// --------------------------------------------
// BLOCK STORAGE
// --------------------------------------------

function blockKey(x, y, z) {
    return `${x},${y},${z}`;
}

function makeBlock(x, y, z, color, material, extra = {}) {
    return {
        code: "G",
        x, y, z,
        color,
        material,
        isTree: false,
        isOre: false,
        ...extra
    };
}

function addBlock(map, block) {
    map.set(
        blockKey(block.x, block.y, block.z),
        block
    );
}

function removeBlock(map, x, y, z) {
    map.delete(blockKey(x, y, z));
}

// --------------------------------------------
// TERRAIN GENERATION
// --------------------------------------------

function generateBaseTerrain(w, h, d, map, heights) {
    const seaLevel = Math.floor(h * CONFIG.seaLevel);

    for (let x = 0; x < w; x++) {
        for (let z = 0; z < d; z++) {

            let top = getHeight(x, z, h);

            const index = x * d + z;
            heights[index] = top;

            // River noise.
            const riverNoise = Math.abs(
                fbm2D(x * 0.012 + 100, z * 0.012 + 100, 3) -
                0.5
            );

            const isRiver = riverNoise < 0.025;

            if (isRiver) {
                top = Math.min(top, seaLevel - 2);
            }

            // Steep slopes are exposed stone.
            let steep = false;

            for (const [dx, dz] of [
                [1, 0], [-1, 0], [0, 1], [0, -1]
            ]) {
                const nx = x + dx;
                const nz = z + dz;

                if (nx < 0 || nz < 0 || nx >= w || nz >= d) continue;

                const neighbor = getHeight(nx, nz, h);

                if (Math.abs(neighbor - top) >= CONFIG.mountains.steepness) {
                    steep = true;
                    break;
                }
            }

            const mountain = top / h;

            let surfaceColor;
            let surfaceMaterial;

            if (mountain >= CONFIG.mountains.snowHeight) {
                surfaceColor = COLORS.snow;
                surfaceMaterial = MATERIAL.snow;
            } else if (
                mountain >= CONFIG.mountains.stoneHeight ||
                steep
            ) {
                surfaceColor = COLORS.mountainStone;
                surfaceMaterial = MATERIAL.stone;
            } else if (isRiver) {
                surfaceColor = COLORS.dirt;
                surfaceMaterial = MATERIAL.dirt;
            } else {
                surfaceColor = COLORS.grass;
                surfaceMaterial = MATERIAL.grass;
            }

            // Underground layers.
            for (let y = 0; y <= top; y++) {

                let color = COLORS.stone;
                let material = MATERIAL.stone;

                const depth = top - y;

                if (depth === 0) {
                    color = surfaceColor;
                    material = surfaceMaterial;
                } else if (depth <= CONFIG.dirtDepth) {

                    if (surfaceMaterial === MATERIAL.snow) {
                        color = COLORS.stone;
                        material = MATERIAL.stone;
                    } else if (surfaceMaterial === MATERIAL.stone) {
                        color = COLORS.stone;
                        material = MATERIAL.stone;
                    } else {
                        color = COLORS.dirt;
                        material = MATERIAL.dirt;
                    }
                }

                // Bedrock-like bottom layer.
                if (y === 0) {
                    color = [55, 55, 55];
                    material = MATERIAL.stone;
                }

                addBlock(map, makeBlock(
                    x, y, z, color, material
                ));
            }

            // Variable-height water.
            // Rivers follow terrain rather than using one
            // identical water height everywhere.
            const waterVariation = Math.floor(
                (fbm2D(x * 0.025 + 300, z * 0.025 + 300, 3) - 0.5) *
                CONFIG.water.variation
            );

            let waterTop = seaLevel + waterVariation;

            if (isRiver) {
                waterTop = Math.min(
                    seaLevel + waterVariation,
                    top + 3
                );
            }

            if (top < waterTop) {
                for (let y = top + 1; y <= waterTop; y++) {
                    addBlock(map, {
                        code: "{",
                        x, y, z,
                        color: COLORS.water,
                        material: MATERIAL.water,
                        isTree: false,
                        isOre: false,
                        isWater: true
                    });
                }
            }
        }
    }
}

// --------------------------------------------
// CAVES
// --------------------------------------------

function carveCaves(w, h, d, map) {
    const cfg = CONFIG.caves;

    for (let x = 1; x < w - 1; x++) {
        for (let z = 1; z < d - 1; z++) {

            const surface = getHeight(x, z, h);

            for (let y = cfg.minDepth; y < surface - 2; y++) {

                if (y / h > cfg.maxDepth) continue;

                const n = noise3D(
                    x * cfg.scale,
                    y * cfg.scale,
                    z * cfg.scale
                );

                // Additional stretched noise creates
                // connected tunnel-like formations.
                const tunnel = noise3D(
                    x * cfg.scale * 1.5 + 80,
                    y * cfg.scale * 0.7,
                    z * cfg.scale * 1.5 + 80
                );

                if (
                    n > cfg.threshold &&
                    tunnel > 0.37
                ) {
                    removeBlock(map, x, y, z);
                }
            }
        }
    }
}

// --------------------------------------------
// OUTSIDE CAVE ENTRANCES
// --------------------------------------------

function carveEntranceTunnel(map, w, h, d, side, start, seedOffset) {
    const cfg = CONFIG.entrances;

    const radius = cfg.radius;
    const length = cfg.length;

    const verticalOffset = Math.floor(
        hash2D(start + seedOffset, seedOffset + 91) * 5
    );

    let startX, startZ, dirX, dirZ;

    if (side === 0) {
        startX = 0;
        startZ = start;
        dirX = 1;
        dirZ = 0;
    } else if (side === 1) {
        startX = w - 1;
        startZ = start;
        dirX = -1;
        dirZ = 0;
    } else if (side === 2) {
        startX = start;
        startZ = 0;
        dirX = 0;
        dirZ = 1;
    } else {
        startX = start;
        startZ = d - 1;
        dirX = 0;
        dirZ = -1;
    }

    const surface = getHeight(startX, startZ, h);
    const centerY = Math.max(
        5,
        Math.min(surface - 3, Math.floor(surface * 0.55) + verticalOffset)
    );

    for (let step = 0; step < length; step++) {
        const cx = startX + dirX * step;
        const cz = startZ + dirZ * step;

        const cy = centerY + Math.floor(
            Math.sin(step * 0.3 + seedOffset) * 1.5
        );

        const currentRadius = radius + Math.sin(step * 0.4) * 0.5;

        for (let dx = -currentRadius; dx <= currentRadius; dx++) {
            for (let dy = -currentRadius; dy <= currentRadius; dy++) {
                for (let dz = -currentRadius; dz <= currentRadius; dz++) {

                    const nx = cx + dx;
                    const ny = cy + dy;
                    const nz = cz + dz;

                    if (
                        nx < 0 || ny < 1 || nz < 0 ||
                        nx >= w || ny >= h || nz >= d
                    ) continue;

                    if (
                        dx * dx + dy * dy + dz * dz <=
                        currentRadius * currentRadius
                    ) {
                        removeBlock(map, nx, ny, nz);
                    }
                }
            }
        }
    }
}

function generateCaveEntrances(w, h, d, map) {
    const spacing = CONFIG.entrances.spacing;

    for (let side = 0; side < 4; side++) {
        const max = side < 2 ? d : w;

        for (
            let position = spacing;
            position < max - spacing;
            position += spacing
        ) {
            if (hash2D(position, side * 71 + 13) > 0.72) {
                continue;
            }

            carveEntranceTunnel(
                map, w, h, d,
                side,
                position,
                side * 137 + position
            );
        }
    }
}

// --------------------------------------------
// ORE GENERATION
// --------------------------------------------

function generateOres(w, h, d, map) {
    for (const ore of CONFIG.ores) {

        for (let x = 1; x < w - 1; x++) {
            for (let z = 1; z < d - 1; z++) {

                const surface = getHeight(x, z, h);

                if (hash2D(
                    x * 13 + ore.minY,
                    z * 17 + ore.maxDepth * 100
                ) > ore.chance) continue;

                const maxY = Math.min(
                    surface - 5,
                    Math.floor(h * ore.maxDepth)
                );

                if (maxY <= ore.minY) continue;

                let y = ore.minY + Math.floor(
                    hash2D(x * 7 + 31, z * 11 + 53) *
                    (maxY - ore.minY)
                );

                const size = ore.size[0] + Math.floor(
                    hash2D(x * 19, z * 23) *
                    (ore.size[1] - ore.size[0] + 1)
                );

                let vx = x;
                let vy = y;
                let vz = z;

                for (let i = 0; i < size; i++) {

                    const key = blockKey(vx, vy, vz);
                    const block = map.get(key);

                    if (
                        block &&
                        block.material === MATERIAL.stone &&
                        block.code === "G"
                    ) {
                        block.color = ore.color;
                        block.material = MATERIAL.ore;
                        block.isOre = true;
                    }

                    const dir = Math.floor(
                        randomAt(vx * 3 + i, vy * 7, vz * 5 + i) * 6
                    );

                    if (dir === 0) vx++;
                    if (dir === 1) vx--;
                    if (dir === 2) vy++;
                    if (dir === 3) vy--;
                    if (dir === 4) vz++;
                    if (dir === 5) vz--;

                    vx = Math.max(1, Math.min(w - 2, vx));
                    vy = Math.max(1, Math.min(maxY, vy));
                    vz = Math.max(1, Math.min(d - 2, vz));
                }
            }
        }
    }
}

// --------------------------------------------
// TREES
// All parts use ordinary G blocks.
// --------------------------------------------

function canPlaceTree(map, x, z, w, d, heights, h) {
    if (
        x < 3 || z < 3 ||
        x >= w - 3 || z >= d - 3
    ) return false;

    const ground = heights[x * d + z];

    if (ground < h * 0.28) return false;
    if (ground > h * 0.65) return false;

    const surface = map.get(blockKey(x, ground, z));

    if (!surface) return false;

    if (
        surface.material !== MATERIAL.grass
    ) return false;

    // Avoid trees underwater and on steep slopes.
    for (const [dx, dz] of [
        [1, 0], [-1, 0], [0, 1], [0, -1]
    ]) {
        const neighbor = heights[
            (x + dx) * d + z + dz
        ];

        if (Math.abs(neighbor - ground) > 2) return false;
    }

    return true;
}

function placeTree(map, x, z, ground, w, h, d) {
    const treeHeight = CONFIG.trees.minHeight +
        Math.floor(
            hash2D(x * 13 + 5, z * 17 + 7) *
            (CONFIG.trees.maxHeight - CONFIG.trees.minHeight + 1)
        );

    const trunkTop = ground + treeHeight;

    // Trunk: ordinary blocks.
    for (let y = ground + 1; y <= trunkTop; y++) {
        addBlock(map, makeBlock(
            x, y, z,
            COLORS.wood,
            MATERIAL.wood,
            { isTree: true }
        ));
    }

    // Main canopy.
    for (let layer = 0; layer < 4; layer++) {

        const radius = layer === 3 ? 1 : (layer === 2 ? 2 : 2);
        const y = trunkTop - 1 + layer;

        for (let dx = -radius; dx <= radius; dx++) {
            for (let dz = -radius; dz <= radius; dz++) {

                if (
                    Math.abs(dx) === radius &&
                    Math.abs(dz) === radius &&
                    hash2D(x + dx * 31 + layer, z + dz * 17) < 0.4
                ) continue;

                const nx = x + dx;
                const nz = z + dz;

                if (
                    nx < 0 || nz < 0 ||
                    nx >= w || nz >= d ||
                    y >= h
                ) continue;

                const key = blockKey(nx, y, nz);

                if (!map.has(key)) {
                    addBlock(map, makeBlock(
                        nx, y, nz,
                        COLORS.leaves,
                        MATERIAL.leaves,
                        { isTree: true }
                    ));
                }
            }
        }
    }
}

function generateTrees(w, h, d, map, heights) {
    for (let x = 3; x < w - 3; x++) {
        for (let z = 3; z < d - 3; z++) {

            if (
                hash2D(x * 3 + 17, z * 5 + 31) >
                CONFIG.trees.density
            ) continue;

            if (!canPlaceTree(map, x, z, w, d, heights, h)) {
                continue;
            }

            placeTree(
                map,
                x, z,
                heights[x * d + z],
                w, h, d
            );
        }
    }
}

// --------------------------------------------
// HOLLOW TERRAIN
// Removes fully enclosed interior blocks.
// Leaves a shell while preserving caves,
// water, ores and trees.
// --------------------------------------------

function hollowTerrain(map) {
    const toRemove = [];

    for (const [key, b] of map) {

        if (
            b.isTree ||
            b.isOre ||
            b.isWater
        ) continue;

        let enclosed = true;

        for (const [dx, dy, dz] of [
            [1, 0, 0],
            [-1, 0, 0],
            [0, 1, 0],
            [0, -1, 0],
            [0, 0, 1],
            [0, 0, -1]
        ]) {
            if (!map.has(blockKey(
                b.x + dx,
                b.y + dy,
                b.z + dz
            ))) {
                enclosed = false;
                break;
            }
        }

        if (enclosed) toRemove.push(key);
    }

    for (const key of toRemove) {
        map.delete(key);
    }
}

// --------------------------------------------
// BEAM OPTIMIZATION
// --------------------------------------------

function applyBeams(blocks, map) {
    const used = new Set();
    const result = [];

    const dirs = [
        { dx: 1, dy: 0, dz: 0, name: "PLUS_X" },
        { dx: 0, dy: 1, dz: 0, name: "PLUS_Y" },
        { dx: 0, dy: 0, dz: 1, name: "PLUS_Z" }
    ];

    for (const b of blocks) {
        const k = blockKey(b.x, b.y, b.z);

        if (used.has(k)) continue;

        if (
            b.isTree ||
            b.isOre ||
            b.isWater
        ) {
            used.add(k);
            result.push(b);
            continue;
        }

        let bestLen = 1;
        let bestDir = null;

        for (const dir of dirs) {
            let len = 1;

            while (len < 8) {
                const nx = b.x + dir.dx * len;
                const ny = b.y + dir.dy * len;
                const nz = b.z + dir.dz * len;

                const nk = blockKey(nx, ny, nz);
                const target = map.get(nk);

                if (
                    !target ||
                    used.has(nk) ||
                    target.isTree ||
                    target.isOre ||
                    target.isWater ||
                    target.material !== b.material ||
                    target.color.join() !== b.color.join()
                ) break;

                len++;
            }

            if (len > bestLen) {
                bestLen = len;
                bestDir = dir;
            }
        }

        if (bestLen >= 2 && bestDir) {
            for (let i = 0; i < bestLen; i++) {
                used.add(blockKey(
                    b.x + bestDir.dx * i,
                    b.y + bestDir.dy * i,
                    b.z + bestDir.dz * i
                ));
            }

            result.push({
                ...b,
                beamLen: bestLen,
                dirName: bestDir.name
            });
        } else {
            used.add(k);
            result.push(b);
        }
    }

    return result;
}

// --------------------------------------------
// DOM HELPERS
// --------------------------------------------

function getElement(...ids) {
    for (const id of ids) {
        const el = document.getElementById(id);
        if (el) return el;
    }
    return null;
}

function getChecked(...ids) {
    return getElement(...ids)?.checked ?? false;
}

function getNumber(id, fallback, min, max) {
    const el = document.getElementById(id);
    const value = Number(el?.value);

    if (!Number.isFinite(value)) return fallback;

    return Math.max(min, Math.min(max, Math.floor(value)));
}

// --------------------------------------------
// MAIN GENERATOR
// --------------------------------------------

function generateTerrain() {
    try {
        const seedInput = getElement("seedInput");

        const seed = Number(seedInput?.value || 0);

        if (!Number.isFinite(seed)) {
            throw new Error("Invalid seed");
        }

        setSeed(seed);

        const w = getNumber("width", 128, 8, 256);
        const h = getNumber("height", 64, 16, 256);
        const d = getNumber("depth", 128, 8, 256);

        const useColors = getChecked("colorToggle", "colorsToggle", "useColors");
        const useMaterials = getChecked("materialToggle", "materialsToggle", "useMaterials");
        const useBeams = getChecked("beamToggle");
        const isHollow = getChecked("hollowToggle");
        const useCaves = getChecked("cavesToggle", "generateCavesToggle", "generateCaves");

        const map = new Map();

        const heights = new Int16Array(w * d);

        // 1. Generate terrain and water.
        generateBaseTerrain(w, h, d, map, heights);

        // 2. Generate caves.
        if (useCaves) {
            carveCaves(w, h, d, map);
            generateCaveEntrances(w, h, d, map);
        }

        // 3. Generate ores inside stone.
        generateOres(w, h, d, map);

        // 4. Generate trees.
        generateTrees(w, h, d, map, heights);

        // 5. Hollow terrain optimization.
        if (isHollow) {
            hollowTerrain(map);
        }

        // 6. Prepare blocks.
        let finalBlocks = Array.from(map.values());

        // 7. Beam optimization.
        if (useBeams) {
            finalBlocks = applyBeams(finalBlocks, map);
        }

        // 8. Encode save string.
        currentSaveString = finalBlocks.map(b => {

            const color = useColors
                ? b.color
                : COLORS.default;

            const material = useMaterials
                ? b.material
                : "";

            if (b.beamLen) {
                return Encoder.encodeBeam(
                    b.beamLen,
                    b.x,
                    b.y,
                    b.z,
                    color,
                    material,
                    b.dirName
                );
            }

            return Encoder.encodeBlock(
                b.code,
                b.x,
                b.y,
                b.z,
                color,
                material
            );

        }).join(";");

        const output = getElement("saveStringOutput", "output");

        if (output) {
            output.value = currentSaveString;
        }

        console.log("Terrain generated:", {
            seed,
            width: w,
            height: h,
            depth: d,
            blocks: finalBlocks.length,
            caves: useCaves,
            hollow: isHollow,
            beams: useBeams
        });

        return finalBlocks.length;

    } catch (error) {
        console.error("Terrain generation failed:", error);
        alert("Terrain generation failed: " + error.message);
    }
}

// --------------------------------------------
// DOWNLOAD
// --------------------------------------------

function downloadSaveString() {
    if (!currentSaveString) {
        return alert("Generate terrain first!");
    }

    const blob = new Blob(
        [currentSaveString],
        { type: "text/plain" }
    );

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    a.href = url;
    a.download = "terrain_export.txt";

    document.body.appendChild(a);
    a.click();
    a.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// --------------------------------------------
// GLOBAL ACCESS FOR HTML BUTTONS
// --------------------------------------------

window.generateTerrain = generateTerrain;
window.downloadSaveString = downloadSaveString;
