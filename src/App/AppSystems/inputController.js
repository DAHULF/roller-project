export class InputController extends EventTarget {
    static EVENTS = Object.freeze({
        MOVEMENT_INPUT_CHANGED: "movement-input-changed",
        MOUSE_POSITION_CHANGED: "mouse-position-changed"
    });

    static INPUT_MODES = Object.freeze({
        NEUTRAL: "neutral",
        TARGET: "target",
        DIRECTION: "direction"
    });

    static INPUT_SOURCES = Object.freeze({
        MOUSE: "mouse",
        TOUCH: "touch",
        KEYBOARD: "keyboard"
    });

    static #MOVEMENT_KEYS = new Set(["KeyW", "KeyA", "KeyS", "KeyD"]);

    #UPDATE_MOVE_TARGET_DELAY = 50;

    #movementInput = {
        mode: InputController.INPUT_MODES.NEUTRAL,
        source: null,
        x: 0,
        y: 0
    };

    #pressedMovementKeys = new Set();
    #activeTouchPointerId = null;
    #pointerSequence = 0;
    #mousePosition = null;
    #mousePositionSequence = 0;

    #throttledUpdatePointerTarget = null;
    #throttledUpdateMousePosition = null;

    constructor() {
        super();

        this.#throttledUpdatePointerTarget = this.#throttle(
            this.#updatePointerTarget,
            this.#UPDATE_MOVE_TARGET_DELAY
        );

        this.#throttledUpdateMousePosition = this.#throttle(
            this.#updateMousePosition,
            this.#UPDATE_MOVE_TARGET_DELAY
        );

        document.addEventListener("pointerdown", (event) => {
            this.#handlePointerDown(event);
        });

        document.addEventListener("pointermove", (event) => {
            this.#handlePointerMove(event);
        }, { passive: true });

        document.addEventListener("pointerup", (event) => {
            this.#handlePointerEnd(event);
        });

        document.addEventListener("pointercancel", (event) => {
            this.#handlePointerEnd(event);
        });

        document.addEventListener("lostpointercapture", (event) => {
            this.#handlePointerEnd(event);
        });

        document.addEventListener("pointerout", (event) => {
            this.#handlePointerOut(event);
        });

        window.addEventListener("keydown", (event) => {
            this.#handleKeyDown(event);
        });

        window.addEventListener("keyup", (event) => {
            this.#handleKeyUp(event);
        });

        window.addEventListener("blur", () => {
            this.#resetInput();
        });
    }

    get movementInput() {
        return { ...this.#movementInput };
    }

    get mousePosition() {
        return this.#mousePosition === null
            ? null
            : { ...this.#mousePosition };
    }

    #handlePointerDown(event) {
        if (event.pointerType === InputController.INPUT_SOURCES.MOUSE) {
            this.#mousePositionSequence++;
            this.#setMousePosition(event.clientX, event.clientY);

            if (event.button !== 0) {
                return;
            }

            this.#startPointerInput(
                InputController.INPUT_SOURCES.MOUSE,
                event.clientX,
                event.clientY
            );

            return;
        }

        if (
            event.pointerType === InputController.INPUT_SOURCES.TOUCH &&
            event.isPrimary &&
            this.#activeTouchPointerId === null
        ) {
            this.#activeTouchPointerId = event.pointerId;

            if (event.target instanceof Element) {
                event.target.setPointerCapture?.(event.pointerId);
            }

            this.#startPointerInput(
                InputController.INPUT_SOURCES.TOUCH,
                event.clientX,
                event.clientY
            );
        }
    }

    #handlePointerMove(event) {
        if (event.pointerType === InputController.INPUT_SOURCES.MOUSE) {
            this.#throttledUpdateMousePosition(
                event.clientX,
                event.clientY,
                this.#mousePositionSequence
            );

            const isLeftButtonPressed = (event.buttons & 1) !== 0;

            if (!isLeftButtonPressed) {
                return;
            }

            if (this.#movementInput.source !== InputController.INPUT_SOURCES.MOUSE) {
                this.#startPointerInput(
                    InputController.INPUT_SOURCES.MOUSE,
                    event.clientX,
                    event.clientY
                );
                return;
            }

            this.#throttledUpdatePointerTarget(
                event.clientX,
                event.clientY,
                InputController.INPUT_SOURCES.MOUSE,
                this.#pointerSequence
            );

            return;
        }

        if (
            event.pointerType === InputController.INPUT_SOURCES.TOUCH &&
            event.pointerId === this.#activeTouchPointerId
        ) {
            if (this.#movementInput.source !== InputController.INPUT_SOURCES.TOUCH) {
                this.#startPointerInput(
                    InputController.INPUT_SOURCES.TOUCH,
                    event.clientX,
                    event.clientY
                );
                return;
            }

            this.#throttledUpdatePointerTarget(
                event.clientX,
                event.clientY,
                InputController.INPUT_SOURCES.TOUCH,
                this.#pointerSequence
            );
        }
    }

    #handlePointerEnd(event) {
        if (
            event.pointerType === InputController.INPUT_SOURCES.MOUSE &&
            event.button === 0
        ) {
            this.#finishPointerInput(InputController.INPUT_SOURCES.MOUSE);
            return;
        }

        if (
            event.pointerType === InputController.INPUT_SOURCES.TOUCH &&
            event.pointerId === this.#activeTouchPointerId
        ) {
            this.#activeTouchPointerId = null;
            this.#finishPointerInput(InputController.INPUT_SOURCES.TOUCH);
        }
    }

    #handlePointerOut(event) {
        const mouseLeftViewport =
            event.pointerType === InputController.INPUT_SOURCES.MOUSE &&
            event.relatedTarget === null;

        if (mouseLeftViewport) {
            this.#clearMousePosition();
            this.#finishPointerInput(InputController.INPUT_SOURCES.MOUSE);
        }
    }

    #startPointerInput(source, x, y) {
        this.#pointerSequence++;
        this.#setMovementInput(InputController.INPUT_MODES.TARGET, source, x, y);
    }

    #finishPointerInput(source) {
        if (this.#movementInput.source !== source) {
            return;
        }

        this.#pointerSequence++;
        this.#setMovementInput(InputController.INPUT_MODES.NEUTRAL, source);
    }

    #updatePointerTarget(x, y, source, pointerSequence) {
        const pointerInputIsStillActive =
            pointerSequence === this.#pointerSequence &&
            this.#movementInput.source === source;

        if (!pointerInputIsStillActive) {
            return;
        }

        this.#setMovementInput(InputController.INPUT_MODES.TARGET, source, x, y);
    }

    #updateMousePosition(x, y, mousePositionSequence) {
        if (mousePositionSequence !== this.#mousePositionSequence) {
            return;
        }

        this.#setMousePosition(x, y);
    }

    #setMousePosition(x, y) {
        this.#mousePosition = { x, y };

        this.dispatchEvent(new CustomEvent(
            InputController.EVENTS.MOUSE_POSITION_CHANGED,
            {
                detail: {
                    mousePosition: { ...this.#mousePosition }
                }
            }
        ));
    }

    #clearMousePosition() {
        this.#mousePositionSequence++;

        if (this.#mousePosition === null) {
            return;
        }

        this.#mousePosition = null;

        this.dispatchEvent(new CustomEvent(
            InputController.EVENTS.MOUSE_POSITION_CHANGED,
            {
                detail: {
                    mousePosition: null
                }
            }
        ));
    }

    #handleKeyDown(event) {
        if (
            !InputController.#MOVEMENT_KEYS.has(event.code) ||
            this.#isEditableElement(event.target) ||
            this.#pressedMovementKeys.has(event.code)
        ) {
            return;
        }

        this.#pressedMovementKeys.add(event.code);
        this.#pointerSequence++;
        this.#publishKeyboardInput();
    }

    #handleKeyUp(event) {
        if (!this.#pressedMovementKeys.delete(event.code)) {
            return;
        }

        if (this.#movementInput.source === InputController.INPUT_SOURCES.KEYBOARD) {
            this.#publishKeyboardInput();
        }
    }

    #publishKeyboardInput() {
        const directionX =
            Number(this.#pressedMovementKeys.has("KeyD")) -
            Number(this.#pressedMovementKeys.has("KeyA"));

        const directionY =
            Number(this.#pressedMovementKeys.has("KeyS")) -
            Number(this.#pressedMovementKeys.has("KeyW"));

        const directionModule = Math.hypot(directionX, directionY);

        if (directionModule === 0) {
            this.#setMovementInput(
                InputController.INPUT_MODES.NEUTRAL,
                InputController.INPUT_SOURCES.KEYBOARD
            );
            return;
        }

        this.#setMovementInput(
            InputController.INPUT_MODES.DIRECTION,
            InputController.INPUT_SOURCES.KEYBOARD,
            directionX / directionModule,
            directionY / directionModule
        );
    }

    #resetInput() {
        this.#pressedMovementKeys.clear();
        this.#activeTouchPointerId = null;
        this.#pointerSequence++;
        this.#clearMousePosition();

        this.#setMovementInput(InputController.INPUT_MODES.NEUTRAL, null);
    }

    #setMovementInput(mode, source, x = 0, y = 0) {
        this.#movementInput = { mode, source, x, y };

        this.dispatchEvent(new CustomEvent(
            InputController.EVENTS.MOVEMENT_INPUT_CHANGED,
            {
                detail: {
                    movementInput: { ...this.#movementInput }
                }
            }
        ));
    }

    #isEditableElement(element) {
        return element instanceof HTMLElement &&
            (element.matches("input, textarea, select") ||
                element.isContentEditable);
    }

    #throttle(func, delay) {
        let timeoutId = null;
        let lastArgs = null;
        let lastThis = null;

        return function (...args) {
            lastArgs = args;
            lastThis = this;

            if (timeoutId !== null) {
                return;
            }

            func.apply(lastThis, lastArgs);

            timeoutId = setTimeout(() => {
                timeoutId = null;

                if (lastArgs !== args) {
                    func.apply(lastThis, lastArgs);
                }

                lastArgs = null;
                lastThis = null;
            }, delay);
        };
    }
}
