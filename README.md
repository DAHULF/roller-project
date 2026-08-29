# Roller

Browser game in which the player controls a roller, collects keys and searches for an exit while avoiding obstacles and mines.

## Live demo

[Play Roller](https://dahulf.github.io/roller-project/)

## Gameplay

![Roller, key, mines, and obstacles](./screenshots/gameplay-overview.png)

## About the project

This is a sci-fi browser game. It features built-in levels, and users can also upload their own. The goal of each level is to collect all the keys (if there are any) and reach the exit. Levels may contain obstacles, some of which are dangerous, as well as mines. A level may be larger than the viewport. As the roller approaches the edges of the viewport, the camera automatically moves in the direction of the roller's movement. The project was built with vanilla JavaScript, without frameworks. This is a learning project aimed at reinforcing the skills acquired during my first two months of studying frontend development.

## Features

- Physical movement of the roller involving acceleration, inertia, and energy loss;
- Support for mouse, keyboard, and touchscreen controls;
- Circular and rotated rectangular obstacles (with rounded corners);
- Collision system with physics substeps;
- Camera for levels larger than the viewport;
- Keys and an exit point that is locked until all keys are collected;
- Regular and dangerous obstacles, with collisions against dangerous obstacles resulting in a loss;
- Mines with a warning zone, a timer, and a blast radius;
- Built-in levels;
- Local uploading of user-created levels in JSON format;
- Storing user-created levels in IndexedDB;
- Navigation using the History API;
- Responsive layout;
- Keyboard shortcuts;
- Sound effects;
- Help dialog and settings.

## Screenshots

### Interface

![Main menu](./screenshots/interface.png)

### Mines

![Warning and activated mines](./screenshots/mines.png)

### Built-in level selection (mobile interface)

![Built-in level selection on a mobile screen](./screenshots/originalLevels.png)

### User-created level selection

![User-created level selection](./screenshots/userCreatedLevels.png)

### Level preview

![Level preview](./screenshots/levelPreview.png)

## Controls

| Device | Control | Pause |
| ------ | ------- | ----- |
| Desktop | Mouse / WASD | Escape or Space |
| Touch device | Touch and hold | Double tap |

On desktop devices, press R to restart the level.

## Technology stack

- HTML5;
- CSS3;
- JavaScript with ES modules;
- Browser APIs:
  - DOM API;
  - History API;
  - Pointer Events;
  - IndexedDB;
  - HTMLAudio;
  - `requestAnimationFrame`;
- Vite.

## Architecture

The following simplified class diagram shows the main application components and their structural relationships:

```mermaid
classDiagram
    direction LR

    class App
    class Game
    class GameMap
    class Roller
    class Camera
    class InputController
    class CollisionSystem
    class TriggerSystem
    class LevelsSystem
    class NavigationSystem
    class SoundSystem
    class ErrorNotificationSystem
    class HelpDialog
    class RollerLogo

    class Menu
    class MainMenu
    class PauseMenu
    class WonMenu
    class LostMenu

    class Obstacle
    class ObstacleCircle
    class ObstacleRectangle

    class Trigger
    class Key
    class ExitPoint
    class Mine

    App ..> Game : creates and coordinates
    App ..> InputController : creates
    App ..> LevelsSystem : uses
    App ..> NavigationSystem : uses
    App ..> SoundSystem : uses
    App ..> ErrorNotificationSystem : uses
    App ..> HelpDialog : uses
    App ..> MainMenu : uses
    App ..> PauseMenu : uses
    App ..> WonMenu : uses
    App ..> LostMenu : uses

    Game *-- Roller
    Game *-- GameMap
    Game *-- Camera
    Game *-- CollisionSystem
    Game *-- TriggerSystem
    Game --> InputController : receives input from

    Camera --> GameMap
    Camera --> Roller
    CollisionSystem --> GameMap
    CollisionSystem --> Roller
    TriggerSystem --> GameMap
    TriggerSystem --> Roller

    MainMenu *-- RollerLogo
    RollerLogo --> InputController

    Menu <|-- MainMenu
    Menu <|-- PauseMenu
    Menu <|-- WonMenu
    Menu <|-- LostMenu

    GameMap *-- Obstacle
    GameMap *-- Trigger

    Obstacle <|-- ObstacleCircle
    Obstacle <|-- ObstacleRectangle

    Trigger <|-- Key
    Trigger <|-- ExitPoint
    Trigger <|-- Mine
```

| Module | Responsibility |
|---|---|
| `App` | Application orchestration and interaction between major modules |
| `Game` | Game loop and game state management |
| `GameMap` | Map configuration and its elements |
| `Roller` | Roller's movement and state |
| `InputController` | Mouse, keyboard, and touch input |
| `CollisionSystem` | Collision detection and resolution |
| `TriggerSystem` | Updating and detecting interactions with keys, the exit point, and mines |
| `Camera` | Displaying a large map within the viewport |
| `LevelsSystem` | Managing built-in and user-created levels |
| `NavigationSystem` | Application history and Back/Forward navigation |
| `SoundSystem` | Sound effect playback and lifecycle management |
| `Menu` | Base class for application menus |

## Custom levels

The project allows users to load custom levels in JSON format. The application validates each level configuration, checking for issues such as obstacles overlapping keys or the exit point, and then saves the level to IndexedDB. No backend is used. Saved levels are available only in the current browser. Example levels are located in the `exampleLevels` folder.

## How to run

### Requirements

- Node.js;
- npm.

### Run locally

1. Clone the repository.
2. Open the project directory.
3. Install the dependencies:
   `npm install`
4. Start the development server:
   `npm run dev`
5. Open the address displayed by Vite in the terminal.

### Production preview

1. Build the project:
   `npm run build`
2. Start the local preview:
   `npm run preview`

## What I practiced and learned

- Semantic HTML and accessible interface controls;
- Responsive layouts for desktop and mobile devices;
- Modern CSS: custom properties, pseudo-elements, gradients, animations and media queries;
- DOM creation, manipulation and event handling;
- Event delegation and custom events;
- Object-oriented JavaScript: classes, inheritance, composition, encapsulation and private fields;
- Dividing application code into ES modules;
- Separation of responsibilities between application components;
- Application and game state management;
- Asynchronous JavaScript, Promises and error handling;
- Working with Browser APIs: Pointer Events, History API, IndexedDB, HTMLAudioElement and requestAnimationFrame;
- Loading, storing and validating JSON level configurations;
- Keyboard, mouse and touch input handling;
- Focus management and keyboard navigation;
- Cross-browser and mobile testing;
- Performance debugging on mobile devices;
- Development and production builds using Vite;
- Controlled use of AI-assisted tools with manual review and testing of generated solutions.

## AI-assisted development

For this project, I decided to reinforce another modern development skill: using AI-assisted tools during development. The development process was not entirely delegated to AI. AI served as a mentor, an advisor, and a tool for handling routine tasks within the architectural boundaries I had already established. I gave the AI agent greater creative freedom when working on the application's visual design. When AI-generated JavaScript was used, I first reviewed the proposed approach, asked for explanations, and made the necessary adjustments. Using AI in a controlled and deliberate way was itself one of the learning objectives. For educational purposes, the Navigation System and parts of the Sound System were implemented with AI assistance under continuous review and testing.

## Limitations and future plans

As this is an educational project focused on reinforcing frontend technologies, it does not include a backend. User-created levels are saved only locally. To avoid overcomplicating the project, game-state persistence was intentionally omitted, HTMLAudio was chosen instead of the Web Audio API, and a major feature—the custom level editor—was postponed.

Possible future improvements:
- Level editor;
- New objects and dangers;
- Audio system improvements;
- Prevention of duplicate user-level uploads;
- Volume controls.