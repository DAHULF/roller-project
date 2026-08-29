import { GameMap } from "./GameMap/gameMap.js";

import { Roller } from "./roller.js";

import { InputController } from "../AppSystems/inputController.js";
import { CollisionSystem } from './GameSystems/collisionSystem.js';

import { Trigger } from './GameMap/Triggers/trigger.js';
import { TriggerSystem } from './GameSystems/triggerSystem.js';

import { Key } from './GameMap/Triggers/key.js';
import { ExitPoint } from './GameMap/Triggers/exitPoint.js';

import { Camera } from './camera.js';

export class Game {
    static EVENTS = {
        ACTION: "game-action"
    };

    static ACTIONS = {
        KEY_COLLECTED: "key-collected",
        ESCAPE_STARTED: "escape-started",
        ROLLER_DESTROYED: "roller-destroyed",
        VICTORY: "victory",
        DEFEAT: "defeat",
        MINE_ACTIVATED: "mine-activated",
        MINE_COUNTDOWN: "mine-countdown",
        MINE_EXPLODED: "mine-exploded"
    };

    static GAME_STATES = {
        GAME_MAP_WAITING: 0,
        GAME_START_WAITING: 1,
        GAME_RUNNING: 2,
        GAME_PAUSED: 3,

        GAME_ESCAPING: 4,
        GAME_DYING: 5,

        GAME_WON: 6,
        GAME_LOST: 7
    };

    #game = null;

    #gameMap = null;

    #roller = null;

    #inputController = null;
    #collisionSystem = null;
    #triggerSystem = null;

    #camera = null;

    #MAX_DELTA_TIME = 0.05;
    #MAX_SUBSTEP_DISTANCE = 10;
    #MAX_SUBSTEPS = 10;
    #DIRECTION_TARGET_DISTANCE = 120;

    #lastFrameId = 0;
    #lastFrameTime = 0;

    #keysCollected = 0;
    #keysTotal = 0;

    #gameState = 0;

    #GAME_RESULT_DELAY = 1000;

    #onGameWon = {};
    #onGameLost = {};

    #movementInput = {
        mode: InputController.INPUT_MODES.NEUTRAL,
        source: null,
        x: 0,
        y: 0
    };

    #handleMovementInputChange = (event) => {
        this.#movementInput = event.detail.movementInput;
    };

    constructor(inputController, onGameWon, onGameLost) {
        this.#game = document.createElement("div");
        this.#game.classList.add("game");

        this.#roller = new Roller({
            rollerRadius: Roller.DEFAULT_RADIUS
        });

        this.#roller.rollerElement.addEventListener("animationend", (event) => {
            if (event.animationName === "roller-destruction") {
                setTimeout(() => {
                    this.#changeGameState(Game.GAME_STATES.GAME_LOST);
                    this.#dispatchAction(Game.ACTIONS.DEFEAT);
                    this.#displayLossMenu()
                }, this.#GAME_RESULT_DELAY);
            }

            else if (event.animationName === "roller-escape") {
                setTimeout(() => {
                    this.#changeGameState(Game.GAME_STATES.GAME_WON);
                    this.#dispatchAction(Game.ACTIONS.VICTORY);
                    this.#displayWinMenu();
                }, this.#GAME_RESULT_DELAY);
            }
        });

        this.#inputController = inputController;
        this.#inputController.addEventListener(
            InputController.EVENTS.MOVEMENT_INPUT_CHANGED,
            this.#handleMovementInputChange
        );

        this.#movementInput = this.#inputController.movementInput;

        this.#collisionSystem = new CollisionSystem(this.#gameMap, this.#roller);
        this.#triggerSystem = new TriggerSystem(this.#gameMap, this.#roller);

        this.#camera = new Camera(this.#gameMap, this.#roller);

        this.#game.appendChild(this.#camera.element);
        this.#camera.init();

        this.#gameState = Game.GAME_STATES.GAME_MAP_WAITING;
    
        this.#onGameWon = onGameWon;
        this.#onGameLost = onGameLost;
    }

    get element() {
        return this.#game;
    }

    get gameState() {
        return this.#gameState;
    }

    setGameMap(gameMapConfiguration) {
        this.removeGameMap();

        this.#roller.rollerRadius =
            gameMapConfiguration["roller-radius"] ?? Roller.DEFAULT_RADIUS;

        this.#gameMap = new GameMap(gameMapConfiguration);
        this.#roller.rollerElement.hidden = true;

        const gameMapElement = this.#gameMap.element;
        gameMapElement.appendChild(this.#roller.rollerElement);
        this.#game.appendChild(gameMapElement);

        this.#collisionSystem.gameMap = this.#gameMap;
        this.#triggerSystem.gameMap = this.#gameMap;
        this.#camera.gameMap = this.#gameMap;

        this.#roller.moveInstantly(this.#gameMap.spawnPoint);
        this.#camera.reset();

        this.#changeGameState(Game.GAME_STATES.GAME_START_WAITING);
    }

    removeGameMap() {
        if (this.#gameMap) {
            this.#roller.reset();
            this.#gameMap.element.remove();
            this.#gameMap = null;
        }

        this.#changeGameState(Game.GAME_STATES.GAME_MAP_WAITING);
    }

    startGame() {
        this.#roller.moveInstantly(this.#gameMap.spawnPoint);
        this.#roller.rollerElement.hidden = false;

        this.#keysCollected = 0;
        this.#keysTotal = this.#gameMap.configuration.keys?.length ?? 0;
        this.#camera.setKeysProgress(this.#keysCollected, this.#keysTotal);
        this.#camera.reset();

        this.#changeGameState(Game.GAME_STATES.GAME_RUNNING);
        this.#startGameCycle();
    }

    stopGame() {
        this.setGameMap(this.#gameMap.configuration);
        this.#changeGameState(Game.GAME_STATES.GAME_START_WAITING);
    }

    togglePause(pause = null) {
        if (pause === null) {
            pause = (this.#gameState !== Game.GAME_STATES.GAME_PAUSED);
        }

        pause ? this.pause() : this.resume();
    }

    pause() {
        if (this.#gameState === Game.GAME_STATES.GAME_PAUSED) {
            return;
        }

        this.#changeGameState(Game.GAME_STATES.GAME_PAUSED);
    }

    resume() {
        if (this.#gameState === Game.GAME_STATES.GAME_RUNNING) {
            return;
        }

        this.#changeGameState(Game.GAME_STATES.GAME_RUNNING);

        this.#startGameCycle();
    }

    restart() {
        this.setGameMap(this.#gameMap.configuration);
        this.startGame();
    }

    #changeGameState(newState) {
        this.#game.classList.toggle("paused", newState === Game.GAME_STATES.GAME_PAUSED);
        this.#game.classList.toggle("game-running", newState === Game.GAME_STATES.GAME_RUNNING);

        this.#gameState = newState;
    }

    #startGameCycle() {
        cancelAnimationFrame(this.#lastFrameId);

        this.#lastFrameId = requestAnimationFrame((time) => {
            this.#lastFrameTime = time;
            this.#lastFrameId = requestAnimationFrame((time) => this.#gameCycle(time));
        });
    }

    #stopGameCycle() {
        cancelAnimationFrame(this.#lastFrameId);
    }

    #gameCycle(currentFrameTime) {
        if (this.#gameState !== Game.GAME_STATES.GAME_RUNNING) {
            return;
        }

        const deltaTime = Math.min((currentFrameTime - this.#lastFrameTime) / 1000, this.#MAX_DELTA_TIME);

        const speed = this.#roller.rollerSpeed;
        const speedModule = Math.hypot(speed.xSpeed, speed.ySpeed);

        const frameDistance = speedModule * deltaTime;

        const calculatedSubsteps = Math.ceil(frameDistance / this.#MAX_SUBSTEP_DISTANCE);
        const substeps = Math.min(this.#MAX_SUBSTEPS, Math.max(1, calculatedSubsteps));

        const stepDeltaTime = deltaTime / substeps;

        let destroyRoller = false;

        for (let step = 0; step < substeps; step++) {
            this.#applyMovementInput();
            this.#roller.updateRollerParams(stepDeltaTime);
            this.#collisionSystem.avoidCollisions();

            destroyRoller ||= this.#collisionSystem.isRollerDamaged;

            this.#roller.commitPosition();
            this.#processTriggers(this.#triggerSystem.update(stepDeltaTime));

            if (this.#gameState !== Game.GAME_STATES.GAME_RUNNING) {
                break;
            }
        }

        this.#triggerSystem.render();

        this.#roller.render();

        this.#camera.updateCameraParams();
        this.#camera.render();

        if (destroyRoller) {
            this.#lose();
            return;
        }

        this.#lastFrameTime = currentFrameTime;
        this.#lastFrameId = requestAnimationFrame((time) => this.#gameCycle(time));
    }

    #applyMovementInput() {
        const rollerCenter = this.#roller.rollerCenterCords;

        switch (this.#movementInput.mode) {
        case InputController.INPUT_MODES.TARGET: {
            const mapGeometry = this.#gameMap.mapGeometry;

            this.#roller.moveTarget = {
                x: this.#movementInput.x - mapGeometry.x,
                y: this.#movementInput.y - mapGeometry.y
            };
            break;
        }

        case InputController.INPUT_MODES.DIRECTION:
            this.#roller.moveTarget = {
                x: rollerCenter.x +
                    this.#movementInput.x * this.#DIRECTION_TARGET_DISTANCE,
                y: rollerCenter.y +
                    this.#movementInput.y * this.#DIRECTION_TARGET_DISTANCE
            };
            break;

        default:
            this.#roller.moveTarget = { ...rollerCenter };
        }
    }

    #processTriggers(triggerEvents) {
        triggerEvents.forEach(({ trigger, action }) => {
            switch (action) {
            case Trigger.TRIGGER_ACTIONS.ENTER_EXIT:
                if (this.#keysCollected === this.#keysTotal) {
                    trigger.isActive = false;
                    this.#escape();
                } else {
                    trigger.startWarning();
                }

                break;

            case Trigger.TRIGGER_ACTIONS.COLLECT:
                if (trigger instanceof Key) {
                    trigger.isActive = false;
                    this.#gameMap.removeTrigger(trigger);
                    this.#keysCollected++;
                    this.#camera.setKeysProgress(this.#keysCollected, this.#keysTotal);
                    this.#roller.keyPickedUp();
                    this.#dispatchAction(Game.ACTIONS.KEY_COLLECTED);
                }

                break;

            case Trigger.TRIGGER_ACTIONS.ROLLER_DAMAGED:
                this.#lose();

                break;

            case Trigger.TRIGGER_ACTIONS.MINE_ACTIVATED:
                this.#dispatchAction(Game.ACTIONS.MINE_ACTIVATED);
                break;

            case Trigger.TRIGGER_ACTIONS.MINE_COUNTDOWN:
                this.#dispatchAction(Game.ACTIONS.MINE_COUNTDOWN);
                break;

            case Trigger.TRIGGER_ACTIONS.MINE_EXPLODED:
                this.#dispatchAction(Game.ACTIONS.MINE_EXPLODED);
                break;
            }
        });
    }

    #lose() {
        if (this.#gameState === Game.GAME_STATES.GAME_DYING) {
            return;
        }

        this.#changeGameState(Game.GAME_STATES.GAME_DYING);

        this.#dispatchAction(Game.ACTIONS.ROLLER_DESTROYED);
        this.#roller.destroy();
    }

    async #escape() {
        if (this.#gameState === Game.GAME_STATES.GAME_ESCAPING) {
            return;
        }

        this.#changeGameState(Game.GAME_STATES.GAME_ESCAPING);

        await this.#roller.centerAtExit(this.#gameMap.exitPointCenterCords);

        this.#dispatchAction(Game.ACTIONS.ESCAPE_STARTED);
        this.#gameMap.activateExitPoint();
        this.#roller.escape();
    }

    #dispatchAction(action) {
        this.#game.dispatchEvent(new CustomEvent(Game.EVENTS.ACTION, {
            detail: { action }
        }));
    }

    #displayLossMenu() {
        if (typeof this.#onGameLost === "function") {
            this.#onGameLost();
        }
    }

    #displayWinMenu() {
        if (typeof this.#onGameWon === "function") {
            this.#onGameWon();
        }
    }
}
