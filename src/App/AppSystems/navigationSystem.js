export class NavigationSystem extends EventTarget {
    static EVENTS = Object.freeze({
        CHANGE: "navigation-change"
    });

    #appId = "";
    #currentState = null;

    #handlePopState = (event) => {
        if (!this.#isAppState(event.state)) {
            return;
        }

        const previousState = this.#currentState;
        this.#currentState = event.state;
        this.#dispatchChange(event.state, previousState, "pop");
    };

    constructor(appId) {
        super();

        if (typeof appId !== "string" || appId.length === 0) {
            throw new TypeError("Navigation app id must be a non-empty string.");
        }

        this.#appId = appId;

        if (this.#isAppState(history.state)) {
            this.#currentState = history.state;
        }

        window.addEventListener("popstate", this.#handlePopState);
    }

    get currentState() {
        return this.#currentState === null
            ? null
            : { ...this.#currentState };
    }

    navigate(state, url, options = {}) {
        const nextState = this.#createAppState(state);
        const previousState = this.#currentState;

        history.pushState(nextState, "", url);
        this.#currentState = nextState;

        if (options.notify !== false) {
            this.#dispatchChange(nextState, previousState, "push");
        }
    }

    replace(state, url, options = {}) {
        const nextState = this.#createAppState(state);
        const previousState = this.#currentState;

        history.replaceState(nextState, "", url);
        this.#currentState = nextState;

        if (options.notify !== false) {
            this.#dispatchChange(nextState, previousState, "replace");
        }
    }

    back() {
        history.back();
    }

    forward() {
        history.forward();
    }

    go(delta) {
        history.go(delta);
    }

    #createAppState(state) {
        if (state === null || typeof state !== "object" || Array.isArray(state)) {
            throw new TypeError("Navigation state must be an object.");
        }

        return {
            ...state,
            app: this.#appId
        };
    }

    #isAppState(state) {
        return state !== null &&
            typeof state === "object" &&
            state.app === this.#appId;
    }

    #dispatchChange(state, previousState, source) {
        this.dispatchEvent(new CustomEvent(
            NavigationSystem.EVENTS.CHANGE,
            {
                detail: {
                    state: { ...state },
                    previousState: previousState === null
                        ? null
                        : { ...previousState },
                    source
                }
            }
        ));
    }
}
