export class Menu {
    #hidden = false;

    #menu = null;

    #menuHeader = null;
    #menuItemsContainer = null;

    constructor(headerText, actions) {
        this.#menu = document.createElement("div");
        this.#menu.classList.add("menu");

        this.#menuHeader = document.createElement("h2");
        this.#menuHeader.classList.add("menu-header");
        this.#menuHeader.textContent = headerText;
        this.#menu.appendChild(this.#menuHeader);

        this.#menuItemsContainer = document.createElement("div");
        this.#menuItemsContainer.classList.add("menu-items-container");

        for (const action of actions) {
            const menuItem = document.createElement("button");
            menuItem.classList.add("menu-item");
            menuItem.dataset.menuAction = action;
            menuItem.textContent = action.split("-").slice(1).join(" ");
            this.#menuItemsContainer.appendChild(menuItem);
        }

        this.#menu.appendChild(this.#menuItemsContainer);

        this.#menu.onclick = (event) => this.#dispatchAction(event);
    }

    toggleHidden(isHidden = null) {
        if (isHidden === null) {
            isHidden = !this.#hidden;
        }

        this.#hidden = isHidden;
        this.#menu.classList.toggle("menu-hidden", isHidden);
    }

    get element() {
        return this.#menu;
    }

    get menuHeader() {
        return this.#menuHeader;
    }

    get menuItemsContainer() {
        return this.#menuItemsContainer;
    }

    #dispatchAction(event) {
        const item = event.target.closest(".menu-item");

        if (!item) {
            return;
        }

        const newEvent = new CustomEvent("action", { detail: { menuAction: item.dataset.menuAction } });
        this.#menu.dispatchEvent(newEvent);
    }
}