import { LevelsSystemError } from "../Levels/levelsSystemError";

export class ErrorNotificationSystem {
    #errorMessages = {
        [LevelsSystemError.LEVEL_ERROR_CODES.SYSTEM_LEVEL_LOADING_FAILED]:
            "Unable to load the selected system level. Please try again.",
        [LevelsSystemError.LEVEL_ERROR_CODES.SYSTEM_LEVEL_JSON_INVALID]:
            "The selected system level contains damaged data and cannot be opened.",

        [LevelsSystemError.LEVEL_ERROR_CODES.USER_LEVEL_FILE_INVALID]:
            "The selected file is not a valid JSON level file.",
        [LevelsSystemError.LEVEL_ERROR_CODES.USER_LEVEL_CONFIGURATION_INVALID]:
            "The level configuration is invalid. Check the file and try again.",

        [LevelsSystemError.LEVEL_ERROR_CODES.DATABASE_OPEN_FAILED]:
            "Unable to open the local user level storage.",
        [LevelsSystemError.LEVEL_ERROR_CODES.DATABASE_READ_FAILED]:
            "Unable to read the saved user levels.",
        [LevelsSystemError.LEVEL_ERROR_CODES.DATABASE_ADD_FAILED]:
            "Unable to save the selected level to local storage.",
        [LevelsSystemError.LEVEL_ERROR_CODES.DATABASE_REMOVE_FAILED]:
            "Unable to remove the selected level from local storage."
    };

    #notificationBlock = null;
    #message = null;
    #confirmButton = null;
    #previouslyFocusedElement = null;

    constructor() {
        this.#notificationBlock = document.createElement("div");
        this.#notificationBlock.classList.add("error-notification");
        this.#notificationBlock.hidden = true;
        this.#notificationBlock.setAttribute("role", "alertdialog");
        this.#notificationBlock.setAttribute("aria-modal", "true");
        this.#notificationBlock.setAttribute(
            "aria-labelledby",
            "error-notification-title"
        );
        this.#notificationBlock.setAttribute(
            "aria-describedby",
            "error-notification-message"
        );

        const panel = document.createElement("section");
        panel.classList.add("error-notification-panel");

        const status = document.createElement("p");
        status.classList.add("error-notification-status");
        status.textContent = "SYSTEM // ERROR";

        const title = document.createElement("h2");
        title.classList.add("error-notification-title");
        title.id = "error-notification-title";
        title.textContent = "Operation failed";

        this.#message = document.createElement("p");
        this.#message.classList.add("error-notification-message");
        this.#message.id = "error-notification-message";

        this.#confirmButton = document.createElement("button");
        this.#confirmButton.classList.add("error-notification-confirm");
        this.#confirmButton.type = "button";
        this.#confirmButton.textContent = "OK";

        this.#confirmButton.addEventListener("click", () => {
            this.hideError();
        });

        document.addEventListener("focusin", (event) => {
            const focusLeftDialog = !this.#notificationBlock.contains(event.target);

            if (this.isDisplayed && focusLeftDialog) {
                this.#confirmButton.focus();
            }
        });

        panel.append(
            status,
            title,
            this.#message,
            this.#confirmButton
        );

        this.#notificationBlock.appendChild(panel);
    }

    get element() {
        return this.#notificationBlock;
    }

    get isDisplayed() {
        return !this.#notificationBlock.hidden;
    }

    displayError(error) {
        this.#message.textContent =
            this.#errorMessages[error?.code] ??
            "An unexpected error occurred. Please try again.";

        if (!this.isDisplayed) {
            this.#previouslyFocusedElement = document.activeElement;
        }

        this.#notificationBlock.hidden = false;

        requestAnimationFrame(() => {
            this.#confirmButton.focus();
        });
    }

    hideError() {
        if (!this.isDisplayed) {
            return;
        }

        this.#notificationBlock.hidden = true;

        if (this.#previouslyFocusedElement instanceof HTMLElement
            && this.#previouslyFocusedElement.isConnected) {
            this.#previouslyFocusedElement.focus();
        }

        this.#previouslyFocusedElement = null;
    }
}
