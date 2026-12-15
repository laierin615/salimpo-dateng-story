// 由 story.json 產生 index.html（線上版）與 單檔離線版.html（照片、樣式、程式都內嵌）。
// 用法：node build.js
const fs = require("fs");
const path = require("path");
const { buildDocument } = require("./app.js");

const here = __dirname;
const story = JSON.parse(fs.readFileSync(path.join(here, "story.json"), "utf8"));

fs.writeFileSync(path.join(here, "index.html"), buildDocument(story));

const css = fs.readFileSync(path.join(here, "style.css"), "utf8");
const js = fs.readFileSync(path.join(here, "app.js"), "utf8");
if (js.includes("</script")) throw new Error("app.js 不能含有 </script，否則無法內嵌");
const offline = buildDocument(story, { css, js }).replace(/src="(img\/[^"]+\.jpg)"/g, (match, file) =>
  `src="data:image/jpeg;base64,${fs.readFileSync(path.join(here, file)).toString("base64")}"`);
fs.writeFileSync(path.join(here, "單檔離線版.html"), offline);
console.log("index.html", fs.statSync(path.join(here, "index.html")).size, "bytes; 單檔離線版.html", Math.round(offline.length / 1024), "KB");
