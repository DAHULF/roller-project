import { firstStepsManifest } from "./FirstSteps/manifest";
import { firstDangersManifest } from "./FirstDangers/manifest";
import { sapperManifest } from "./Sapper/manifest";

import { LevelsSystemError } from "./levelsSystemError";

export class LevelsSystem {
    static #SUPPORTED_CONFIGURATION_VERSION = 1;

    static #DEFAULT_KEY_RADIUS = 6;

    static #OBSTACLE_TYPES = {
        CIRCLE: "obstacle-circle",
        RECTANGLE: "obstacle-rectangle"
    };

    #systemLevelsById = new Map();
    #usersLevelsById = new Map();

    #userLevelsDB = null;
    #openRequest = null;

    constructor() {
        const systemLevelsManifests = [
            firstStepsManifest,
            firstDangersManifest,
            sapperManifest
        ];

        this.#systemLevelsById = new Map(
            systemLevelsManifests.map((manifest) => [
                manifest.id,
                manifest
            ])
        );
    }

    init() {
        return new Promise((resolve, reject) => {
            this.#openRequest = indexedDB.open("roller-levels-db", 1);

            this.#openRequest.onupgradeneeded = () => {
                this.#openRequest.result.createObjectStore("levels", {
                    keyPath: "id",
                    autoIncrement: true
                });
            };

            this.#openRequest.onerror = () => {
                reject(
                    new LevelsSystemError(
                        LevelsSystemError.LEVEL_ERROR_CODES.DATABASE_OPEN_FAILED, 
                        {
                            cause: this.#openRequest.error
                        }
                    )
                );
            };

            this.#openRequest.onsuccess = () => {
                this.#userLevelsDB = this.#openRequest.result;

                const transaction = this.#userLevelsDB.transaction(["levels"], "readonly");
                const store = transaction.objectStore("levels");

                const request = store.getAll();

                request.onerror = () => {
                    reject(
                        new LevelsSystemError(
                            LevelsSystemError.LEVEL_ERROR_CODES.DATABASE_READ_FAILED, 
                            {
                                cause: request.error
                            }
                        )
                    );
                }

                request.onsuccess = () => {
                    this.#usersLevelsById = new Map(request.result.map(
                        (level) => [
                            level.id,
                            level.configuration
                        ]
                    ));

                    resolve();
                }
            };
        });
    }

    getSystemLevelsInfo() {
        return this.#systemLevelsById.values().toArray().map((manifest) => {
            return {
                id: manifest.id,
                source: "system",
                name: manifest.name,
                previewSrc: manifest.previewSrc
            }
        });
    }

    getUserLevelsInfo() {
        return Array.from(this.#usersLevelsById).map((rec) => {
            return {
                id: rec[0],
                source: "user",
                name: rec[1].name ?? "Unknown name"
            }
        });
    }

    async getLevelConfiguration(levelData) {
        if (levelData.source === "system") {
            levelData = this.#systemLevelsById.get(Number(levelData.id));

            const response = await fetch(levelData.configurationUrl);

            if (!response.ok) {
                throw new LevelsSystemError(
                    LevelsSystemError.LEVEL_ERROR_CODES.SYSTEM_LEVEL_LOADING_FAILED, 
                    {
                        cause: "Fetch level configuration error"
                    }
                );
            }

            try {
                const configuration = await response.json();
                return configuration;
            } catch(error) {
                if (error instanceof SyntaxError) {
                    throw new LevelsSystemError(
                        LevelsSystemError.LEVEL_ERROR_CODES.SYSTEM_LEVEL_JSON_INVALID, 
                        {
                            cause: "Invalid file type. Files of type .json are expected."
                        }
                    );
                }

                throw error;
            }
        }

        else if (levelData.source === "user") {
            return this.#usersLevelsById.get(Number(levelData.id));
        }
    }

    async uploadLevels(filesList) {
        const filesDefault = Array.from(filesList ?? []);

        let configurations = [];

        try {
            configurations = (await Promise.all(
                                filesDefault
                                .filter((file) => {
                                    return file.type === "application/json" || file.name.toLowerCase().endsWith(".json");
                                })
                                .map(async (file) => {
                                    return await file.text();
                                })
                            ))
                            .map((fileText) => JSON.parse(fileText));
        } catch (error) {
            if (error instanceof SyntaxError) {
                throw new LevelsSystemError(
                    LevelsSystemError.LEVEL_ERROR_CODES.USER_LEVEL_FILE_INVALID, 
                    {
                        cause: "Invalid file type. Files of type .json are expected."
                    }
                );
            }

            throw error;
        }

        if (!configurations.every((configuration) => {
            return this.#isValidUserLevelConfiguration(configuration);
        })) {
            throw new LevelsSystemError(
                LevelsSystemError.LEVEL_ERROR_CODES.USER_LEVEL_CONFIGURATION_INVALID,
                {
                    cause: "Invalid user level configuration."
                }
            );
        }

        await new Promise((resolve, reject) => {
            if (!this.#userLevelsDB) {
                return reject(
                    new LevelsSystemError(
                        LevelsSystemError.LEVEL_ERROR_CODES.DATABASE_OPEN_FAILED, 
                        {
                            cause: this.#openRequest?.error ?? "Levels system initialization error"
                        }
                    )
                );
            }

            if (configurations.length !== filesDefault.length) {
                return reject(
                    new LevelsSystemError(
                        LevelsSystemError.LEVEL_ERROR_CODES.USER_LEVEL_FILE_INVALID, 
                        {
                            cause: "Invalid file type. Files of type .json are expected."
                        }
                    )
                );
            }

            if (configurations.length === 0) {
                return resolve();
            }

            const transaction = this.#userLevelsDB.transaction(["levels"], "readwrite");
            const store = transaction.objectStore("levels");

            const tempRecords = [];
            
            for (const configuration of configurations) {
                const addReq = store.add({
                    configuration
                });

                addReq.onsuccess = () => {
                    tempRecords.push([addReq.result, configuration]);
                };
            }

            transaction.onerror = () => {
                return reject(
                    new LevelsSystemError(
                        LevelsSystemError.LEVEL_ERROR_CODES.DATABASE_ADD_FAILED, 
                        {
                            cause: transaction.error
                        }
                    )
                );
            };

            transaction.onabort = () => {
                return reject(
                    new LevelsSystemError(
                        LevelsSystemError.LEVEL_ERROR_CODES.DATABASE_ADD_FAILED, 
                        {
                            cause: transaction.error
                        }
                    )
                );
            };

            transaction.oncomplete = () => {
                tempRecords.forEach((record) => {
                    this.#usersLevelsById.set(record[0], record[1]);
                });

                return resolve();
            };
        });
    }

    #isValidUserLevelConfiguration(configuration) {
        if (!this.#isObject(configuration)) {
            return false;
        }

        if (
            typeof configuration.name !== "string" ||
            configuration.name.trim().length === 0 ||
            configuration["configuration-version"] !== LevelsSystem.#SUPPORTED_CONFIGURATION_VERSION ||
            !this.#isPositiveNumber(configuration["roller-radius"]) ||
            !this.#isPositiveNumber(configuration.width) ||
            !this.#isPositiveNumber(configuration.height) ||
            !this.#isPoint(configuration.spawnPoint) ||
            !this.#isValidExitPoint(configuration.exitPoint)
        ) {
            return false;
        }

        if (
            configuration.keys !== undefined &&
            !Array.isArray(configuration.keys)
        ) {
            return false;
        }

        if (
            configuration.obstacles !== undefined &&
            !Array.isArray(configuration.obstacles)
        ) {
            return false;
        }

        if (
            configuration.mines !== undefined &&
            !Array.isArray(configuration.mines)
        ) {
            return false;
        }

        const keys = configuration.keys ?? [];
        const obstacles = configuration.obstacles ?? [];
        const mines = configuration.mines ?? [];

        if (
            !keys.every((key) => this.#isValidKey(key)) ||
            !obstacles.every((obstacle) => this.#isValidObstacle(obstacle)) ||
            !mines.every((mine) => this.#isValidMine(mine))
        ) {
            return false;
        }

        const mapWidth = configuration.width;
        const mapHeight = configuration.height;

        const spawnCircle = {
            ...configuration.spawnPoint,
            radius: configuration["roller-radius"]
        };

        const exitCircle = {
            x: configuration.exitPoint.x,
            y: configuration.exitPoint.y,
            radius: configuration.exitPoint.exitRadius
        };

        const keyCircles = keys.map((key) => ({
            x: key.x,
            y: key.y,
            radius: key.keyRadius ?? LevelsSystem.#DEFAULT_KEY_RADIUS
        }));

        const mineCircles = mines.map((mine) => ({
            x: mine.x,
            y: mine.y,
            radius: mine.mineRadius
        }));

        if (
            !this.#isCircleInsideMap(spawnCircle, mapWidth, mapHeight) ||
            !this.#isCircleInsideMap(exitCircle, mapWidth, mapHeight) ||
            !keyCircles.every((key) => {
                return this.#isCircleInsideMap(key, mapWidth, mapHeight);
            }) ||
            !mineCircles.every((mine) => {
                return this.#isCircleInsideMap(mine, mapWidth, mapHeight);
            }) ||
            !obstacles.every((obstacle) => {
                return this.#isObstacleInsideMap(obstacle, mapWidth, mapHeight);
            })
        ) {
            return false;
        }

        if (this.#circlesOverlap(spawnCircle, exitCircle)) {
            return false;
        }

        if (obstacles.some((obstacle) => {
            return this.#circleOverlapsObstacle(spawnCircle, obstacle) ||
                this.#circleOverlapsObstacle(exitCircle, obstacle);
        })) {
            return false;
        }

        for (let keyIndex = 0; keyIndex < keyCircles.length; keyIndex++) {
            const key = keyCircles[keyIndex];

            if (
                this.#circlesOverlap(key, spawnCircle) ||
                this.#circlesOverlap(key, exitCircle) ||
                obstacles.some((obstacle) => {
                    return this.#circleOverlapsObstacle(key, obstacle);
                }) ||
                mineCircles.some((mine) => {
                    return this.#circlesOverlap(key, mine);
                })
            ) {
                return false;
            }

            for (
                let comparedKeyIndex = keyIndex + 1;
                comparedKeyIndex < keyCircles.length;
                comparedKeyIndex++
            ) {
                if (this.#circlesOverlap(key, keyCircles[comparedKeyIndex])) {
                    return false;
                }
            }
        }

        for (let mineIndex = 0; mineIndex < mineCircles.length; mineIndex++) {
            const mine = mineCircles[mineIndex];

            if (
                this.#circlesOverlap(mine, spawnCircle) ||
                this.#circlesOverlap(mine, exitCircle) ||
                obstacles.some((obstacle) => {
                    return this.#circleOverlapsObstacle(mine, obstacle);
                })
            ) {
                return false;
            }

            for (
                let comparedMineIndex = mineIndex + 1;
                comparedMineIndex < mineCircles.length;
                comparedMineIndex++
            ) {
                if (this.#circlesOverlap(
                    mine,
                    mineCircles[comparedMineIndex]
                )) {
                    return false;
                }
            }
        }

        return true;
    }

    #isValidExitPoint(exitPoint) {
        return this.#isPoint(exitPoint) &&
            this.#isPositiveNumber(exitPoint.exitRadius) &&
            this.#isPositiveNumber(exitPoint.activeRadius) &&
            exitPoint.activeRadius <= exitPoint.exitRadius;
    }

    #isValidKey(key) {
        if (!this.#isPoint(key)) {
            return false;
        }

        if (
            key.keyRadius !== undefined &&
            !this.#isPositiveNumber(key.keyRadius)
        ) {
            return false;
        }

        if (
            key.activeRadius !== undefined &&
            !this.#isPositiveNumber(key.activeRadius)
        ) {
            return false;
        }

        return true;
    }

    #isValidMine(mine) {
        return this.#isPoint(mine) &&
            this.#isPositiveNumber(mine.mineRadius) &&
            this.#isPositiveNumber(mine.warningRadius) &&
            this.#isNonNegativeNumber(mine.activationRadius) &&
            mine.warningRadius > mine.activationRadius &&
            this.#isPositiveNumber(mine.damageRadius) &&
            this.#isNonNegativeNumber(mine.explosionDelayMs);
    }

    #isValidObstacle(obstacle) {
        if (!this.#isPoint(obstacle)) {
            return false;
        }

        if (
            obstacle.damage !== undefined &&
            typeof obstacle.damage !== "boolean"
        ) {
            return false;
        }

        switch (obstacle.type) {
        case LevelsSystem.#OBSTACLE_TYPES.CIRCLE:
            return this.#isPositiveNumber(obstacle.radius);

        case LevelsSystem.#OBSTACLE_TYPES.RECTANGLE: {
            const borderRadius = obstacle.borderRadius ?? 0;

            if (
                !this.#isPositiveNumber(obstacle.width) ||
                !this.#isPositiveNumber(obstacle.height) ||
                (
                    obstacle.borderRadius !== undefined &&
                    !this.#isNonNegativeNumber(obstacle.borderRadius)
                ) ||
                (borderRadius > Math.min(obstacle.width, obstacle.height) / 2)
            ) {
                return false;
            }

            return obstacle.angle === undefined ||
                this.#isFiniteNumber(obstacle.angle);
        }

        default:
            return false;
        }
    }

    #isObstacleInsideMap(obstacle, mapWidth, mapHeight) {
        if (obstacle.type === LevelsSystem.#OBSTACLE_TYPES.CIRCLE) {
            return this.#isCircleInsideMap(obstacle, mapWidth, mapHeight);
        }

        const angle = (obstacle.angle ?? 0) * Math.PI / 180;
        const halfWidth = obstacle.width / 2;
        const halfHeight = obstacle.height / 2;

        const horizontalExtent =
            Math.abs(Math.cos(angle)) * halfWidth +
            Math.abs(Math.sin(angle)) * halfHeight;

        const verticalExtent =
            Math.abs(Math.sin(angle)) * halfWidth +
            Math.abs(Math.cos(angle)) * halfHeight;

        return obstacle.x - horizontalExtent >= 0 &&
            obstacle.x + horizontalExtent <= mapWidth &&
            obstacle.y - verticalExtent >= 0 &&
            obstacle.y + verticalExtent <= mapHeight;
    }

    #circleOverlapsObstacle(circle, obstacle) {
        if (obstacle.type === LevelsSystem.#OBSTACLE_TYPES.CIRCLE) {
            return this.#circlesOverlap(circle, obstacle);
        }

        const angle = (obstacle.angle ?? 0) * Math.PI / 180;
        const cosAngle = Math.cos(angle);
        const sinAngle = Math.sin(angle);

        const relativeX = circle.x - obstacle.x;
        const relativeY = circle.y - obstacle.y;

        const localCircleX = relativeX * cosAngle + relativeY * sinAngle;
        const localCircleY = -relativeX * sinAngle + relativeY * cosAngle;

        const borderRadius = obstacle.borderRadius ?? 0;
        const coreHalfWidth = obstacle.width / 2 - borderRadius;
        const coreHalfHeight = obstacle.height / 2 - borderRadius;

        const closestX = Math.min(
            Math.max(-coreHalfWidth, localCircleX),
            coreHalfWidth
        );

        const closestY = Math.min(
            Math.max(-coreHalfHeight, localCircleY),
            coreHalfHeight
        );

        const distance = Math.hypot(
            localCircleX - closestX,
            localCircleY - closestY
        );

        return distance < borderRadius + circle.radius;
    }

    #isCircleInsideMap(circle, mapWidth, mapHeight) {
        return circle.x - circle.radius >= 0 &&
            circle.x + circle.radius <= mapWidth &&
            circle.y - circle.radius >= 0 &&
            circle.y + circle.radius <= mapHeight;
    }

    #circlesOverlap(firstCircle, secondCircle) {
        const distance = Math.hypot(
            firstCircle.x - secondCircle.x,
            firstCircle.y - secondCircle.y
        );

        return distance < firstCircle.radius + secondCircle.radius;
    }

    #isPoint(value) {
        return this.#isObject(value) &&
            this.#isFiniteNumber(value.x) &&
            this.#isFiniteNumber(value.y);
    }

    #isObject(value) {
        return value !== null &&
            typeof value === "object" &&
            !Array.isArray(value);
    }

    #isPositiveNumber(value) {
        return this.#isFiniteNumber(value) && value > 0;
    }

    #isNonNegativeNumber(value) {
        return this.#isFiniteNumber(value) && value >= 0;
    }

    #isFiniteNumber(value) {
        return typeof value === "number" && Number.isFinite(value);
    }

    deleteUserLevels(levelsId) {
        levelsId = levelsId.map(id => Number(id));

        return new Promise((resolve, reject) => {
            const transaction = this.#userLevelsDB.transaction(["levels"], "readwrite");
            const store = transaction.objectStore("levels");

            levelsId.forEach((id) => {
                const removeReq = store.delete(id);
            })

            transaction.onerror = () => {
                return reject(
                    new LevelsSystemError(
                        LevelsSystemError.LEVEL_ERROR_CODES.DATABASE_REMOVE_FAILED,
                        {
                            cause: transaction.error
                        }
                    )
                );
            };

            transaction.onabort = () => {
                return reject(
                    new LevelsSystemError(
                        LevelsSystemError.LEVEL_ERROR_CODES.DATABASE_REMOVE_FAILED,
                        {
                            cause: transaction.error
                        }
                    )
                );
            };

            transaction.oncomplete = () => {
                this.#usersLevelsById = new Map(
                                            Array.from(this.#usersLevelsById)
                                                .filter((rec) => {
                                                    return levelsId.some(id => id !== rec[0]);
                                                })
                                        );

                return resolve();
            };
        });
    }
}
