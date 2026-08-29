import { Menu } from "./menu";

export class PauseMenu extends Menu {
    static MENU_ACTIONS = {
        ACTION_RESUME: "action-resume",
        ACTION_RESTART: "action-restart",
        ACTION_BACK_TO_MAIN_MENU: "action-main-menu"
    };

    constructor() {
        super("Game paused", Object.values(PauseMenu.MENU_ACTIONS));
        this.element.classList.add("menu-pause");
    }
}