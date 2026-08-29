import { Menu } from "./menu";

export class WonMenu extends Menu {
    static MENU_ACTIONS = {
        ACTION_RESTART: "action-restart",
        ACTION_BACK_TO_MAIN_MENU: "action-main-menu"
    };

    constructor() {
        super("You win", Object.values(WonMenu.MENU_ACTIONS));
        this.element.classList.add("menu-win");
    }
}