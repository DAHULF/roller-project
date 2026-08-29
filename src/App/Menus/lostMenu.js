import { Menu } from "./menu";

export class LostMenu extends Menu {
    static MENU_ACTIONS = {
        ACTION_RESTART: "action-restart",
        ACTION_BACK_TO_MAIN_MENU: "action-main-menu"
    };

    constructor() {
        super("Game over", Object.values(LostMenu.MENU_ACTIONS));
        this.element.classList.add("menu-lost");
    }
}