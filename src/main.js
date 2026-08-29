import "./Styles/base.css";
import "./Styles/game.css";
import "./Styles/menus.css";

import { App } from "./App/app";

const appElement = document.querySelector("#app");
const app = new App(appElement);

await app.start();