
/* =========================================================
   GENERATOR.JS
   Minecraft-style procedural terrain generator
   Roblox block save-string format
========================================================= */

// =========================================================
// SEEDED RANDOM
// =========================================================

let randomSeed = 0;

function setSeed(seed) {
    randomSeed = seed >>> 0;
}

function random() {
    const x = Math.sin(randomSeed++) * 10000;
    return x - Math.floor(x);
}

function hash2D(x, z) {
    let h = Math.imul(x | 0, 374761393);
    h = (h + Math.imul(z | 0, 668265263)) | 0;
    h = (h + Math.imul(randomSeed | 0, 1103515245)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function hash3D(x, y, z) {
    let h = Math.imul(x | 0, 374761393);
    h ^= Math.imul(y | 0, 668265263);
    h ^= Math.imul(z | 0, 1442695041);
    h ^= randomSeed;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// =========================================================
// MATERIALS
// These are Roblox material codes, not array indexes.
// =========================================================

const MATERIALS = {
    grass: "5",
    dirt: "d",
    stone: "e",
    wood: "8",
    leaves: "5",
    water: "2",
    snow: "7",
    coal: "b",
    iron: "b",
    gold: "b",
    diamond: "b",
    redstone: "b"
};

// =========================================================
// COLORS
// =========================================================

const COLORS = {
    grass: [65, 160, 55],
    darkGrass: [45, 125, 45],
    dirt: [110, 75, 45],
    stone: [125, 125, 125],
    mountainStone: [145, 145, 145],
    snow: [245, 245, 250],
    wood: [115, 75, 40],
    leaves: [40, 125, 45],
    water: [35, 115, 220],

    coal: [35, 35, 35],
    iron: [190, 155, 125],
    gold: [245, 190, 40],
    diamond: [50, 220, 220],
    redstone: [190, 30, 30],

    bedrock: [45, 45, 45],
    default: [255, 255, 255]
};

// =========================================================
// GENERATION SETTINGS
// =========================================================

const CONFIG = {
    terrain: {
        baseHeight: 0.20,
        amplitude: 0.13,
        scale: 0.018,
        mountainScale: 0.008,
        mountainStrength: 0.35,
        detailScale: 0.07
    },

    water: {
        baseLevel: 0.22,
        variation: 3
    },

    mountains: {
        stoneHeight: 0.48,
        snowHeight: 0.65
    },

    caves: {
        scale: 0.045,
        threshold: 0.64,
        tunnelScale: 0.025,
        tunnelThreshold: 0.58,
        minDepth: 4
    },

    entrances: {
        spacing: 24,
        radius: 3,
        length: 14
    },

    trees: {
        density: 0.018,
        minHeight: 4,
        maxHeight: 6
    },

    ores: [
        {
            name: "coal",
            chance: 0.035,
            minDepth: 0.15,
            maxDepth: 0.85,
            size: [3, 8],
            color: COLORS.coal
        },
        {
            name: "iron",
            chance: 0.020,
            minDepth: 0.10,
            maxDepth: 0.65,
            size: [2, 6],
            color: COLORS.iron
        },
        {
            name: "gold",
            chance: 0.009,
            minDepth: 0.05,
            maxDepth: 0.35,
            size: [2, 5],
            color: COLORS.gold
        },
        {
            name: "redstone",
            chance: 0.012,
            minDepth: 0.05,
            maxDepth: 0.30,
            size: [2, 6],
            color: COLORS.redstone
        },
        {
            name: "diamond",
            chance: 0.003,
            minDepth: 0.02,
            maxDepth: 0.16,
            size: [1, 4],
            color: COLORS.diamond
        }
    ]
};

// =========================================================
// NOISE
// =========================================================

function fade(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a, b, t) {
    return a + (b - a) * t;
}

function valueNoise2D(x, z) {
    const ix = Math.floor(x);
    const iz = Math.floor(z);

    const fx = fade(x - ix);
    const fz = fade(z - iz);

    const a = hash2D(ix, iz);
    const b = hash2D(ix + 1, iz);
    const c = hash2D(ix, iz + 1);
    const d = hash2D(ix + 1, iz + 1);

    return lerp(
        lerp(a, b, fx),
        lerp(c, d, fx),
        fz
    );
}

function valueNoise3D(x, y, z) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);

    const fx = fade(x - ix);
    const fy = fade(y - iy);
    const fz = fade(z - iz);

    const n000 = hash3D(ix, iy, iz);
    const n100 = hash3D(ix + 1, iy, iz);
    const n010 = hash3D(ix, iy + 1, iz);
    const n110 = hash3D(ix + 1, iy + 1, iz);

    const n001 = hash3D(ix, iy, iz + 1);
    const n101 = hash3D(ix + 1, iy, iz + 1);
    const n011 = hash3D(ix, iy + 1, iz + 1);
    const n111 = hash3D(ix + 1, iy + 1, iz + 1);

    const x00 = lerp(n000, n100, fx);
    const x10 = lerp(n010, n110, fx);
    const x01 = lerp(n001, n101, fx);
    const x11 = lerp(n011, n111, fx);

    return lerp(
        lerp(x00, x10, fy),
        lerp(x01, x11, fy),
        fz
    );
}

function fbm2D(x, z, octaves = 4) {
    let value = 0;
    let amplitude = 1;
    let frequency = 1;
    let total = 0;

    for (let i = 0; i < octaves; i++) {
        value += valueNoise2D(
            x * frequency,
            z * frequency
        ) * amplitude;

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

    const mountain = fbm2D(
        x * t.mountainScale,
        z * t.mountainScale,
        4
    );

    const ridge = 1 - Math.abs(mountain * 2 - 1);

    const detail = valueNoise2D(
        x * t.detailScale,
        z * t.detailScale
    );

    let height =
        h * t.baseHeight +
        (broad - 0.5) * h * t.amplitude +
        Math.pow(ridge, 2) * h * t.mountainStrength +
        (detail - 0.5) * 3;

    return Math.max(
        4,
        Math.min(h - 5, Math.floor(height))
    );
}

// =========================================================
// BLOCK HELPERS
// =========================================================

const key = (x, y, z) => `${x},${y},${z}`;

function makeBlock(x, y, z, color, material, extra = {}) {
    return {
        code: "G",
        x, y, z,
        color,
        material,
        isTree: false,
        isOre: false,
        isWater: false,
        ...extra
    };
}

function addBlock(map, block) {
    map.set(key(block.x, block.y, block.z), block);
}

function getBlock(map, x, y, z) {
    return map.get(key(x, y, z));
}

// =========================================================
// TERRAIN OCCUPANCY
//
// Uint8Array stores the complete terrain before any
// hollowing is performed. This is the important fix.
// =========================================================

function createSolid(w, h, d) {
    return Array.from(
        { length: w },
        () => new Uint8Array(h * d)
    );
}

function solidIndex(y, z, d) {
    return y * d + z;
}

function isSolid(solid, x, y, z, w, h, d) {
    if (
        x < 0 || y < 0 || z < 0 ||
        x >= w || y >= h || z >= d
    ) return false;

    return solid[x][solidIndex(y, z, d)] === 1;
}

function setSolid(solid, x, y, z, d, value) {
    solid[x][solidIndex(y, z, d)] = value ? 1 : 0;
}

// A block is exposed if at least one of its six
// neighbours is empty or outside the world.

function isExposed(x, y, z, solid, w, h, d) {
    return (
        !isSolid(solid, x + 1, y, z, w, h, d) ||
        !isSolid(solid, x - 1, y, z, w, h, d) ||
        !isSolid(solid, x, y + 1, z, w, h, d) ||
        !isSolid(solid, x, y - 1, z, w, h, d) ||
        !isSolid(solid, x, y, z + 1, w, h, d) ||
        !isSolid(solid, x, y, z - 1, w, h, d)
    );
}

// =========================================================
// RIVERS AND HEIGHT DATA
// =========================================================

function generateHeightData(w, h, d) {
    const heights = Array.from(
        { length: w },
        () => new Int16Array(d)
    );

    const rivers = Array.from(
        { length: w },
        () => new Uint8Array(d)
    );

    const riverLevels = Array.from(
        { length: w },
        () => new Int16Array(d)
    );

    for (let x = 0; x < w; x++) {
        for (let z = 0; z < d; z++) {

            let height = getHeight(x, z, h);

            const riverNoise = Math.abs(
                fbm2D(
                    x * 0.014 + 100,
                    z * 0.014 + 100,
                    3
                ) - 0.5
            );

            const isRiver = riverNoise < 0.025;

            if (isRiver) {
                height = Math.min(
                    height,
                    Math.floor(h * 0.17)
                );
            }

            const waterNoise = fbm2D(
                x * 0.025 + 300,
                z * 0.025 + 300,
                3
            );

            const waterLevel =
                Math.floor(h * CONFIG.water.baseLevel) +
                Math.floor(
                    (waterNoise - 0.5) *
                    CONFIG.water.variation
                );

            heights[x][z] = height;
            rivers[x][z] = isRiver ? 1 : 0;

            riverLevels[x][z] = isRiver
                ? Math.min(waterLevel, height + 3)
                : waterLevel;
        }
    }

    return { heights, rivers, riverLevels };
}

// =========================================================
// GENERATE SOLID TERRAIN
// =========================================================

function generateSolidTerrain(w, h, d, solid, data) {
    const { heights } = data;

    for (let x = 0; x < w; x++) {
        for (let z = 0; z < d; z++) {

            const top = heights[x][z];

            for (let y = 0; y <= top; y++) {
                setSolid(solid, x, y, z, d, true);
            }
        }
    }
}

// =========================================================
// CAVE GENERATION
// =========================================================

function carveCaves(w, h, d, solid, heights) {
    const cfg = CONFIG.caves;

    for (let x = 1; x < w - 1; x++) {
        for (let z = 1; z < d - 1; z++) {

            const surface = heights[x][z];

            for (
                let y = cfg.minDepth;
                y < surface - 2;
                y++
            ) {
                const n = valueNoise3D(
                    x * cfg.scale,
                    y * cfg.scale,
                    z * cfg.scale
                );

                const tunnel = valueNoise3D(
                    x * cfg.tunnelScale + 100,
                    y * cfg.tunnelScale * 0.7,
                    z * cfg.tunnelScale + 100
                );

                if (
                    n > cfg.threshold &&
                    tunnel > cfg.tunnelThreshold
                ) {
                    setSolid(solid, x, y, z, d, false);
                }
            }
        }
    }
}

// =========================================================
// CAVE ENTRANCES ON WORLD EDGES
// =========================================================

function carveEntrance(
    solid, w, h, d,
    side, position, entranceSeed,
    heights
) {
    const cfg = CONFIG.entrances;

    let x, z, dx, dz;

    if (side === 0) {
        x = 0;
        z = position;
        dx = 1;
        dz = 0;
    } else if (side === 1) {
        x = w - 1;
        z = position;
        dx = -1;
        dz = 0;
    } else if (side === 2) {
        x = position;
        z = 0;
        dx = 0;
        dz = 1;
    } else {
        x = position;
        z = d - 1;
        dx = 0;
        dz = -1;
    }

    const surface = heights[x][z];

    const centerY = Math.max(
        5,
        Math.min(
            surface - 3,
            Math.floor(surface * 0.55) +
            Math.floor(hash2D(position + entranceSeed, side) * 4)
        )
    );

    for (let step = 0; step < cfg.length; step++) {
        const cx = x + dx * step;
        const cz = z + dz * step;

        const cy = centerY +
            Math.floor(Math.sin(step * 0.35) * 1.5);

        const radius = cfg.radius +
            Math.sin(step * 0.3) * 0.5;

        for (
            let ox = -Math.ceil(radius);
            ox <= Math.ceil(radius);
            ox++
        ) {
            for (
                let oy = -Math.ceil(radius);
                oy <= Math.ceil(radius);
                oy++
            ) {
                for (
                    let oz = -Math.ceil(radius);
                    oz <= Math.ceil(radius);
                    oz++
                ) {
                    const nx = cx + ox;
                    const ny = cy + oy;
                    const nz = cz + oz;

                    if (
                        nx < 0 || ny < 1 || nz < 0 ||
                        nx >= w || ny >= h || nz >= d
                    ) continue;

                    if (
                        ox * ox + oy * oy + oz * oz <=
                        radius * radius
                    ) {
                        setSolid(
                            solid, nx, ny, nz, d, false
                        );
                    }
                }
            }
        }
    }
}

function generateCaveEntrances(
    w, h, d, solid, heights
) {
    const spacing = CONFIG.entrances.spacing;

    for (let side = 0; side < 4; side++) {
        const length = side < 2 ? d : w;

        for (
            let position = spacing;
            position < length - spacing;
            position += spacing
        ) {
            if (
                hash2D(position + 51, side * 71 + 13) > 0.72
            ) continue;

            carveEntrance(
                solid,
                w, h, d,
                side,
                position,
                side * 137 + position,
                heights
            );
        }
    }
}

// =========================================================
// ORES
// =========================================================

function generateOres(w, h, d, solid, heights, oreMap) {
    for (const ore of CONFIG.ores) {

        for (let x = 1; x < w - 1; x++) {
            for (let z = 1; z < d - 1; z++) {

                const surface = heights[x][z];

                if (
                    hash2D(
                        x * 13 + 31,
                        z * 17 + ore.minDepth * 100
                    ) > ore.chance
                ) continue;

                const minY = Math.max(
                    1,
                    Math.floor(surface * ore.minDepth)
                );

                const maxY = Math.min(
                    surface - 4,
                    Math.floor(surface * ore.maxDepth)
                );

                if (maxY <= minY) continue;

                let vx = x;
                let vy = minY + Math.floor(
                    hash2D(x * 7 + 31, z * 11 + 53) *
                    (maxY - minY + 1)
                );
                let vz = z;

                const size = ore.size[0] + Math.floor(
                    hash2D(x * 19, z * 23) *
                    (ore.size[1] - ore.size[0] + 1)
                );

                for (let i = 0; i < size; i++) {

                    if (
                        vx > 0 && vx < w - 1 &&
                        vy > 0 && vy < h - 1 &&
                        vz > 0 && vz < d - 1 &&
                        isSolid(solid, vx, vy, vz, w, h, d)
                    ) {
                        oreMap.set(
                            key(vx, vy, vz),
                            ore
                        );
                    }

                    const direction = Math.floor(
                        hash3D(vx + i, vy * 3, vz - i) * 6
                    );

                    if (direction === 0) vx++;
                    if (direction === 1) vx--;
                    if (direction === 2) vy++;
                    if (direction === 3) vy--;
                    if (direction === 4) vz++;
                    if (direction === 5) vz--;

                    vx = Math.max(1, Math.min(w - 2, vx));
                    vy = Math.max(minY, Math.min(maxY, vy));
                    vz = Math.max(1, Math.min(d - 2, vz));
                }
            }
        }
    }
}

// =========================================================
// TERRAIN MATERIALS
// =========================================================

function getSurfaceType(x, z, data, h) {
    const top = data.heights[x][z];

    const mountainHeight = top / h;

    // Check nearby heights for steep cliffs.
    let steep = false;

    for (const [dx, dz] of [
        [1, 0], [-1, 0], [0, 1], [0, -1]
    ]) {
        const nx = x + dx;
        const nz = z + dz;

        if (
            nx < 0 || nz < 0 ||
            nx >= data.heights.length ||
            nz >= data.heights[0].length
        ) continue;

        if (
            Math.abs(
                data.heights[nx][nz] - top
            ) >= 4
        ) {
            steep = true;
            break;
        }
    }

    if (
        mountainHeight >= CONFIG.mountains.snowHeight
    ) {
        return {
            color: COLORS.snow,
            material: MATERIALS.snow
        };
    }

    if (
        mountainHeight >= CONFIG.mountains.stoneHeight ||
        steep
    ) {
        return {
            color: COLORS.mountainStone,
            material: MATERIALS.stone
        };
    }

    if (data.rivers[x][z]) {
        return {
            color: COLORS.dirt,
            material: MATERIALS.dirt
        };
    }

    return {
        color: COLORS.grass,
        material: MATERIALS.grass
    };
}

function getBlockMaterial(x, y, z, data, h, oreMap) {
    const ore = oreMap.get(key(x, y, z));

    if (ore) {
        return {
            color: ore.color,
            material: MATERIALS[ore.name],
            isOre: true
        };
    }

    const top = data.heights[x][z];
    const depth = top - y;
    const surface = getSurfaceType(x, z, data, h);

    if (depth === 0) {
        return {
            ...surface,
            isOre: false
        };
    }

    if (depth <= 4) {
        if (
            surface.material === MATERIALS.grass ||
            surface.material === MATERIALS.dirt
        ) {
            return {
                color: COLORS.dirt,
                material: MATERIALS.dirt,
                isOre: false
            };
        }
    }

    if (y === 0) {
        return {
            color: COLORS.bedrock,
            material: MATERIALS.stone,
            isOre: false
        };
    }

    return {
        color: COLORS.stone,
        material: MATERIALS.stone,
        isOre: false
    };
}

// =========================================================
// BUILD FINAL BLOCK MAP
// =========================================================

function buildBlocks(
    w, h, d,
    solid,
    data,
    oreMap,
    hollow
) {
    const map = new Map();

    for (let x = 0; x < w; x++) {
        for (let z = 0; z < d; z++) {

            const top = data.heights[x][z];

            for (let y = 0; y <= top; y++) {

                if (!isSolid(solid, x, y, z, w, h, d)) {
                    continue;
                }

                const exposed = isExposed(
                    x, y, z, solid, w, h, d
                );

                const ore = oreMap.get(key(x, y, z));

                // Only discard enclosed ordinary terrain.
                // Keep ore deposits, even when surrounded.
                if (hollow && !exposed && !ore) {
                    continue;
                }

                const block = getBlockMaterial(
                    x, y, z, data, h, oreMap
                );

                addBlock(map, makeBlock(
                    x, y, z,
                    block.color,
                    block.material,
                    {
                        isOre: block.isOre
                    }
                ));
            }

            // Water occupies the local water level.
            // Water is always a non-colliding block.
            const waterTop = data.riverLevels[x][z];

            if (top < waterTop) {
                for (let y = top + 1; y <= waterTop; y++) {
                    if (y >= h) continue;

                    addBlock(map, {
                        code: "{",
                        x, y, z,
                        color: COLORS.water,
                        material: MATERIALS.water,
                        isTree: false,
                        isOre: false,
                        isWater: true
                    });
                }
            }
        }
    }

    return map;
}

// =========================================================
// TREES
// Every tree part uses normal G blocks.
// =========================================================

function placeTree(map, x, z, groundY, w, h, d) {
    const treeHeight =
        CONFIG.trees.minHeight +
        Math.floor(
            hash2D(x * 13 + 5, z * 17 + 7) *
            (
                CONFIG.trees.maxHeight -
                CONFIG.trees.minHeight + 1
            )
        );

    const trunkTop = groundY + treeHeight;

    if (trunkTop + 4 >= h) return;

    // Trunk.
    for (let y = groundY + 1; y <= trunkTop; y++) {
        addBlock(map, makeBlock(
            x, y, z,
            COLORS.wood,
            MATERIALS.wood,
            { isTree: true }
        ));
    }

    // Canopy.
    for (let layer = 0; layer < 4; layer++) {
        const radius = layer === 3 ? 1 : 2;
        const y = trunkTop - 1 + layer;

        for (let dx = -radius; dx <= radius; dx++) {
            for (let dz = -radius; dz <= radius; dz++) {

                if (
                    Math.abs(dx) === radius &&
                    Math.abs(dz) === radius &&
                    hash2D(
                        x + dx * 31 + layer,
                        z + dz * 17
                    ) < 0.4
                ) continue;

                const nx = x + dx;
                const nz = z + dz;

                if (
                    nx < 0 || nz < 0 ||
                    nx >= w || nz >= d ||
                    y >= h
                ) continue;

                const position = key(nx, y, nz);

                if (!map.has(position)) {
                    addBlock(map, makeBlock(
                        nx, y, nz,
                        COLORS.leaves,
                        MATERIALS.leaves,
                        { isTree: true }
                    ));
                }
            }
        }
    }

    // Top leaf.
    if (!map.has(key(x, trunkTop + 3, z))) {
        addBlock(map, makeBlock(
            x, trunkTop + 3, z,
            COLORS.leaves,
            MATERIALS.leaves,
            { isTree: true }
        ));
    }
}

function generateTrees(map, w, h, d, data) {
    for (let x = 3; x < w - 3; x++) {
        for (let z = 3; z < d - 3; z++) {

            if (
                hash2D(x * 3 + 17, z * 5 + 31) >
                CONFIG.trees.density
            ) continue;

            const groundY = data.heights[x][z];

            const surface = getBlock(
                map, x, groundY, z
            );

            if (!surface) continue;

            if (
                surface.material !== MATERIALS.grass
            ) continue;

            if (groundY < h * 0.25) continue;

            let steep = false;

            for (const [dx, dz] of [
                [1, 0], [-1, 0], [0, 1], [0, -1]
            ]) {
                if (
                    Math.abs(
                        data.heights[x + dx][z + dz] -
                        groundY
                    ) > 2
                ) {
                    steep = true;
                    break;
                }
            }

            if (steep) continue;

            placeTree(
                map, x, z, groundY,
                w, h, d
            );
        }
    }
}

// =========================================================
// BEAM OPTIMIZATION
// =========================================================

function applyBeams(blocks, map) {
    const used = new Set();
    const result = [];

    const directions = [
        { dx: 1, dy: 0, dz: 0, name: "PLUS_X" },
        { dx: 0, dy: 1, dz: 0, name: "PLUS_Y" },
        { dx: 0, dy: 0, dz: 1, name: "PLUS_Z" }
    ];

    for (const block of blocks) {
        const startKey = key(
            block.x, block.y, block.z
        );

        if (used.has(startKey)) continue;

        if (
            block.isTree ||
            block.isOre ||
            block.isWater
        ) {
            used.add(startKey);
            result.push(block);
            continue;
        }

        let bestLength = 1;
        let bestDirection = null;

        for (const direction of directions) {
            let length = 1;

            while (length < 8) {
                const nx = block.x + direction.dx * length;
                const ny = block.y + direction.dy * length;
                const nz = block.z + direction.dz * length;

                const nextKey = key(nx, ny, nz);
                const next = map.get(nextKey);

                if (
                    !next ||
                    used.has(nextKey) ||
                    next.isTree ||
                    next.isOre ||
                    next.isWater ||
                    next.material !== block.material ||
                    next.color.join() !== block.color.join()
                ) break;

                length++;
            }

            if (length > bestLength) {
                bestLength = length;
                bestDirection = direction;
            }
        }

        if (bestLength >= 2 && bestDirection) {
            for (let i = 0; i < bestLength; i++) {
                used.add(key(
                    block.x + bestDirection.dx * i,
                    block.y + bestDirection.dy * i,
                    block.z + bestDirection.dz * i
                ));
            }

            result.push({
                ...block,
                beamLen: bestLength,
                dirName: bestDirection.name
            });
        } else {
            used.add(startKey);
            result.push(block);
        }
    }

    return result;
}

// =========================================================
// DOM HELPERS
// =========================================================

function getElement(...ids) {
    for (const id of ids) {
        const element = document.getElementById(id);
        if (element) return element;
    }

    return null;
}

function getChecked(...ids) {
    return getElement(...ids)?.checked ?? false;
}

function getNumber(id, fallback, min, max) {
    const element = document.getElementById(id);
    const value = Number(element?.value);

    if (!Number.isFinite(value)) return fallback;

    return Math.max(
        min,
        Math.min(max, Math.floor(value))
    );
}

// =========================================================
// MAIN GENERATOR
// =========================================================

let currentSaveString = "";

function generateTerrain() {
    try {
        const seedElement = getElement("seedInput");

        const seed = Number(seedElement?.value || 0);

        if (!Number.isFinite(seed)) {
            throw new Error("Invalid seed");
        }

        setSeed(seed);

        const w = getNumber("width", 64, 8, 256);
        const h = getNumber("height", 64, 16, 256);
        const d = getNumber("depth", 64, 8, 256);

        const useBeams = getChecked("beamToggle");

        const isHollow = getChecked("hollowToggle");

        const useCaves = getChecked(
            "cavesToggle",
            "generateCavesToggle",
            "generateCaves"
        );

        const useColors = getChecked(
            "colorToggle",
            "colorsToggle",
            "useColors"
        );

        const useMaterials = getChecked(
            "materialToggle",
            "materialsToggle",
            "useMaterials"
        );

        console.time("Terrain generation");

        // PASS 1: Height and river information.
        const data = generateHeightData(w, h, d);

        // PASS 2: Complete solid terrain occupancy.
        const solid = createSolid(w, h, d);

        generateSolidTerrain(
            w, h, d,
            solid,
            data
        );

        // PASS 3: Carve caves BEFORE hollow detection.
        if (useCaves) {
            carveCaves(
                w, h, d,
                solid,
                data.heights
            );

            generateCaveEntrances(
                w, h, d,
                solid,
                data.heights
            );
        }

        // PASS 4: Generate ore locations.
        const oreMap = new Map();

        generateOres(
            w, h, d,
            solid,
            data.heights,
            oreMap
        );

        // PASS 5: Build blocks.
        // Hollow detection now has access to every
        // neighbouring occupancy value.
        const blockMap = buildBlocks(
            w, h, d,
            solid,
            data,
            oreMap,
            isHollow
        );

        // PASS 6: Trees.
        generateTrees(
            blockMap,
            w, h, d,
            data
        );

        // PASS 7: Convert to an array.
        let finalBlocks = Array.from(
            blockMap.values()
        );

        // PASS 8: Optional beams.
        if (useBeams) {
            finalBlocks = applyBeams(
                finalBlocks,
                blockMap
            );
        }

        // PASS 9: Encode.
        currentSaveString = finalBlocks.map(block => {
            const color = useColors
                ? block.color
                : COLORS.default;

            const material = useMaterials
                ? block.material
                : "";

            if (block.beamLen) {
                return Encoder.encodeBeam(
                    block.beamLen,
                    block.x,
                    block.y,
                    block.z,
                    color,
                    material,
                    block.dirName
                );
            }

            return Encoder.encodeBlock(
                block.code,
                block.x,
                block.y,
                block.z,
                color,
                material
            );
        }).join(";");

        // PASS 10: Output.
        const output = getElement(
            "saveStringOutput",
            "output"
        );

        if (output) {
            output.value = currentSaveString;
        }

        console.timeEnd("Terrain generation");

        console.log("Terrain generated:", {
            seed,
            width: w,
            height: h,
            depth: d,
            blocks: finalBlocks.length,
            hollow: isHollow,
            caves: useCaves,
            ores: oreMap.size,
            trees: finalBlocks.filter(b => b.isTree).length,
            beams: useBeams
        });

        return finalBlocks.length;

    } catch (error) {
        console.error(
            "Terrain generation failed:",
            error
        );

        alert(
            "Terrain generation failed: " +
            error.message
        );

        return 0;
    }
}

// =========================================================
// DOWNLOAD
// =========================================================

function downloadSaveString() {
    if (!currentSaveString) {
        alert("Generate terrain first!");
        return;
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

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
}

// =========================================================
// GLOBAL HTML BUTTON ACCESS
// =========================================================

window.generateTerrain = generateTerrain;
window.downloadSaveString = downloadSaveString;
