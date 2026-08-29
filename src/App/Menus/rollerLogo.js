import { InputController } from "../AppSystems/inputController";

export class RollerLogo {
    static #FULL_PULL_DISTANCE = 240;

    #element = null;
    #innerParts = [];
    #inputController = null;

    #movementInput = {
        mode: InputController.INPUT_MODES.NEUTRAL,
        source: null,
        x: 0,
        y: 0
    };
    #mousePosition = null;

    #animationFrameId = null;
    #isActive = false;

    #handleMovementInputChange = (event) => {
        this.#movementInput = event.detail.movementInput;
        this.#scheduleRender();
    };

    #handleMousePositionChange = (event) => {
        this.#mousePosition = event.detail.mousePosition;
        this.#scheduleRender();
    };

    #scheduleRender() {
        if (this.#animationFrameId !== null) {
            return;
        }

        this.#animationFrameId = requestAnimationFrame(() => {
            this.#animationFrameId = null;

            if (!this.#element.getClientRects().length) {
                return;
            }

            this.#renderInnerParts();
        });
    }

    constructor(inputController) {
        this.#inputController = inputController;

        this.#element = document.createElement("span");
        this.#element.classList.add("roller-logo");
        this.#element.setAttribute("aria-hidden", "true");

        const rollerVisual = document.createElement("span");
        rollerVisual.classList.add("roller-visual");

        this.#innerParts = [
            this.#createInnerPart(
                rollerVisual,
                ["roller-ring", "roller-ring-outer"],
                0.12
            ),
            this.#createInnerPart(
                rollerVisual,
                ["roller-ring", "roller-ring-middle"],
                0.25
            ),
            this.#createInnerPart(
                rollerVisual,
                ["roller-ring", "roller-ring-inner"],
                0.4
            ),
            this.#createInnerPart(
                rollerVisual,
                ["roller-core"],
                0.6
            )
        ];

        this.#element.appendChild(rollerVisual);
    }

    get element() {
        return this.#element;
    }

    activate() {
        if (this.#isActive) {
            return;
        }

        this.#isActive = true;
        this.#inputController.addEventListener(
            InputController.EVENTS.MOVEMENT_INPUT_CHANGED,
            this.#handleMovementInputChange
        );
        this.#inputController.addEventListener(
            InputController.EVENTS.MOUSE_POSITION_CHANGED,
            this.#handleMousePositionChange
        );

        this.#movementInput = this.#inputController.movementInput;
        this.#mousePosition = this.#inputController.mousePosition;
        this.#scheduleRender();
    }

    deactivate() {
        if (!this.#isActive) {
            return;
        }

        this.#isActive = false;
        this.#inputController.removeEventListener(
            InputController.EVENTS.MOVEMENT_INPUT_CHANGED,
            this.#handleMovementInputChange
        );
        this.#inputController.removeEventListener(
            InputController.EVENTS.MOUSE_POSITION_CHANGED,
            this.#handleMousePositionChange
        );

        if (this.#animationFrameId !== null) {
            cancelAnimationFrame(this.#animationFrameId);
            this.#animationFrameId = null;
        }

        this.#centerInnerParts();
    }

    #createInnerPart(parent, classNames, maxOffsetRatio) {
        const element = document.createElement("span");
        element.classList.add(...classNames);
        parent.appendChild(element);

        return {
            element,
            maxOffsetRatio
        };
    }

    #renderInnerParts() {
        const bounds = this.#element.getBoundingClientRect();
        const centerX = bounds.left + bounds.width / 2;
        const centerY = bounds.top + bounds.height / 2;

        let directionX = 0;
        let directionY = 0;
        let pullStrength = 0;

        const usePointerTarget =
            this.#movementInput.mode === InputController.INPUT_MODES.TARGET;

        const useKeyboardDirection =
            this.#movementInput.mode === InputController.INPUT_MODES.DIRECTION;

        const pointerTarget = usePointerTarget
            ? this.#movementInput
            : this.#mousePosition;

        if (pointerTarget !== null && !useKeyboardDirection) {
            directionX = pointerTarget.x - centerX;
            directionY = pointerTarget.y - centerY;
        } else if (useKeyboardDirection) {
            directionX = this.#movementInput.x;
            directionY = this.#movementInput.y;
            pullStrength = 1;
        }

        const distance = Math.hypot(directionX, directionY);

        const normalX = distance === 0 ? 0 : directionX / distance;
        const normalY = distance === 0 ? 0 : directionY / distance;

        if (pointerTarget !== null && !useKeyboardDirection) {
            pullStrength = Math.min(
                distance / RollerLogo.#FULL_PULL_DISTANCE,
                1
            );
        }

        const radius = bounds.width / 2;

        for (const part of this.#innerParts) {
            const offset = radius * part.maxOffsetRatio * pullStrength;

            part.element.style.transform =
                `translate(${normalX * offset}px, ${normalY * offset}px)`;
        }
    }

    #centerInnerParts() {
        for (const part of this.#innerParts) {
            part.element.style.transform = "translate(0, 0)";
        }
    }
}
