import mouseControlSrc from "../../assets/help-mouse-control.png";
import keyboardControlSrc from "../../assets/help-keyboard-control.png";
import keyboardShortcutsSrc from "../../assets/help-keyboard-shortcuts.png";
import touchControlSrc from "../../assets/help-touch-control.png";
import touchPauseSrc from "../../assets/help-touch-pause.png";

export class HelpDialog {
    #helpDialog = null;

    #alwaysShow = true;

    #onClose = undefined;

    constructor() {
        this.#helpDialog = document.createElement("div");
        this.#helpDialog.classList.add("help-dialog-container");

        this.#helpDialog.innerHTML = `
            <div class="help-dialog">
                <h2>Help</h2>
                <div class="help-scroll">
                    <div class="help-info info-computer">
                        <div class="subinfo">
                            <h3>Game controls</h3>

                            <p>
                                You can use the mouse or keyboard to control the roller.
                            </p>

                            <img
                                class="help-control-image"
                                src="${mouseControlSrc}"
                                alt="How to use mouse"
                            >

                            <p>
                                Hover the cursor over the point where the Roller should move 
                                and hold down the left mouse button. Once the button is held 
                                down, the roller will follow the cursor.
                            </p>

                            <img
                                class="help-control-image"
                                src="${keyboardControlSrc}"
                                alt="How to use keyboard"
                            >

                            <p>
                                Use the WASD keys to control the Roller using the keyboard.
                            </p>
                        </div>

                        <div class="subinfo">
                            <h3>Keyboard shortcuts</h3>

                            <img
                                class="help-control-image"
                                src="${keyboardShortcutsSrc}"
                                alt="Keyboard shortcuts"
                            >

                            <p>
                                You can use the following hotkeys during the game:
                            </p>

                            <ul>
                                <li>Esc/Space - Toggle game pause</li>
                                <li>R - Retry level</li>
                            </ul>
                        </div>
                    </div>

                    <div class="help-info info-mobile">
                        <div class="subinfo">
                            <h3>Game control</h3>

                            <img
                                class="help-control-image"
                                src="${touchControlSrc}"
                                alt="How to control the Roller"
                            >

                            <p>
                                Set the Roller's direction by tapping the screen.
                            </p>
                        </div>

                        <div class="subinfo">
                            <h3>Game pause</h3>

                            <img
                                class="help-control-image"
                                src="${touchPauseSrc}"
                                alt="How to pause"
                            >

                            <p>
                                You can pause the game by double-tapping the screen.
                            </p>
                        </div>
                    </div>
                </div>

                <div class="manage-block">
                    <label class="dont-show-checkbox">
                        <input type="checkbox" name="dontShow">
                        Don't show anymore
                    </label>

                    <button type="button" class="ok-btn">
                        OK
                    </button>
                </div>
            </div>
        `;

        const savedParamValue = localStorage.getItem("alwaysShow");
        this.#alwaysShow = (savedParamValue === "true") || (savedParamValue === null);
        this.#helpDialog.querySelector(".dont-show-checkbox input").checked = !this.#alwaysShow;

        this.#helpDialog.querySelector(".ok-btn").onclick = () => {
            const dontShowChecked = this.#helpDialog.querySelector(".dont-show-checkbox input").checked;
            if (dontShowChecked === this.#alwaysShow) {
                this.#alwaysShow = !this.#alwaysShow;
                localStorage.setItem("alwaysShow", this.#alwaysShow);
            }

            this.#helpDialog.hidden = true;
            this.#onClose?.();
        };

        this.#helpDialog.hidden = true;
    }

    get element() {
        return this.#helpDialog;
    }

    get alwaysShow() {
        return this.#alwaysShow;
    }

    set onClose(onClose) {
        this.#onClose = onClose;
    }

    display() {
        this.#helpDialog.hidden = false;
        this.#helpDialog.querySelector(".help-scroll").scrollTop = 0;
    }

    hide() {
        this.#helpDialog.hidden = true;
    }
}
