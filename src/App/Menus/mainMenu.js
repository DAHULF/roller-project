import { Menu } from "./menu";
import { RollerLogo } from "./rollerLogo";

import defaultLevelSrc from "../../assets/defaultLevelSrc.png";

export class MainMenu extends Menu {
    static MENU_ACTIONS = {
        ACTION_SELECT_LEVEL: "action-select-level",
        ACTION_DESELECT_LEVEL: "action-deselect-level",
        ACTION_START_LEVEL: "action-start-levels",
        ACTION_IMPORT_LEVELS: "action-import-levels",
        ACTION_DELETE_LEVELS: "action-delete-levels",
        ACTION_DISPLAY_HELP: "action-display-help",
        ACTION_SOUND_OPTION_CHANGED: "action-sound-option-changed",
        ACTION_NAVIGATE: "action-navigate",
        ACTION_BACK: "action-back"
    };

    static #MAIN_MENU_ACTIONS = {
        ACTION_LEVELS: "action-levels",
        ACTION_MY_LEVELS: "action-my-levels",
        ACTION_SETTINGS: "action-settings",
        ACTION_HELP: "action-help"
    };

    static VIEWS = Object.freeze({
        MAIN: "main",
        LEVELS: "levels",
        MY_LEVELS: "my-levels",
        PREVIEW: "preview",
        SETTINGS: "settings"
    });

    #levelsContainer = null;
    #levelsList = null;

    #myLevelsContainer = null;
    #myLevelsContent = null;
    #myLevelsList = null;
    #myLevelsEmpty = null;
    #myLevelsDropZone = null;
    #levelFileInput = null;
    #myLevelsDragDepth = 0;

    #preStartContainer = null;
    #previewContent = null;
    #previewTitle = null;
    #previewMapViewport = null;
    #previewMap = null;
    #previewResizeObserver = null;

    #settingsContainer = null;
    #settingsContent = null;
    #enableSoundsCheckbox = null;

    #mainTitle = null;
    #rollerLogo = null;

    #levelsInfoById = new Map();
    #userLevelsInfoById = new Map();

    #currentView = null;

    constructor(inputController) {
        super("Main menu", Object.values(MainMenu.#MAIN_MENU_ACTIONS));
        this.element.classList.add("main-menu");

        this.menuItemsContainer.classList.add("main-menu-component");

        this.#createMainTitle(inputController);

        const levelsSubmenu = this.#createSubmenu("levels-container", "levels-list");
        this.#levelsContainer = levelsSubmenu.submenu;
        this.#levelsList = levelsSubmenu.content;
        this.setLevels();

        const myLevelsSubmenu = this.#createSubmenu("my-levels-container", "my-levels-content");
        this.#myLevelsContainer = myLevelsSubmenu.submenu;
        this.#myLevelsContent = myLevelsSubmenu.content;
        this.#createMyLevelsContent();

        const previewSubmenu = this.#createSubmenu("preview-container", "preview-content");
        this.#preStartContainer = previewSubmenu.submenu;
        this.#previewContent = previewSubmenu.content;
        this.#createLevelPreview();

        const settingsSubmenu = this.#createSubmenu("settings-container", "settings-content");
        this.#settingsContainer = settingsSubmenu.submenu;
        this.#settingsContent = settingsSubmenu.content;
        this.#createSettings();

        this.element.addEventListener("action", (event) => {
            this.#executeAction(event);
        });

        this.element.addEventListener("click", (event) => {
            this.#handleClick(event);
        });

        this.showView(MainMenu.VIEWS.MAIN);
    }

    get enableSounds() {
        return this.#enableSoundsCheckbox.checked;
    }

    get currentView() {
        return this.#currentView;
    }

    setLevels(levelsInfo) {
        let notEmptyLevels = (levelsInfo) && (levelsInfo?.length !== 0);

        this.#levelsInfoById.clear();

        if (notEmptyLevels) {
            const levelCards = [];

            for (const levelInfo of levelsInfo) {
                this.#levelsInfoById.set(String(levelInfo.id), levelInfo);

                const levelCard = document.createElement("button");
                levelCard.classList.add("level-card");
                levelCard.type = "button";
                levelCard.dataset.levelId = levelInfo.id;
                levelCard.ariaExpanded = "false";

                const levelCardPreview = document.createElement("span");
                levelCardPreview.classList.add("level-card-preview");

                const levelCardImage = document.createElement("img");
                levelCardImage.classList.add("level-card-image");
                levelCardImage.src = levelInfo.previewSrc ?? defaultLevelSrc;
                levelCardImage.alt = "Level preview";
                levelCardPreview.appendChild(levelCardImage);

                const levelCardName = document.createElement("span");
                levelCardName.textContent = levelInfo.name;

                levelCard.appendChild(levelCardPreview);
                levelCard.appendChild(levelCardName);

                levelCards.push(levelCard);
            }

            this.#levelsList.replaceChildren(...levelCards);
        } else {
            const levelsEmpty = document.createElement("div");
            levelsEmpty.classList.add("levels-empty");
            levelsEmpty.role = "status";

            const message = document.createElement("p");
            message.classList.add("levels-empty-message");
            message.textContent = "No levels available";

            levelsEmpty.appendChild(message);
            this.#levelsList.replaceChildren(levelsEmpty);
        }
    }

    #createMainTitle(inputController) {
        this.#mainTitle = document.createElement("h1");
        this.#mainTitle.classList.add("main-menu-title");
        this.#mainTitle.setAttribute("aria-label", "ROLLER");

        const firstPart = document.createElement("span");
        firstPart.classList.add("main-menu-title-text");
        firstPart.setAttribute("aria-hidden", "true");
        firstPart.textContent = "R";

        const lastPart = document.createElement("span");
        lastPart.classList.add("main-menu-title-text");
        lastPart.setAttribute("aria-hidden", "true");
        lastPart.textContent = "LLER";

        this.#rollerLogo = new RollerLogo(inputController);

        this.#mainTitle.append(
            firstPart,
            this.#rollerLogo.element,
            lastPart
        );

        this.element.prepend(this.#mainTitle);
    }

    setMyLevels(levelsInfo = []) {
        const hasLevels = Array.isArray(levelsInfo) && levelsInfo.length > 0;

        this.#userLevelsInfoById.clear();

        const levelItems = hasLevels
            ? levelsInfo.map((levelInfo) => {
                this.#userLevelsInfoById.set(String(levelInfo.id), levelInfo);

                const listItem = document.createElement("li");
                listItem.classList.add("my-levels-item");

                const levelButton = document.createElement("button");
                levelButton.classList.add("my-level-button");
                levelButton.type = "button";
                levelButton.dataset.levelId = levelInfo.id;
                levelButton.textContent = levelInfo.name ?? "Unnamed level";

                const deleteButton = document.createElement("button");
                deleteButton.classList.add("my-level-delete");
                deleteButton.type = "button";
                deleteButton.dataset.levelId = levelInfo.id;
                deleteButton.title = "Delete level";
                deleteButton.setAttribute(
                    "aria-label",
                    `Delete level ${levelInfo.name ?? "Unnamed level"}`
                );

                const deleteIcon = document.createElement("span");
                deleteIcon.classList.add("my-level-delete-icon");
                deleteIcon.setAttribute("aria-hidden", "true");
                deleteButton.appendChild(deleteIcon);

                listItem.append(levelButton, deleteButton);
                return listItem;
            })
            : [];

        this.#myLevelsList.replaceChildren(...levelItems);
        this.#myLevelsList.hidden = !hasLevels;
        this.#myLevelsEmpty.hidden = hasLevels;
    }

    setLevelPreviewMap(mapElement) {
        if (!(mapElement instanceof HTMLElement)) {
            return;
        }

        this.#previewMap = mapElement.cloneNode(true);
        this.#previewMap.classList.add("level-map-preview");
        this.#previewMap.setAttribute("aria-hidden", "true");
        this.#previewMap.querySelector(".roller")?.removeAttribute("hidden");

        this.#previewMapViewport.replaceChildren(this.#previewMap);

        requestAnimationFrame(() => this.#fitPreviewMap());
    }

    #createSubmenu(submenuClass, contentClass) {
        const submenu = document.createElement("section");
        submenu.classList.add("main-menu-component", "submenu", submenuClass);
        submenu.hidden = true;

        const content = document.createElement("div");
        content.classList.add(contentClass);

        const backBtn = document.createElement("button");
        backBtn.classList.add("submenu-back");
        backBtn.type = "button";
        backBtn.setAttribute("aria-label", "Back");

        submenu.append(backBtn, content);

        this.element.appendChild(submenu);

        return {
            submenu,
            content
        };
    }

    #createLevelPreview() {
        this.#previewTitle = document.createElement("h3");
        this.#previewTitle.classList.add("preview-level-name");

        this.#previewMapViewport = document.createElement("div");
        this.#previewMapViewport.classList.add("preview-map-viewport");
        this.#previewMapViewport.setAttribute("role", "img");
        this.#previewMapViewport.setAttribute("aria-label", "Level map preview");

        const startButton = document.createElement("button");
        startButton.classList.add("preview-start");
        startButton.type = "button";
        startButton.dataset.menuAction = MainMenu.MENU_ACTIONS.ACTION_START_LEVEL;
        startButton.textContent = "Start";

        this.#previewContent.append(
            this.#previewTitle,
            this.#previewMapViewport,
            startButton
        );

        this.#previewResizeObserver = new ResizeObserver(() => {
            this.#fitPreviewMap();
        });

        this.#previewResizeObserver.observe(this.#previewMapViewport);
    }

    prepareLevelPreview(levelInfo) {
        this.#previewTitle.textContent = levelInfo?.name ?? "Unknown level";
        this.#previewMapViewport.replaceChildren();
        this.#previewMap = null;

        const loadingMessage = document.createElement("p");
        loadingMessage.classList.add("preview-map-status");
        loadingMessage.textContent = "Loading map";
        this.#previewMapViewport.appendChild(loadingMessage);
    }

    #fitPreviewMap() {
        if (!this.#previewMap) {
            return;
        }

        const viewportWidth = this.#previewMapViewport.clientWidth;
        const viewportHeight = this.#previewMapViewport.clientHeight;
        const mapWidth = this.#previewMap.offsetWidth;
        const mapHeight = this.#previewMap.offsetHeight;

        if (!viewportWidth || !viewportHeight || !mapWidth || !mapHeight) {
            return;
        }

        const previewPadding = 18;
        const scale = Math.min(
            (viewportWidth - previewPadding * 2) / mapWidth,
            (viewportHeight - previewPadding * 2) / mapHeight
        );

        this.#previewMap.style.transform =
            `translate(-50%, -50%) scale(${scale})`;
    }

    #createMyLevelsContent() {
        const header = document.createElement("header");
        header.classList.add("my-levels-header");

        const headingGroup = document.createElement("div");
        headingGroup.classList.add("my-levels-heading");

        const submenuKicker = document.createElement("p");
        submenuKicker.classList.add("my-levels-kicker");
        submenuKicker.textContent = "LOCAL STORAGE // USER DATA";

        const title = document.createElement("h3");
        title.classList.add("my-levels-title");
        title.textContent = "My levels";

        headingGroup.append(submenuKicker, title);

        const uploadButton = document.createElement("button");
        uploadButton.classList.add("my-levels-upload");
        uploadButton.type = "button";
        uploadButton.textContent = "Upload new level";

        this.#levelFileInput = document.createElement("input");
        this.#levelFileInput.classList.add("my-levels-file-input");
        this.#levelFileInput.type = "file";
        this.#levelFileInput.accept = ".json,application/json";
        this.#levelFileInput.hidden = true;

        header.append(headingGroup, uploadButton, this.#levelFileInput);

        this.#myLevelsDropZone = document.createElement("section");
        this.#myLevelsDropZone.classList.add("my-levels-drop-zone");
        this.#myLevelsDropZone.setAttribute("aria-label", "User levels and level file drop zone");

        this.#myLevelsList = document.createElement("ul");
        this.#myLevelsList.classList.add("my-levels-list");

        this.#myLevelsEmpty = document.createElement("div");
        this.#myLevelsEmpty.classList.add("my-levels-empty");
        this.#myLevelsEmpty.setAttribute("role", "status");

        const emptyTitle = document.createElement("p");
        emptyTitle.classList.add("my-levels-empty-title");
        emptyTitle.textContent = "No saved levels";

        const desktopEmptyHint = document.createElement("p");
        desktopEmptyHint.classList.add(
            "my-levels-empty-hint",
            "my-levels-empty-hint-desktop"
        );
        desktopEmptyHint.textContent =
            "Drop a JSON level file here or use the upload button";

        const mobileEmptyHint = document.createElement("p");
        mobileEmptyHint.classList.add(
            "my-levels-empty-hint",
            "my-levels-empty-hint-mobile"
        );
        mobileEmptyHint.textContent =
            "Use the upload button to select a JSON level file";

        this.#myLevelsEmpty.append(
            emptyTitle,
            desktopEmptyHint,
            mobileEmptyHint
        );
        this.#myLevelsDropZone.append(this.#myLevelsList, this.#myLevelsEmpty);
        this.#myLevelsContent.append(header, this.#myLevelsDropZone);

        this.#levelFileInput.addEventListener("change", () => {
            this.#dispatchImportedLevelFiles(this.#levelFileInput.files);
            this.#levelFileInput.value = "";
        });

        this.#myLevelsDropZone.addEventListener("dragenter", (event) => {
            if (!this.#isFileDrag(event)) {
                return;
            }

            event.preventDefault();
            this.#myLevelsDragDepth++;
            this.#myLevelsDropZone.classList.add("is-dragging");
        });

        this.#myLevelsDropZone.addEventListener("dragover", (event) => {
            if (!this.#isFileDrag(event)) {
                return;
            }

            event.preventDefault();
            event.dataTransfer.dropEffect = "copy";
        });

        this.#myLevelsDropZone.addEventListener("dragleave", (event) => {
            if (!this.#isFileDrag(event)) {
                return;
            }

            this.#myLevelsDragDepth = Math.max(0, this.#myLevelsDragDepth - 1);

            if (this.#myLevelsDragDepth === 0) {
                this.#myLevelsDropZone.classList.remove("is-dragging");
            }
        });

        this.#myLevelsDropZone.addEventListener("drop", (event) => {
            if (!this.#isFileDrag(event)) {
                return;
            }

            event.preventDefault();
            this.#myLevelsDragDepth = 0;
            this.#myLevelsDropZone.classList.remove("is-dragging");
            this.#dispatchImportedLevelFiles(event.dataTransfer.files);
        });

        this.setMyLevels();
    }

    #isFileDrag(event) {
        return Array.from(event.dataTransfer?.types ?? []).includes("Files");
    }

    #dispatchImportedLevelFiles(filesList) {
        const actionEvent = new CustomEvent("action", { detail: {
            menuAction: MainMenu.MENU_ACTIONS.ACTION_IMPORT_LEVELS,
            files: filesList ?? []
        }});

        this.element.dispatchEvent(actionEvent);
    }

    #createSettings() {
        const soundOption = document.createElement("label");
        soundOption.classList.add("settings-option");

        const optionCopy = document.createElement("span");
        optionCopy.classList.add("settings-option-copy");

        const optionTitle = document.createElement("span");
        optionTitle.classList.add("settings-option-title");
        optionTitle.textContent = "Sound effects";

        const optionDescription = document.createElement("span");
        optionDescription.classList.add("settings-option-description");
        optionDescription.id = "sound-setting-description";
        optionDescription.textContent =
            "Enable interface and gameplay sounds";

        optionCopy.append(optionTitle, optionDescription);

        const soundCheckbox = document.createElement("input");
        soundCheckbox.classList.add("settings-sound-toggle");
        soundCheckbox.type = "checkbox";
        soundCheckbox.name = "soundEnabled";
        soundCheckbox.setAttribute(
            "aria-describedby",
            optionDescription.id
        );

        const isSoundMuted = localStorage.getItem("enableSounds") === "false";
        soundCheckbox.checked = !isSoundMuted;
        soundCheckbox.onchange = (event) => {
            this.#soundOptionChanged();
        }
        this.#enableSoundsCheckbox = soundCheckbox;

        soundOption.append(optionCopy, soundCheckbox);
        this.#settingsContent.append(soundOption);

    }

    #soundOptionChanged() {
        const enableSounds = this.#enableSoundsCheckbox.checked;

        localStorage.setItem("enableSounds", enableSounds);

        const actionEvent = new CustomEvent("action", { detail: {
            menuAction: MainMenu.MENU_ACTIONS.ACTION_SOUND_OPTION_CHANGED,
            enableSounds: enableSounds
        }});
        this.element.dispatchEvent(actionEvent);
    }

    showView(view) {
        if (!Object.values(MainMenu.VIEWS).includes(view)) {
            view = MainMenu.VIEWS.MAIN;
        }

        if (!this.#preStartContainer.hidden && view !== MainMenu.VIEWS.PREVIEW) {
            const actionEvent = new CustomEvent("action", { detail: {
                menuAction: MainMenu.MENU_ACTIONS.ACTION_DESELECT_LEVEL
            }});
            this.element.dispatchEvent(actionEvent);
        }

        this.#hideAllContainers();

        switch (view) {
        case MainMenu.VIEWS.MAIN:
            this.#mainTitle.hidden = false;
            this.#rollerLogo.activate();
            this.menuItemsContainer.hidden = false;
            break;
        case MainMenu.VIEWS.LEVELS:
            this.#levelsContainer.hidden = false;
            break;
        case MainMenu.VIEWS.MY_LEVELS:
            this.#myLevelsContainer.hidden = false;
            break;
        case MainMenu.VIEWS.PREVIEW:
            this.#preStartContainer.hidden = false;
            break;
        case MainMenu.VIEWS.SETTINGS:
            this.#settingsContainer.hidden = false;
            break;
        }

        this.#currentView = view;

        if (view !== MainMenu.VIEWS.MAIN) {
            requestAnimationFrame(() => {
                this.element
                    .querySelector(".submenu:not([hidden]) .submenu-back")
                    ?.focus();
            });
        }
    }

    #hideAllContainers() {
        this.#mainTitle.hidden = true;
        this.#rollerLogo.deactivate();

        this.menuItemsContainer.hidden = true;
        this.#levelsContainer.hidden = true;
        this.#myLevelsContainer.hidden = true;
        this.#preStartContainer.hidden = true;
        this.#settingsContainer.hidden = true;
    }

    #executeAction(event) {
        switch (event.detail.menuAction) {
        case MainMenu.#MAIN_MENU_ACTIONS.ACTION_LEVELS:
            this.#requestView(MainMenu.VIEWS.LEVELS);
            break;

        case MainMenu.#MAIN_MENU_ACTIONS.ACTION_MY_LEVELS:
            this.#requestView(MainMenu.VIEWS.MY_LEVELS);
            break;

        case MainMenu.#MAIN_MENU_ACTIONS.ACTION_SETTINGS:
            this.#requestView(MainMenu.VIEWS.SETTINGS);
            break;

        case MainMenu.#MAIN_MENU_ACTIONS.ACTION_HELP:
            const actionEvent = new CustomEvent("action", { detail: { 
                menuAction: MainMenu.MENU_ACTIONS.ACTION_DISPLAY_HELP 
            }});

            this.element.dispatchEvent(actionEvent);

            break;
        }
    }

    #requestView(view) {
        const actionEvent = new CustomEvent("action", { detail: {
            menuAction: MainMenu.MENU_ACTIONS.ACTION_NAVIGATE,
            view
        }});

        this.element.dispatchEvent(actionEvent);
    }

    #handleClick(event) {
        const button = event.target.closest("button");

        if (!button) {
            return;
        }

        if (button.classList.contains("submenu-back")) {
            const actionEvent = new CustomEvent("action", { detail: {
                menuAction: MainMenu.MENU_ACTIONS.ACTION_BACK
            }});

            this.element.dispatchEvent(actionEvent);
        }

        else if (button.classList.contains("level-card")) {
            const levelInfo = this.#levelsInfoById.get(button.dataset.levelId);
            this.prepareLevelPreview(levelInfo);

            const actionEvent = new CustomEvent("action", { detail: { 
                menuAction: MainMenu.MENU_ACTIONS.ACTION_SELECT_LEVEL, 
                
                id: button.dataset.levelId,
                source: "system",
                name: levelInfo?.name
            }});

            this.element.dispatchEvent(actionEvent);
        }

        else if (button.classList.contains("my-level-button")) {
            const levelInfo = this.#userLevelsInfoById.get(button.dataset.levelId);
            this.prepareLevelPreview(levelInfo);

            const actionEvent = new CustomEvent("action", { detail: {
                menuAction: MainMenu.MENU_ACTIONS.ACTION_SELECT_LEVEL,
                id: button.dataset.levelId,
                source: "user",
                name: levelInfo?.name
            }});

            this.element.dispatchEvent(actionEvent);
        }

        else if (button.classList.contains("preview-start")) {
            const actionEvent = new CustomEvent("action", { detail: { 
                menuAction: MainMenu.MENU_ACTIONS.ACTION_START_LEVEL 
            }});

            this.element.dispatchEvent(actionEvent);
        }

        else if (button.classList.contains("my-levels-upload")) {
            this.#levelFileInput.click()
        }

        else if (button.classList.contains("my-level-delete")) {
            const actionEvent = new CustomEvent("action", { detail: { 
                menuAction: MainMenu.MENU_ACTIONS.ACTION_DELETE_LEVELS,
                levelsId: [button.dataset.levelId]
            }});

            this.element.dispatchEvent(actionEvent);
        }
    }
}
