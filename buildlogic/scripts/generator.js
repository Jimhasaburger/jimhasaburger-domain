
let randomSeed = 0;

function setSeed(seed) {
    randomSeed = seed >>> 0;
}

function random() {
    // Deterministic seeded PRNG
    randomSeed = (randomSeed + 0x6D2B79F5) >>> 0;
    let t = randomSeed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// Material IDs must match the target application's material table.
const MATERIAL = {
    grass: "5",       // Grass
    dirt: "d",        // Concrete (temporary substitute)
    water: "2",       // Glass (temporary substitute)
    wood: "8",        // Wood
    leaves: "5",      // Grass (temporary substitute)
    stone: "e",       // Cobblestone
    snow: "7",        // Sand (temporary substitute)
    sand: "7",        // Sand
    ore: "b"          // Metal
};

const COLORS = {
    grass: [82, 166, 65],
    grassDark: [62, 135, 49],
    dirt: [121, 82, 48],
    stone: [115, 115, 115],
    stoneLight: [145, 145, 145],
    snow: [240, 245, 255],
    sand: [218, 198, 139],
    water: [45, 115, 220],
    trunk: [112, 75, 43],
    leaves: [40, 125, 48],
    leavesDark: [32, 105, 40],
    ore: [190, 145, 70]
};

const perm = new Uint8Array(512);

function initPerlin() {
    const p = new Uint8Array(256);

    for (let i = 0; i < 256; i++) {
        p[i] = i;
    }

    for (let i = 255; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [p[i], p[j]] = [p[j], p[i]];
    }

    for (let i = 0; i < 512; i++) {
        perm[i] = p[i & 255];
    }
}

function fade(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a, b, t) {
    return a + (b - a) * t;
}

function grad2(hash, x, y) {
    const h = hash & 3;

    if (h === 0) return x + y;
    if (h === 1) return -x + y;
    if (h === 2) return x - y;

    return -x - y;
}

function grad3(hash, x, y, z) {
    const h = hash & 15;
    const u = h < 8 ? x : y;
    const v = h < 4 ? y : (h === 12 || h === 14 ? x : z);

    return (
        ((h & 1) === 0 ? u : -u) +
        ((h & 2) === 0 ? v : -v)
    );
}

function perlin2(x, y) {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;

    x -= Math.floor(x);
    y -= Math.floor(y);

    const u = fade(x);
    const v = fade(y);

    const aa = perm[X + perm[Y]];
    const ab = perm[X + perm[Y + 1]];
    const ba = perm[X + 1 + perm[Y]];
    const bb = perm[X + 1 + perm[Y + 1]];

    return lerp(
        lerp(
            grad2(aa, x, y),
            grad2(ba, x - 1, y),
            u
        ),
        lerp(
            grad2(ab, x, y - 1),
            grad2(bb, x - 1, y - 1),
            u
        ),
        v
    );
}

function perlin3(x, y, z) {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const Z = Math.floor(z) & 255;

    x -= Math.floor(x);
    y -= Math.floor(y);
    z -= Math.floor(z);

    const u = fade(x);
    const v = fade(y);
    const w = fade(z);

    const A = perm[X] + Y;
    const AA = perm[A] + Z;
    const AB = perm[A + 1] + Z;

    const B = perm[X + 1] + Y;
    const BA = perm[B] + Z;
    const BB = perm[B + 1] + Z;

    return lerp(
        lerp(
            lerp(
                grad3(perm[AA], x, y, z),
                grad3(perm[BA], x - 1, y, z),
                u
            ),
            lerp(
                grad3(perm[AB], x, y - 1, z),
                grad3(perm[BB], x - 1, y - 1, z),
                u
            ),
            v
        ),
        lerp(
            lerp(
                grad3(perm[AA + 1], x, y, z - 1),
                grad3(perm[BA + 1], x - 1, y, z - 1),
                u
            ),
            lerp(
                grad3(perm[AB + 1], x, y - 1, z - 1),
                grad3(perm[BB + 1], x - 1, y - 1, z - 1),
                u
            ),
            v
        ),
        w
    );
}

// Multi-octave noise
function fbm(x, z, octaves = 4) {
    let value = 0;
    let amplitude = 1;
    let frequency = 1;
    let maxValue = 0;

    for (let i = 0; i < octaves; i++) {
        value += perlin2(
            x * frequency,
            z * frequency
        ) * amplitude;

        maxValue += amplitude;
        amplitude *= 0.5;
        frequency *= 2;
    }

    return value / maxValue;
}

function fbm3(x, y, z, octaves = 3) {
    let value = 0;
    let amplitude = 1;
    let frequency = 1;
    let maxValue = 0;

    for (let i = 0; i < octaves; i++) {
        value += perlin3(
            x * frequency,
            y * frequency,
            z * frequency
        ) * amplitude;

        maxValue += amplitude;
        amplitude *= 0.5;
        frequency *= 2;
    }

    return value / maxValue;
}

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function key(x, y, z) {
    return `${x},${y},${z}`;
}

function getNumber(id, fallback, min, max) {
    const element = document.getElementById(id);
    const value = Number(element?.value);

    if (!Number.isFinite(value)) return fallback;

    return clamp(Math.floor(value), min, max);
}

let currentSaveString = "";

function generateTerrain() {
    if (typeof Encoder === "undefined") {
        alert("Encoder.js must be loaded before generating terrain.");
        return;
    }

    const seedVal = Number(
        document.getElementById("seedInput")?.value ?? 0
    );

    setSeed(Number.isFinite(seedVal) ? seedVal : 0);
    initPerlin();

    const w = getNumber("width", 64, 1, 256);
    const h = getNumber("height", 64, 1, 256);
    const d = getNumber("depth", 64, 1, 256);

    const useBeams =
        document.getElementById("beamToggle")?.checked ?? false;

    const useCaves =
        document.getElementById("hollowToggle")?.checked ?? true;

    const blockMap = new Map();

    const solid = new Uint8Array(w * h * d);

    const index = (x, y, z) =>
        x + y * w + z * w * h;

    const addBlock = (
        code, x, y, z, color, material, isTree = false
    ) => {
        if (
            x < 0 || y < 0 || z < 0 ||
            x >= w || y >= h || z >= d
        ) return;

        const k = key(x, y, z);

        blockMap.set(k, {
            code,
            x,
            y,
            z,
            color,
            material,
            isTree
        });
    };

    // --------------------------------------------------
    // TERRAIN HEIGHTS AND BIOMES
    // --------------------------------------------------

    const heights = new Int16Array(w * d);
    const riverMask = new Uint8Array(w * d);
    const beachMask = new Uint8Array(w * d);
    const moistureMap = new Float32Array(w * d);

    const waterLevel = Math.max(2, Math.floor(h * 0.15));

    for (let x = 0; x < w; x++) {
        for (let z = 0; z < d; z++) {
            const i = x * d + z;

            const continental = fbm(
                x * 0.009,
                z * 0.009,
                4
            );

            const detail = fbm(
                x * 0.035,
                z * 0.035,
                3
            );

            const mountainNoise = fbm(
                x * 0.004,
                z * 0.004,
                3
            );

            const moisture = (
                fbm(x * 0.012 + 100, z * 0.012 + 100, 3) + 1
            ) / 2;

            moistureMap[i] = moisture;

            const normalized = clamp(
                (continental + 1) / 2,
                0,
                1
            );

            const mountainFactor = Math.pow(
                clamp((normalized - 0.32) / 0.68, 0, 1),
                1.5
            );

            const mountainVariation =
                Math.max(0, mountainNoise) * 0.10;

            let terrainHeight = Math.floor(
                h * (
                    0.12 +
                    mountainFactor * 0.48 +
                    mountainVariation +
                    detail * 0.045
                )
            );

            terrainHeight = clamp(
                terrainHeight,
                2,
                h - 2
            );

            // Winding river channels
            const riverNoise = Math.abs(
                perlin2(
                    x * 0.012 + 50,
                    z * 0.012 + 50
                )
            );

            const isRiver = riverNoise < 0.035;
            const nearRiver = riverNoise < 0.075;

            if (isRiver) {
                terrainHeight = Math.min(
                    terrainHeight,
                    waterLevel - 1
                );

                riverMask[i] = 1;
            }

            if (nearRiver && !isRiver) {
                beachMask[i] = 1;

                terrainHeight = Math.max(
                    terrainHeight,
                    waterLevel
                );
            }

            heights[i] = terrainHeight;
        }
    }

    // --------------------------------------------------
    // BLOCK GENERATION
    // --------------------------------------------------

    for (let x = 0; x < w; x++) {
        for (let z = 0; z < d; z++) {
            const i = x * d + z;

            const top = heights[i];
            const isRiver = riverMask[i] === 1;
            const isBeach = beachMask[i] === 1;

            const mountain =
                top >= h * 0.68;

            // Determine surface material
            let surfaceColor;
            let surfaceMaterial;

            if (mountain) {
                surfaceColor = COLORS.snow;
                surfaceMaterial = MATERIAL.snow;
            } else if (isBeach) {
                surfaceColor = COLORS.sand;
                surfaceMaterial = MATERIAL.sand;
            } else {
                surfaceColor = COLORS.grass;
                surfaceMaterial = MATERIAL.grass;
            }

            // Build solid terrain
            for (let y = 0; y <= top; y++) {
                solid[index(x, y, z)] = 1;
            }

            // Carve caves using 3D noise.
            // Keep the surface and a minimum amount of ground intact.
            if (useCaves && top > 8) {
                for (let y = 4; y < top - 3; y++) {
                    const caveNoise = fbm3(
                        x * 0.055,
                        y * 0.075,
                        z * 0.055,
                        3
                    );

                    const caveShape = Math.abs(caveNoise);

                    if (caveShape < 0.065) {
                        solid[index(x, y, z)] = 0;
                    }
                }
            }

            // Underground and surface blocks
            for (let y = 0; y <= top; y++) {
                if (!solid[index(x, y, z)]) continue;

                let color;
                let material;

                if (y === top) {
                    color = surfaceColor;
                    material = surfaceMaterial;
                } else if (y >= top - 3) {
                    if (mountain && y === top - 1) {
                        color = COLORS.stoneLight;
                        material = MATERIAL.stone;
                    } else {
                        color = COLORS.dirt;
                        material = MATERIAL.dirt;
                    }
                } else {
                    color = COLORS.stone;
                    material = MATERIAL.stone;

                    // Ore deposits underground
                    if (
                        y < h * 0.45 &&
                        fbm3(
                            x * 0.12 + 30,
                            y * 0.12 + 30,
                            z * 0.12 + 30,
                            2
                        ) > 0.42
                    ) {
                        color = COLORS.ore;
                        material = MATERIAL.ore;
                    }
                }

                addBlock(
                    "G",
                    x,
                    y,
                    z,
                    color,
                    material
                );
            }

            // River water
            if (isRiver && top < waterLevel) {
                for (
                    let y = top + 1;
                    y <= waterLevel && y < h;
                    y++
                ) {
                    addBlock(
                        "G",
                        x,
                        y,
                        z,
                        COLORS.water,
                        MATERIAL.water
                    );
                }
            }
        }
    }

    // --------------------------------------------------
    // TREE GENERATION
    // --------------------------------------------------

    const numTrees = Math.floor(
        (w * d) / 115
    );

    const treePositions = new Set();

    for (let t = 0; t < numTrees; t++) {
        const tx = Math.floor(random() * w);
        const tz = Math.floor(random() * d);

        const i = tx * d + tz;
        const ty = heights[i];

        if (
            riverMask[i] ||
            beachMask[i] ||
            ty <= waterLevel ||
            ty >= h - 8
        ) continue;

        // Forest density depends on moisture
        const moisture = moistureMap[i];

        if (random() > 0.35 + moisture * 0.6) {
            continue;
        }

        // Avoid overly steep locations
        let steep = false;

        for (let dx = -1; dx <= 1; dx++) {
            for (let dz = -1; dz <= 1; dz++) {
                const nx = tx + dx;
                const nz = tz + dz;

                if (
                    nx < 0 || nx >= w ||
                    nz < 0 || nz >= d
                ) continue;

                const neighborHeight =
                    heights[nx * d + nz];

                if (Math.abs(neighborHeight - ty) > 3) {
                    steep = true;
                }
            }
        }

        if (steep) continue;

        const treeKey = key(tx, ty, tz);

        if (treePositions.has(treeKey)) continue;

        treePositions.add(treeKey);

        const trunkHeight =
            4 + Math.floor(random() * 3);

        if (ty + trunkHeight + 3 >= h) continue;

        // Trunk
        for (let j = 1; j <= trunkHeight; j++) {
            addBlock(
                "B",
                tx,
                ty + j,
                tz,
                COLORS.trunk,
                MATERIAL.wood,
                true
            );
        }

        // Leaf canopy
        const canopyBase = ty + trunkHeight - 1;

        for (let ly = 0; ly <= 3; ly++) {
            const radius = ly === 3 ? 1 : ly === 0 ? 2 : 2;

            for (let lx = -radius; lx <= radius; lx++) {
                for (let lz = -radius; lz <= radius; lz++) {
                    if (
                        Math.abs(lx) === radius &&
                        Math.abs(lz) === radius &&
                        random() < 0.45
                    ) continue;

                    // Keep the center trunk unobstructed
                    if (
                        lx === 0 &&
                        lz === 0 &&
                        ly < 2
                    ) continue;

                    const nx = tx + lx;
                    const ny = canopyBase + ly;
                    const nz = tz + lz;

                    if (
                        nx < 0 || nx >= w ||
                        ny < 0 || ny >= h ||
                        nz < 0 || nz >= d
                    ) continue;

                    const k = key(nx, ny, nz);

                    if (blockMap.has(k)) continue;

                    addBlock(
                        "C",
                        nx,
                        ny,
                        nz,
                        random() < 0.3
                            ? COLORS.leavesDark
                            : COLORS.leaves,
                        MATERIAL.leaves,
                        true
                    );
                }
            }
        }
    }

    // --------------------------------------------------
    // BEAM OPTIMIZATION
    // --------------------------------------------------

    let finalBlocks = Array.from(blockMap.values());

    if (useBeams) {
        finalBlocks = applyBeams(
            finalBlocks,
            blockMap
        );
    }

    // --------------------------------------------------
    // ENCODING
    // --------------------------------------------------

    currentSaveString = finalBlocks.map(b => {
        if (b.beamLen) {
            return Encoder.encodeBeam(
                b.beamLen,
                b.x,
                b.y,
                b.z,
                b.color,
                b.material,
                b.dirName
            );
        }

        return Encoder.encodeBlock(
            b.code,
            b.x,
            b.y,
            b.z,
            b.color,
            b.material
        );
    }).join(";");

    const output = document.getElementById(
        "saveStringOutput"
    );

    if (output) {
        output.value = currentSaveString;
    }

    console.log("Terrain generated:", {
        seed: seedVal,
        width: w,
        height: h,
        depth: d,
        blocks: finalBlocks.length,
        caves: useCaves,
        beams: useBeams,
        outputLength: currentSaveString.length
    });
}

// --------------------------------------------------
// BEAM GENERATION
// --------------------------------------------------

function applyBeams(blocks, map) {
    const used = new Set();
    const result = [];

    const dirs = [
        {
            dx: 1,
            dy: 0,
            dz: 0,
            name: "PLUS_X"
        },
        {
            dx: 0,
            dy: 1,
            dz: 0,
            name: "PLUS_Y"
        },
        {
            dx: 0,
            dy: 0,
            dz: 1,
            name: "PLUS_Z"
        }
    ];

    for (const b of blocks) {
        const k = key(b.x, b.y, b.z);

        if (used.has(k)) continue;

        // Never merge trees, leaves, or water.
        if (
            b.isTree ||
            b.material === MATERIAL.water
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

                const nk = key(nx, ny, nz);
                const target = map.get(nk);

                if (
                    !target ||
                    used.has(nk) ||
                    target.isTree ||
                    target.material !== b.material ||
                    target.code !== b.code ||
                    target.color.join(",") !== b.color.join(",")
                ) {
                    break;
                }

                len++;
            }

            if (len > bestLen) {
                bestLen = len;
                bestDir = dir;
            }
        }

        if (bestLen >= 2 && bestDir) {
            for (let i = 0; i < bestLen; i++) {
                used.add(key(
                    b.x + bestDir.dx * i,
                    b.y + bestDir.dy * i,
                    b.z + bestDir.dz * i
                ));
            }

            b.beamLen = bestLen;
            b.dirName = bestDir.name;

            result.push(b);
        } else {
            used.add(k);
            result.push(b);
        }
    }

    return result;
}

// --------------------------------------------------
// DOWNLOAD
// --------------------------------------------------

function downloadSaveString() {
    if (!currentSaveString) {
        alert("Generate terrain first.");
        return;
    }

    const blob = new Blob(
        [currentSaveString],
        { type: "text/plain;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    a.href = url;
    a.download = "terrain_export.txt";

    document.body.appendChild(a);
    a.click();
    a.remove();

    URL.revokeObjectURL(url);
}
