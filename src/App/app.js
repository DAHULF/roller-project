import { Game } from './Game/game';
import { InputController } from "./AppSystems/inputController";

import { LevelsSystem } from "./Levels/levelsSystem";
import { LevelsSystemError } from "./Levels/levelsSystemError";
import { ErrorNotificationSystem } from "./AppSystems/errorNotificationSystem";
import { NavigationSystem } from "./AppSystems/navigationSystem";

import { Menu } from "./Menus/menu";
import { MainMenu } from "./Menus/mainMenu";
import { PauseMenu } from './Menus/pauseMenu';
import { WonMenu } from "./Menus/wonMenu";
import { LostMenu } from "./Menus/lostMenu";
import { HelpDialog } from "./Menus/helpDialog";

import { SoundSystem } from "./Sound/soundSystem.js";

export class App {
  #app = null;

  constructor(app) {
    if (!(app instanceof HTMLElement)) {
      throw new TypeError("App root must be an HTMLElement.");
    }

    this.#app = app;
  }

  async start() {
    const app = this.#app;

    const NAVIGATION_SCREENS = Object.freeze({
      MENU: "menu",
      HELP: "help"
    });

    const HELP_CONTEXTS = Object.freeze({
      MANUAL: "manual"
    });

    const navigationSystem = new NavigationSystem("roller");

    let selectedLevelInfo = null;
    let levelSelectionId = 0;
    let restoreHistoryAfterGameBack = false;
    let restoreHistoryAfterHelpBack = false;
    let beforeGameHelpOpen = false;
    let autopaused = false;

    // Sound init
    const soundSystem = new SoundSystem();

    // Input init
    const inputController = new InputController();

    // Game init
    const game = new Game(
      inputController,
      () => displayMenu(wonMenu),
      () => displayMenu(lostMenu)
    );
    app.appendChild(game.element);

    const gameSoundsByAction = new Map([
      [Game.ACTIONS.KEY_COLLECTED, SoundSystem.SOUNDS.KEY_PICKUP],
      [Game.ACTIONS.ESCAPE_STARTED, SoundSystem.SOUNDS.ESCAPE],
      [Game.ACTIONS.ROLLER_DESTROYED, SoundSystem.SOUNDS.ROLLER_DESTROYED],
      [Game.ACTIONS.VICTORY, SoundSystem.SOUNDS.VICTORY],
      [Game.ACTIONS.DEFEAT, SoundSystem.SOUNDS.DEFEAT],
      [Game.ACTIONS.MINE_ACTIVATED, SoundSystem.SOUNDS.MINE_ACTIVATED],
      [Game.ACTIONS.MINE_COUNTDOWN, SoundSystem.SOUNDS.MINE_COUNTDOWN],
      [Game.ACTIONS.MINE_EXPLODED, SoundSystem.SOUNDS.MINE_EXPLOSION]
    ]);

    game.element.addEventListener(Game.EVENTS.ACTION, (event) => {
      const soundId = gameSoundsByAction.get(event.detail.action);

      if (soundId) {
        soundSystem.playSound(soundId);
      }
    });

    document.addEventListener("click", (event) => {
      if (event.target instanceof Element && event.target.closest("button")) {
        soundSystem.playSound(SoundSystem.SOUNDS.UI_BUTTON);
      }
    });

    // Errors notificator init
    const errorNotificationSystem = new ErrorNotificationSystem();
    app.appendChild(errorNotificationSystem.element);

    function handleError(error) {
      if (error instanceof LevelsSystemError) {
        console.error("Levels system error cause:", error.cause);
        errorNotificationSystem.displayError(error);
      } else {
        throw error;
      }
    }

    // Level system init
    const levelsSystem = new LevelsSystem();

    try {
      await levelsSystem.init();
    } catch(error) {
      handleError(error);
    }

    // Menus init
    const menusContainer = document.createElement("div");
    menusContainer.classList.add("menus-container");
    menusContainer.hidden = true;

    const mainMenu = new MainMenu(inputController);
    mainMenu.setLevels(levelsSystem.getSystemLevelsInfo());
    mainMenu.setMyLevels(levelsSystem.getUserLevelsInfo());
    menusContainer.appendChild(mainMenu.element);
    soundSystem.muted = !mainMenu.enableSounds;

    mainMenu.element.addEventListener("action", (event) => {
      switch (event.detail.menuAction) {
      case MainMenu.MENU_ACTIONS.ACTION_SELECT_LEVEL:
        void openLevelPreview({
          id: event.detail.id,
          source: event.detail.source,
          name: event.detail.name
        });
        break;

      case MainMenu.MENU_ACTIONS.ACTION_NAVIGATE:
        navigateToMenuView(event.detail.view);
        break;

      case MainMenu.MENU_ACTIONS.ACTION_BACK:
        navigationSystem.back();
        break;

      case MainMenu.MENU_ACTIONS.ACTION_DESELECT_LEVEL:
        deselectLevel();
        break;

      case MainMenu.MENU_ACTIONS.ACTION_START_LEVEL:
        requestGameStart();
        break;

      case MainMenu.MENU_ACTIONS.ACTION_IMPORT_LEVELS:
        importLevels(event.detail.files);
        break;

      case MainMenu.MENU_ACTIONS.ACTION_DELETE_LEVELS:
        deleteLevels(event.detail.levelsId);
        break;

      case MainMenu.MENU_ACTIONS.ACTION_SOUND_OPTION_CHANGED:
        soundSystem.muted = !event.detail.enableSounds;
        break;

      case MainMenu.MENU_ACTIONS.ACTION_DISPLAY_HELP:
        openHelpDialog(HELP_CONTEXTS.MANUAL);
        break;
      }
    });

    async function openLevelPreview(levelInfo) {
      const levelSelected = await selectLevel(levelInfo);

      if (!levelSelected) {
        return;
      }

      navigationSystem.navigate(
        createMenuState(MainMenu.VIEWS.PREVIEW, {
          levelId: levelInfo.id,
          levelSource: levelInfo.source,
          levelName: levelInfo.name
        }),
        "#menu/preview"
      );
    }

    async function selectLevel(levelInfo) {
      const currentSelectionId = ++levelSelectionId;

      try {
        const levelConfiguration = await levelsSystem.getLevelConfiguration(levelInfo);

        if (currentSelectionId !== levelSelectionId) {
          return false;
        }

        game.setGameMap(levelConfiguration);
        mainMenu.setLevelPreviewMap(game.element.querySelector(".map"));
        selectedLevelInfo = { ...levelInfo };
        return true;
      } catch(error) {
        handleError(error);
        return false;
      }
    }

    function deselectLevel() {
      levelSelectionId++;
      selectedLevelInfo = null;
      game.removeGameMap();
    }

    function requestGameStart() {
      if (helpDialog.alwaysShow) {
        displayBeforeGameHelp();
      } else {
        startGame();
      }
    }

    function displayBeforeGameHelp() {
      beforeGameHelpOpen = true;
      hideMenu();

      helpDialog.onClose = () => {
        beforeGameHelpOpen = false;
        startGame();
      };

      helpDialog.display();
    }

    function startGame() {
      hideMenu();
      game.startGame();
    }

    async function importLevels(files) {
      try {
        await levelsSystem.uploadLevels(files);
        mainMenu.setMyLevels(levelsSystem.getUserLevelsInfo());
      } catch(error) {
        handleError(error);
      }
    }

    async function deleteLevels(levelsId) {
      try {
        await levelsSystem.deleteUserLevels(levelsId);
        mainMenu.setMyLevels(levelsSystem.getUserLevelsInfo());
      } catch(error) {
        handleError(error);
      }
    }

    const pauseMenu = new PauseMenu();
    menusContainer.appendChild(pauseMenu.element);

    pauseMenu.element.addEventListener("action", (event) => {
      switch (event.detail.menuAction) {
      case PauseMenu.MENU_ACTIONS.ACTION_RESUME:
        game.resume();
        hideMenu();
        break;
      case PauseMenu.MENU_ACTIONS.ACTION_RESTART:
        game.restart();
        hideMenu();
        break;
      case PauseMenu.MENU_ACTIONS.ACTION_BACK_TO_MAIN_MENU:
        leaveGameToPreview();
        break;
      }
    });

    const wonMenu = new WonMenu();
    menusContainer.appendChild(wonMenu.element);

    wonMenu.element.addEventListener("action", (event) => {
      switch (event.detail.menuAction) {
      case WonMenu.MENU_ACTIONS.ACTION_RESTART:
        game.restart();
        hideMenu();
        break;
      case WonMenu.MENU_ACTIONS.ACTION_BACK_TO_MAIN_MENU:
        leaveGameToPreview();
        break;
      }
    });

    const lostMenu = new LostMenu();
    menusContainer.appendChild(lostMenu.element);

    lostMenu.element.addEventListener("action", (event) => {
      switch (event.detail.menuAction) {
      case LostMenu.MENU_ACTIONS.ACTION_RESTART:
        game.restart();
        hideMenu();
        break;
      case LostMenu.MENU_ACTIONS.ACTION_BACK_TO_MAIN_MENU:
        leaveGameToPreview();
        break;
      }
    });

    app.appendChild(menusContainer);

    function displayMenu(menu) {
      hideMenu();

      if (menu instanceof Menu) {
        menusContainer.hidden = false;
        menu.element.hidden = false;
      }
    }

    function hideMenu() {
      mainMenu.element.hidden = true;
      pauseMenu.element.hidden = true;
      wonMenu.element.hidden = true;
      lostMenu.element.hidden = true;

      menusContainer.hidden = true;
    }

    const helpDialog = new HelpDialog();
    app.appendChild(helpDialog.element);

    function createMenuState(view, details = {}) {
      return {
        screen: NAVIGATION_SCREENS.MENU,
        view,
        ...details
      };
    }

    function createHelpState(context) {
      return {
        screen: NAVIGATION_SCREENS.HELP,
        context,
        returnState: navigationSystem.currentState
      };
    }

    function openHelpDialog(context) {
      navigationSystem.navigate(
        createHelpState(context),
        `#help/${context}`
      );
    }

    function navigateToMenuView(view) {
      const currentState = navigationSystem.currentState;

      if (
        currentState?.screen === NAVIGATION_SCREENS.MENU &&
        currentState.view === view
      ) {
        return;
      }

      navigationSystem.navigate(
        createMenuState(view),
        `#menu/${view}`
      );
    }

    navigationSystem.addEventListener(
      NavigationSystem.EVENTS.CHANGE,
      (event) => {
        if (
          restoreHistoryAfterHelpBack &&
          event.detail.source === "pop"
        ) {
          restoreHistoryAfterHelpBack = false;
          beforeGameHelpOpen = false;
          helpDialog.hide();

          void applyNavigationState(event.detail.state, null);
          return;
        }

        if (
          restoreHistoryAfterGameBack &&
          event.detail.source === "pop"
        ) {
          restoreHistoryAfterGameBack = false;
          handleGameBack();
          return;
        }

        if (
          event.detail.source === "pop" &&
          beforeGameHelpOpen
        ) {
          restoreHistoryAfterHelpBack = true;
          navigationSystem.forward();
          return;
        }

        if (
          event.detail.source === "pop" &&
          isGameNavigationActive()
        ) {
          restoreHistoryAfterGameBack = true;
          navigationSystem.forward();
          return;
        }

        void applyNavigationState(
          event.detail.state,
          event.detail.previousState
        );
      }
    );

    async function applyNavigationState(state, previousState) {
      if (state.screen !== NAVIGATION_SCREENS.HELP) {
        helpDialog.hide();
      }

      switch (state.screen) {
      case NAVIGATION_SCREENS.MENU:
        await applyMenuState(state, previousState);
        break;

      case NAVIGATION_SCREENS.HELP:
        await applyHelpState(state);
        break;
      }
    }

    async function applyMenuState(state, previousState) {
      autopaused = false;

      displayMenu(mainMenu);

      const view = Object.values(MainMenu.VIEWS).includes(state.view)
        ? state.view
        : MainMenu.VIEWS.MAIN;

      if (view === MainMenu.VIEWS.PREVIEW) {
        const levelInfo = {
          id: state.levelId,
          source: state.levelSource,
          name: state.levelName
        };

        const selectedLevelMatches =
          selectedLevelInfo !== null &&
          String(selectedLevelInfo.id) === String(levelInfo.id) &&
          selectedLevelInfo.source === levelInfo.source;

        if (!selectedLevelMatches) {
          mainMenu.prepareLevelPreview(levelInfo);
          const levelSelected = await selectLevel(levelInfo);

          if (!levelSelected) {
            mainMenu.showView(
              levelInfo.source === "user"
                ? MainMenu.VIEWS.MY_LEVELS
                : MainMenu.VIEWS.LEVELS
            );
            return;
          }
        }
      }

      mainMenu.showView(view);
    }

    async function applyHelpState(state) {
      if (state.returnState?.screen === NAVIGATION_SCREENS.MENU) {
        await applyMenuState(state.returnState, null);
      }

      helpDialog.onClose = () => {
        navigationSystem.back();
      };

      helpDialog.display();
    }

    function isGameNavigationActive() {
      return [
        Game.GAME_STATES.GAME_RUNNING,
        Game.GAME_STATES.GAME_PAUSED,
        Game.GAME_STATES.GAME_ESCAPING,
        Game.GAME_STATES.GAME_DYING,
        Game.GAME_STATES.GAME_WON,
        Game.GAME_STATES.GAME_LOST
      ].includes(game.gameState);
    }

    function handleGameBack() {
      if (game.gameState === Game.GAME_STATES.GAME_RUNNING) {
        game.pause();
        displayMenu(pauseMenu);
      } else {
        leaveGameToPreview();
      }
    }

    function leaveGameToPreview() {
      autopaused = false;
      game.stopGame();
      helpDialog.hide();
      displayMenu(mainMenu);
      mainMenu.showView(MainMenu.VIEWS.PREVIEW);
    }

    const initialNavigationState = navigationSystem.currentState;

    if (
      initialNavigationState?.screen === NAVIGATION_SCREENS.MENU ||
      initialNavigationState?.screen === NAVIGATION_SCREENS.HELP
    ) {
      await applyNavigationState(initialNavigationState, null);
    } else {
      navigationSystem.replace(
        createMenuState(MainMenu.VIEWS.MAIN),
        "#menu/main"
      );
    }

    // Event listeners
    function toggleGamePause() {
      if (game.gameState === Game.GAME_STATES.GAME_RUNNING) {
        game.pause();
        displayMenu(pauseMenu);
      } else if (game.gameState === Game.GAME_STATES.GAME_PAUSED) {
        game.resume();
        hideMenu();
      }
    }

    const DOUBLE_TAP_MAX_DELAY = 320;
    const TAP_MAX_DURATION = 250;
    const TAP_MAX_DISTANCE = 18;
    const DOUBLE_TAP_MAX_DISTANCE = 40;

    let touchTapStart = null;
    let previousTouchTap = null;

    game.element.addEventListener("pointerdown", (event) => {
      if (
        event.pointerType !== "touch" ||
        !event.isPrimary ||
        game.gameState !== Game.GAME_STATES.GAME_RUNNING
      ) {
        touchTapStart = null;
        previousTouchTap = null;
        return;
      }

      touchTapStart = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        startedAt: event.timeStamp,
        moved: false
      };
    });

    game.element.addEventListener("pointermove", (event) => {
      if (event.pointerId !== touchTapStart?.pointerId) {
        return;
      }

      const distanceFromStart = Math.hypot(
        event.clientX - touchTapStart.x,
        event.clientY - touchTapStart.y
      );

      if (distanceFromStart > TAP_MAX_DISTANCE) {
        touchTapStart.moved = true;
        previousTouchTap = null;
      }
    });

    game.element.addEventListener("pointerup", (event) => {
      if (event.pointerId !== touchTapStart?.pointerId) {
        return;
      }

      const completedTap = touchTapStart;
      touchTapStart = null;

      const tapDuration = event.timeStamp - completedTap.startedAt;

      if (
        completedTap.moved ||
        tapDuration > TAP_MAX_DURATION ||
        game.gameState !== Game.GAME_STATES.GAME_RUNNING
      ) {
        previousTouchTap = null;
        return;
      }

      const currentTap = {
        x: event.clientX,
        y: event.clientY,
        completedAt: event.timeStamp
      };

      const isDoubleTap = previousTouchTap !== null &&
        currentTap.completedAt - previousTouchTap.completedAt <=
          DOUBLE_TAP_MAX_DELAY &&
        Math.hypot(
          currentTap.x - previousTouchTap.x,
          currentTap.y - previousTouchTap.y
        ) <= DOUBLE_TAP_MAX_DISTANCE;

      if (isDoubleTap) {
        previousTouchTap = null;
        setTimeout(() => toggleGamePause(), 50);
        return;
      }

      previousTouchTap = currentTap;
    });

    game.element.addEventListener("pointercancel", (event) => {
      if (event.pointerId === touchTapStart?.pointerId) {
        touchTapStart = null;
        previousTouchTap = null;
      }
    });

    window.addEventListener("keydown", (event) => {
      if (errorNotificationSystem.isDisplayed) {
        if (event.key === "Escape") {
          event.preventDefault();
          errorNotificationSystem.hideError();
        }

        return;
      }

      const restartLevel = (event.code === "KeyR")
                        && !event.ctrlKey
                        && !event.altKey
                        && !event.metaKey
                        && !event.repeat
                        && ((game.gameState === Game.GAME_STATES.GAME_RUNNING)
                          || (game.gameState === Game.GAME_STATES.GAME_PAUSED));

      if (restartLevel) {
        event.preventDefault();
        game.restart();
        hideMenu();
        return;
      }

      const togglePause = ((event.key === "Escape") 
                        || (event.key === " " && document.activeElement === document.body))
                      && ((game.gameState === Game.GAME_STATES.GAME_RUNNING)
                        || (game.gameState === Game.GAME_STATES.GAME_PAUSED));

      if (togglePause) {
        event.preventDefault();
        toggleGamePause();
      }
    });

    window.addEventListener("blur", () => {
      if (game.gameState === Game.GAME_STATES.GAME_RUNNING) {
        game.pause();
        displayMenu(pauseMenu);
        autopaused = true;
      }
    });

    window.addEventListener("focus", () => {
      if (game.gameState === Game.GAME_STATES.GAME_PAUSED && autopaused) {
        game.resume();
        hideMenu();
        autopaused = false;
      }
    });
  }
}
