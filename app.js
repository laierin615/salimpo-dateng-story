/*
 * 讓山海間的味道流動：把 story.json 的文字排成網頁，並提供「改字」模式。
 *
 * - 網頁所有文字都在 story.json；這支程式依 story.json 排版。
 * - 在 claude.ai 上、有修改權限的人會看到「改字」按鈕：點文字直接改，按「儲存」寫回 story.json。
 * - 「複製給 GitHub」把已儲存的 story.json 複製起來，貼到 GitHub 的同名檔案即可更新公開網址。
 * - 在 GitHub Pages 或直接打開檔案時沒有改字按鈕，只顯示文章。
 * - 同一支檔案也給 build.js（Node）用來產生 index.html。
 */
(function () {
  "use strict";

  const GITHUB_EDIT_URL = "https://github.com/laierin615/salimpo-dateng-story/edit/main/story.json";
  const DRAFT_KEY = "salimpo-story-draft-v2";
  const TEXT_TYPES = new Set(["p", "h2", "h3", "years", "months", "say", "aside"]);

  const HEAD_META = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="robots" content="noindex, nofollow, noimageindex">',
    "<title>讓山海間的味道流動｜寫給八桑安文化健康站</title>",
    '<meta name="claude:search" content="寧埔國小寫給八桑安文化健康站負責人與照服員的長篇報導式網頁，介紹 Salimpo 孩子的野菜計畫從哪裡來、這幾年怎麼發展、2027 年 1 到 6 月要做什麼、長輩在計畫裡的位置，最後邀請站上一起規劃。大照片配圖說，可列印成 A4；在 claude.ai 上可以直接點文字修改並儲存。類似專題報導或合作邀請。">',
    '<link rel="preconnect" href="https://fonts.googleapis.com">',
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
    '<link href="https://fonts.googleapis.com/css2?family=Iansui&family=Noto+Sans+TC:wght@400;500;700&display=swap" rel="stylesheet">',
  ].join("\n");

  /* ---------- 排版 ---------- */

  function escapeText(value) {
    const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(value == null ? "" : value).replace(/[&<>"']/g, (character) => map[character]);
  }

  /** 一段可以改的文字：data-path 指向 story.json 裡的位置。 */
  function editableText(tag, path, value, attributes) {
    const extra = attributes ? " " + attributes : "";
    return `<${tag}${extra} data-path="${path}">${escapeText(value)}</${tag}>`;
  }

  function photo(item) {
    return `<img src="${escapeText(item.img)}" alt="${escapeText(item.alt)}">`;
  }

  function renderTextBlock(block, path) {
    switch (block.type) {
      case "p":
        return editableText("p", path + ".text", block.text, block.big ? 'class="big"' : "");
      case "h2":
        return editableText("h2", path + ".text", block.text);
      case "h3":
        return editableText("h3", path + ".text", block.text);
      case "say":
        return editableText("blockquote", path + ".text", block.text, 'class="say"');
      case "aside":
        return '<div class="aside">' + editableText("p", path + ".text", block.text) +
          "<figure>" + photo(block) + editableText("figcaption", path + ".cap", block.cap) + "</figure></div>";
      case "years":
        return '<ol class="years">' + block.items.map((item, index) => {
          const itemPath = `${path}.items.${index}`;
          return "<li>" + editableText("span", itemPath + ".yr", item.yr, 'class="yr"') +
            "<div>" + editableText("b", itemPath + ".title", item.title) +
            editableText("span", itemPath + ".text", item.text) + "</div></li>";
        }).join("") + "</ol>";
      case "months":
        return '<dl class="months">' + block.items.map((item, index) => {
          const itemPath = `${path}.items.${index}`;
          return "<div>" + editableText("dt", itemPath + ".dt", item.dt) +
            editableText("dd", itemPath + ".dd", item.dd) + "</div>";
        }).join("") + "</dl>";
      default:
        return "";
    }
  }

  function renderBody(story) {
    const output = [];
    let column = [];
    let mainOpen = false;
    const flushColumn = () => {
      if (column.length) {
        output.push('<div class="col">\n' + column.join("\n") + "\n</div>");
        column = [];
      }
    };

    story.blocks.forEach((block, index) => {
      const path = "blocks." + index;
      if (TEXT_TYPES.has(block.type)) {
        column.push(renderTextBlock(block, path));
        return;
      }
      flushColumn();
      switch (block.type) {
        case "header":
          output.push('<header class="top">\n<div class="col">\n' +
            "<h1>" + block.h1.map((line, i) => editableText("span", `${path}.h1.${i}`, line, 'class="nw"')).join("") + "</h1>\n" +
            editableText("p", path + ".sub", block.sub, 'class="sub"') + "\n" +
            editableText("p", path + ".stand", block.stand, 'class="stand"') + "\n" +
            '<p class="by">' + block.by.map((line, i) => editableText("span", `${path}.by.${i}`, line)).join("<br>") + "</p>\n</div>\n" +
            '<figure class="lead">' + photo(block.lead) + editableText("figcaption", path + ".lead.cap", block.lead.cap) + "</figure>\n</header>");
          output.push('<main class="story">');
          mainOpen = true;
          break;
        case "pair":
          output.push('<figure class="wide"><div class="pair">' + block.items.map((item, i) =>
            "<div>" + photo(item) + editableText("figcaption", `${path}.items.${i}.cap`, item.cap) + "</div>").join("") + "</div></figure>");
          break;
        case "books":
          output.push('<figure class="wide"><div class="books">' + block.items.map(photo).join("") + "</div>" +
            editableText("figcaption", path + ".cap", block.cap) + "</figure>");
          break;
        case "single":
          output.push('<figure class="wide single">' + photo(block) + editableText("figcaption", path + ".cap", block.cap) + "</figure>");
          break;
        case "invite":
          output.push('<section class="invite"><div class="col">\n' +
            editableText("h2", path + ".h2", block.h2) + "\n" +
            editableText("p", path + ".intro", block.intro) + "\n" +
            '<ol class="q">' + block.q.map((line, i) => editableText("li", `${path}.q.${i}`, line)).join("") + "</ol>\n" +
            editableText("h3", path + ".h3", block.h3) + "\n" +
            "<ul>" + block.ul.map((line, i) => editableText("li", `${path}.ul.${i}`, line)).join("") + "</ul>\n" +
            editableText("p", path + ".after", block.after) + "\n</div></section>");
          break;
        case "close":
          output.push('<div class="col close">\n' + editableText("p", path + ".text", block.text) + "\n" +
            '<p class="last">' + block.last.map((line, i) => editableText("span", `${path}.last.${i}`, line)).join("<br>") + "</p>\n</div>");
          break;
        case "foot":
          if (mainOpen) {
            output.push("</main>");
            mainOpen = false;
          }
          output.push('<footer class="col foot">' + block.lines.map((line, i) => editableText("p", `${path}.lines.${i}`, line)).join("") + "</footer>");
          break;
        default:
          break;
      }
    });
    flushColumn();
    if (mainOpen) output.push("</main>");
    return output.join("\n");
  }

  /** 整份網頁（給 build.js 產生 index.html，也是存檔的備用方式）。inline 時把 CSS、JS 直接放進去。 */
  function buildDocument(story, inline) {
    const styleTag = inline ? "<style>\n" + inline.css + "\n</style>" : '<link rel="stylesheet" href="style.css">';
    const seed = JSON.stringify(story).replace(/</g, "\\u003c");
    const scriptTag = inline ? "<script>\n" + inline.js + "\n<\/script>" : '<script src="app.js"><\/script>';
    return "<!DOCTYPE html>\n<html lang=\"zh-Hant\">\n<head>\n" + HEAD_META + "\n" + styleTag + "\n</head>\n<body>\n" +
      '<div id="page">\n' + renderBody(story) + "\n</div>\n" +
      '<script type="application/json" id="seed">' + seed + "<\/script>\n" + scriptTag + "\n</body>\n</html>\n";
  }

  /* ---------- 瀏覽器裡：載入最新文字、改字模式 ---------- */

  function copyOf(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function setAtPath(target, path, value) {
    const keys = path.split(".");
    let node = target;
    for (let i = 0; i < keys.length - 1; i += 1) node = node[keys[i]];
    node[keys[keys.length - 1]] = value;
  }

  function isStory(value) {
    return Boolean(value) && Array.isArray(value.blocks);
  }

  function readDraft() {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  }

  function writeDraft(story) {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(story));
    } catch (error) {
      /* 瀏覽器不給暫存也沒關係 */
    }
  }

  function clearDraft() {
    try {
      sessionStorage.removeItem(DRAFT_KEY);
    } catch (error) {
      /* 同上 */
    }
  }

  function init() {
    const page = document.getElementById("page");
    const seedElement = document.getElementById("seed");
    if (!page || !seedElement) return;

    let saved = JSON.parse(seedElement.textContent);
    let working = null;
    let editing = false;

    const paint = (story) => {
      page.innerHTML = renderBody(story);
      if (editing) makeEditable();
    };

    const makeEditable = () => {
      page.querySelectorAll("[data-path]").forEach((element) => {
        element.setAttribute("contenteditable", "plaintext-only");
        if (element.contentEditable !== "plaintext-only") element.setAttribute("contenteditable", "true");
        element.setAttribute("spellcheck", "false");
      });
    };

    // 讀最新的 story.json；比內嵌的新才換上
    const latest = fetch("story.json", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((story) => {
        if (isStory(story) && (story.rev || 0) >= (saved.rev || 0) && JSON.stringify(story) !== JSON.stringify(saved)) {
          saved = story;
          if (!editing) paint(saved);
        }
      })
      .catch(() => { /* 打開本機檔案時讀不到，就用內嵌的文字 */ });

    if (!window.claude || typeof window.claude.use !== "function") return;

    Promise.all([window.claude.use("artifact"), latest])
      .then(([artifact]) => { if (artifact) setupEditor(artifact); })
      .catch(() => { /* 沒有改字功能時只顯示文章 */ });

    function setupEditor(artifact) {
      const bar = document.createElement("div");
      bar.className = "bar";
      bar.setAttribute("role", "region");
      bar.setAttribute("aria-label", "改字工具");
      bar.innerHTML =
        '<button type="button" class="main" data-act="edit">改字</button>' +
        '<button type="button" data-act="copy">複製給 GitHub</button>' +
        '<button type="button" class="main" data-act="save" hidden disabled>儲存</button>' +
        '<button type="button" data-act="cancel" hidden>取消</button>' +
        '<span class="msg" aria-live="polite"></span>';
      document.body.appendChild(bar);

      const button = (name) => bar.querySelector(`[data-act="${name}"]`);
      const message = bar.querySelector(".msg");
      let dirty = false;
      let cancelArmed = false;

      const say = (text) => {
        message.textContent = text;
      };

      const showMode = () => {
        button("edit").hidden = editing;
        button("copy").hidden = editing;
        button("save").hidden = !editing;
        button("cancel").hidden = !editing;
        button("save").disabled = !dirty;
        button("cancel").textContent = "取消";
        cancelArmed = false;
      };

      const enterEdit = (startFrom) => {
        working = copyOf(startFrom || saved);
        editing = true;
        dirty = Boolean(startFrom);
        document.documentElement.classList.add("editing");
        paint(working);
        showMode();
        say(startFrom ? "已帶回上次沒存成的修改。確認後按「儲存」，不要的話按「取消」。" : "點虛線框裡的文字就能改。改好按「儲存」。");
      };

      const leaveEdit = () => {
        editing = false;
        dirty = false;
        working = null;
        document.documentElement.classList.remove("editing");
        paint(saved);
        showMode();
      };

      const readOnly = () => {
        leaveEdit();
        bar.querySelectorAll("button").forEach((element) => { element.hidden = true; });
        say("這個畫面只能看，不能修改。");
      };

      const publishFiles = (story) => artifact.publish({
        "story.json": { content: JSON.stringify(story, null, 2) + "\n", contentType: "application/json" },
      });

      const save = (retried) => {
        const next = copyOf(working);
        next.rev = (saved.rev || 0) + 1;
        writeDraft(next);
        button("save").disabled = true;
        button("cancel").disabled = true;
        say("儲存中…");
        publishFiles(next)
          .then(() => {
            saved = next;
            clearDraft();
            button("cancel").disabled = false;
            leaveEdit();
            say("已儲存。要讓 GitHub 上的網址也更新，按「複製給 GitHub」。");
          })
          .catch((error) => {
            const code = error && error.code;
            button("cancel").disabled = false;
            if (code === "conflict") {
              say("這頁剛在別處更新過，正在重新載入；你的修改已暫存，載入後會帶回來。");
            } else if (code === "not_writer" || code === "not_granted" || code === "consent_required") {
              readOnly();
            } else if (code === "capability_disabled" || code === "capability_removed") {
              say("儲存中…");
              artifact.publish(buildDocument(next)).catch(() => {
                button("save").disabled = false;
                say("這裡沒辦法存檔。改好的字還在畫面上，可以先複製起來，再請 Claude 幫忙。");
              });
            } else if (code === "rate_limited") {
              button("save").disabled = false;
              say("存得太快了，請過幾秒再按一次「儲存」。");
            } else if (code === "upstream_error" && !retried) {
              setTimeout(() => save(true), 1200 + Math.random() * 1200);
            } else {
              button("save").disabled = false;
              say("沒有存成功（" + (code || "未知原因") + "），改好的字還在畫面上，請再按一次「儲存」。");
            }
          });
      };

      const copyForGithub = () => {
        const json = JSON.stringify(saved, null, 2) + "\n";
        const showLink = (lead) => {
          message.textContent = lead;
          const link = document.createElement("a");
          link.href = GITHUB_EDIT_URL;
          link.target = "_blank";
          link.rel = "noopener";
          link.textContent = "打開 GitHub 的 story.json";
          message.append(" ", link, "，全選後貼上，按 Commit changes。約一分鐘後網址會更新。");
        };
        const fallback = () => {
          let area = bar.querySelector("textarea");
          if (!area) {
            area = document.createElement("textarea");
            area.setAttribute("aria-label", "story.json 內容");
            area.readOnly = true;
            bar.appendChild(area);
          }
          area.value = json;
          area.focus();
          area.select();
          showLink("瀏覽器不讓我直接複製，請在下面的框裡按 Cmd+C 複製。然後");
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(json).then(() => showLink("已複製。"), fallback);
        } else {
          fallback();
        }
      };

      bar.addEventListener("click", (event) => {
        const target = event.target.closest("button");
        if (!target) return;
        const action = target.dataset.act;
        if (action === "edit") enterEdit(null);
        if (action === "save" && dirty) save(false);
        if (action === "copy") copyForGithub();
        if (action === "cancel") {
          if (dirty && !cancelArmed) {
            cancelArmed = true;
            target.textContent = "確定不存？";
            say("再按一次就放棄這次的修改。");
            return;
          }
          clearDraft();
          leaveEdit();
          say("");
        }
      });

      page.addEventListener("input", (event) => {
        if (!editing) return;
        const element = event.target.closest("[data-path]");
        if (!element) return;
        setAtPath(working, element.dataset.path, element.textContent.replace(/\s*\n\s*/g, " "));
        dirty = true;
        button("save").disabled = false;
        if (cancelArmed) showMode();
        say("還沒儲存。");
      });

      page.addEventListener("keydown", (event) => {
        if (editing && event.key === "Enter" && event.target.closest("[data-path]")) event.preventDefault();
      });

      page.addEventListener("paste", (event) => {
        if (!editing || !event.target.closest("[data-path]")) return;
        event.preventDefault();
        const text = (event.clipboardData && event.clipboardData.getData("text/plain")) || "";
        document.execCommand("insertText", false, text.replace(/\s*\n\s*/g, " "));
      });

      window.addEventListener("beforeunload", (event) => {
        if (editing && dirty) {
          writeDraft(working);
          event.preventDefault();
        }
      });

      // 上次存檔被打斷時留下的修改：版面（段落數與種類）沒變才帶回
      const draft = readDraft();
      const sameLayout = (a, b) => a.blocks.length === b.blocks.length &&
        a.blocks.every((block, i) => block.type === b.blocks[i].type);
      if (isStory(draft) && sameLayout(draft, saved) && JSON.stringify(draft.blocks) !== JSON.stringify(saved.blocks)) {
        enterEdit(draft);
      } else {
        clearDraft();
      }
    }
  }

  const api = { renderBody, buildDocument, escapeText };
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    init();
  }
})();
