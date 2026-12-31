import { cabinet } from "./vendor/hairline-cabinet.js";

const host = document.getElementById("heroFigure");
const read = document.getElementById("figureRead");

if (host) {
  cabinet(host, {
    theme: "dark",
    intensity: 0.6,
    play: true,
    label: "Line drawing of a server rack. Moving the pointer over it pulls blades out of the rack.",
    onRead: text => { if (read && text) read.textContent = text; },
  });
}
