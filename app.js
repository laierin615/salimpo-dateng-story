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
    '<meta name="claude:search" content="寧埔國小寫給八桑安文化健康站負責人與照服員的長篇報導式網頁，介紹 Salimpo 孩子的野菜計畫從哪裡來、這幾年怎麼發展、2027 年 1 到 6 月要做什麼，以及一起走的夥伴。大照片配圖說，可列印成 A4。在 claude.ai 上可以直接點文字修改並儲存。類似專題報導或合作邀請。">',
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

  /* 環島路線動畫：沿用 12/10「餐廳合作邀請」網頁的臺灣地圖。葉子沿路線走；城市、餐廳、洽談狀態都在 story.json 的 route。 */
  const ROUTE_MAP = '<svg viewBox="0 0 368 680" aria-hidden="true"><path d="M-399.9 254.3q14 -6 28 0M-38.5 -91.2q14 -6 28 0M598.1 221.4q14 -6 28 0M-236.9 197.1q14 -6 28 0M282.2 581q14 -6 28 0M43.9 -57.2q14 -6 28 0M-386.5 36.1q14 -6 28 0M268.2 483.3q14 -6 28 0M-384.3 200.4q14 -6 28 0M628.9 319q14 -6 28 0M-287.6 395.1q14 -6 28 0M712.5 145.6q14 -6 28 0M645.6 -113.9q14 -6 28 0M432.2 564.9q14 -6 28 0M701.1 116.7q14 -6 28 0M-206.6 557.6q14 -6 28 0M699.7 499.3q14 -6 28 0M759.8 558.5q14 -6 28 0M100.5 89.3q14 -6 28 0M704.2 585.2q14 -6 28 0M8 621.8q14 -6 28 0M-398.5 442.9q14 -6 28 0M703.4 342.8q14 -6 28 0M387.9 308.1q14 -6 28 0M589.6 243q14 -6 28 0M676 728.3q14 -6 28 0M-344.4 -85.3q14 -6 28 0M559.6 -36.3q14 -6 28 0M-277.1 196q14 -6 28 0M-197.5 362.8q14 -6 28 0M238.8 665.5q14 -6 28 0M-285.8 712.4q14 -6 28 0M753.1 535.9q14 -6 28 0M716.5 359.6q14 -6 28 0M656 -3.5q14 -6 28 0M-215.2 697q14 -6 28 0M401.5 117.9q14 -6 28 0M558.7 182.7q14 -6 28 0M619.6 285.6q14 -6 28 0M-283.5 556.4q14 -6 28 0M613.1 95.7q14 -6 28 0M478.6 162.6q14 -6 28 0M599.7 243.8q14 -6 28 0M-399 -112.4q14 -6 28 0M-361.7 349.2q14 -6 28 0M-32.4 419.6q14 -6 28 0M748.2 293.9q14 -6 28 0M478 18.5q14 -6 28 0M358.3 295.5q14 -6 28 0M-117 97.9q14 -6 28 0M-263.6 411.5q14 -6 28 0M547 296.9q14 -6 28 0M497.1 191.3q14 -6 28 0M-279 362q14 -6 28 0M48.2 39.7q14 -6 28 0M193.6 662.9q14 -6 28 0M56.8 10.9q14 -6 28 0M572.1 587.1q14 -6 28 0M442.5 77q14 -6 28 0M-72.4 72.7q14 -6 28 0M-37.9 659.8q14 -6 28 0M402.1 353.5q14 -6 28 0M-383.9 544.4q14 -6 28 0M506.8 -113.9q14 -6 28 0M509 288.1q14 -6 28 0" class="wave"/><path d="M349.2 70.2L334 89L330.7 104.2L333.4 120.2L332.7 131.2L334.7 135.4L339.3 138.4L344.6 139L344.6 140.4L337.3 142L340 149.8L339.3 153.8L334.7 158L337.3 163.6L330.7 167.8L326.1 173.4L326.1 180.6L322.3 193.4L324.8 198.2L310.9 213.6L310.9 216L304.3 221.4L300.5 234L294.4 244.8L298.4 256.8L294.4 266L281.9 321.4L278.7 328.2L268 391.4L258.1 409.2L256.3 430.8L253 438L247 443.4L237.8 468.4L229.9 480.4L218 491.2L218 499.8L216 504.2L209.4 511.6L188.3 528.4L183.8 540L173.9 554.8L169.1 575L161.2 590.8L161.2 649L157.9 658.2L153.3 662.4L154.1 679L150.8 674.4L140.9 668.2L134.8 666.8L133.6 673L128.2 670.2L129 663.8L124.9 657L124.9 644.2L127.7 637.6L113.8 601L104.6 585.2L94.7 578.8L94 575L73.5 562.6L69.6 563.2L61 556.2L52.4 544L61 554.8L60.3 549.6L57.7 544.6L45.3 531.4L43.8 528L46.5 522L36.6 501.4L37.2 492L32.1 483.2L30 469.4L26 464L29.3 461.6L31.3 457.2L30.6 453.8L26 453.2L23.4 458.6L20.7 458.6L19.4 450.4L16.9 449L15.6 450.4L12.3 453.2L9.5 448.8L10.8 444.6L17.4 442.6L18.1 440.6L10.8 438L10.8 436.6L16.1 436.6L10.8 429.8L11.5 427.2L16.1 423.8L14.1 418.6L20.2 402.8L22.7 401.2L20.2 399.4L21.4 396.4L27.3 395.8L26.7 393.4L22.2 394L22.2 391.6L24 388L30 387.6L24.7 374.8L26 370.8L24 369.6L28.8 361.6L22.7 362L22.7 355.8L26 352.4L26 332.6L31.3 320L34.6 305.2L45.3 291.4L47.1 284.2L53.7 277.6L62.3 255.6L75.5 240.6L77.5 229.6L90 214L94 200.8L104.6 178.8L119.1 163.4L127.7 140.4L133.6 137.4L136.1 132.2L142.7 126.8L151.3 126.8L150.8 122.8L157.4 112.6L159.9 111.4L166.5 96.4L165.2 92.8L169.8 83L174.4 79L176.4 71.8L188.9 54.2L194.2 49.8L206.8 45.8L215.3 40L243.7 34L252.3 28.2L258.9 29L262.2 33.6L264.2 32.6L262.2 29L255.6 23.6L262.9 11.8L274.6 4.2L281.9 2.6L289.8 3.2L302.5 20.4L308.3 19.8L307 24.2L312.4 28.6L349.2 38.8L347.9 46.8L351.9 55.6L360.4 55.6L367.7 59.6L349.2 70.2ZM286.5 651L291.1 655.4L291.1 657L287.3 658.4L281.9 656.4L274.6 650.4L275.4 646.6L273.3 643.6L287.3 643.6L286 647.2L286.5 651ZM267.5 528L266.7 524.8L274.1 524.4L275.4 526L274.1 531.2L274.1 533.2L271.3 532.8L269.5 531.8L267.5 528ZM4.2 369.6L21.4 350.4L22.7 349.8L16.9 360.2L11.5 365.6L3.7 372.4L1.6 373.4L4.2 369.6Z" transform="translate(7 10)" fill="#0a3550" fill-opacity=".5"/><path d="M349.2 70.2L334 89L330.7 104.2L333.4 120.2L332.7 131.2L334.7 135.4L339.3 138.4L344.6 139L344.6 140.4L337.3 142L340 149.8L339.3 153.8L334.7 158L337.3 163.6L330.7 167.8L326.1 173.4L326.1 180.6L322.3 193.4L324.8 198.2L310.9 213.6L310.9 216L304.3 221.4L300.5 234L294.4 244.8L298.4 256.8L294.4 266L281.9 321.4L278.7 328.2L268 391.4L258.1 409.2L256.3 430.8L253 438L247 443.4L237.8 468.4L229.9 480.4L218 491.2L218 499.8L216 504.2L209.4 511.6L188.3 528.4L183.8 540L173.9 554.8L169.1 575L161.2 590.8L161.2 649L157.9 658.2L153.3 662.4L154.1 679L150.8 674.4L140.9 668.2L134.8 666.8L133.6 673L128.2 670.2L129 663.8L124.9 657L124.9 644.2L127.7 637.6L113.8 601L104.6 585.2L94.7 578.8L94 575L73.5 562.6L69.6 563.2L61 556.2L52.4 544L61 554.8L60.3 549.6L57.7 544.6L45.3 531.4L43.8 528L46.5 522L36.6 501.4L37.2 492L32.1 483.2L30 469.4L26 464L29.3 461.6L31.3 457.2L30.6 453.8L26 453.2L23.4 458.6L20.7 458.6L19.4 450.4L16.9 449L15.6 450.4L12.3 453.2L9.5 448.8L10.8 444.6L17.4 442.6L18.1 440.6L10.8 438L10.8 436.6L16.1 436.6L10.8 429.8L11.5 427.2L16.1 423.8L14.1 418.6L20.2 402.8L22.7 401.2L20.2 399.4L21.4 396.4L27.3 395.8L26.7 393.4L22.2 394L22.2 391.6L24 388L30 387.6L24.7 374.8L26 370.8L24 369.6L28.8 361.6L22.7 362L22.7 355.8L26 352.4L26 332.6L31.3 320L34.6 305.2L45.3 291.4L47.1 284.2L53.7 277.6L62.3 255.6L75.5 240.6L77.5 229.6L90 214L94 200.8L104.6 178.8L119.1 163.4L127.7 140.4L133.6 137.4L136.1 132.2L142.7 126.8L151.3 126.8L150.8 122.8L157.4 112.6L159.9 111.4L166.5 96.4L165.2 92.8L169.8 83L174.4 79L176.4 71.8L188.9 54.2L194.2 49.8L206.8 45.8L215.3 40L243.7 34L252.3 28.2L258.9 29L262.2 33.6L264.2 32.6L262.2 29L255.6 23.6L262.9 11.8L274.6 4.2L281.9 2.6L289.8 3.2L302.5 20.4L308.3 19.8L307 24.2L312.4 28.6L349.2 38.8L347.9 46.8L351.9 55.6L360.4 55.6L367.7 59.6L349.2 70.2ZM286.5 651L291.1 655.4L291.1 657L287.3 658.4L281.9 656.4L274.6 650.4L275.4 646.6L273.3 643.6L287.3 643.6L286 647.2L286.5 651ZM267.5 528L266.7 524.8L274.1 524.4L275.4 526L274.1 531.2L274.1 533.2L271.3 532.8L269.5 531.8L267.5 528ZM4.2 369.6L21.4 350.4L22.7 349.8L16.9 360.2L11.5 365.6L3.7 372.4L1.6 373.4L4.2 369.6Z" class="land"/><path d="M296.8 104 C289.5 117.3 265.6 155.3 252.8 184 C240 212.7 230.8 245 219.8 276 C208.9 307 196.6 338.7 186.9 370 C177.1 401.3 167.9 433 161.2 464 C154.5 495 149.9 530 146.6 556 C143.2 582 142 609.3 141.1 620" fill="none" stroke="#a9dcae" stroke-opacity="0.28" stroke-width="8" stroke-linecap="round"/><path d="M274.8 296 C271.1 310 261.4 352.7 252.8 380 C244.3 407.3 231.4 440.7 223.5 460 C215.6 479.3 208.2 490 205.2 496" fill="none" stroke="#a9dcae" stroke-opacity="0.24" stroke-width="5.6" stroke-linecap="round"/><path d="M251 418H304.1M38.5 462H-6M122.7 230H-6M276.6 48V-6" class="lead"/><path d="M251 418 C239.4 446 210.1 486 196 508 C182 530 174.3 536.7 166.7 550 C159.1 563.3 158.2 581 150.2 588 C142.3 595 133.1 601.3 119.1 592 C105 582.7 79.4 553.7 66 532 C52.5 510.3 35.7 490 38.5 462 C41.2 434 68.4 402.7 82.4 364 C96.5 325.3 106 274 122.7 230 C139.5 186 157.6 130.3 183.2 100 C208.9 69.7 253.7 44 276.6 48 C299.5 52 319.4 88 320.6 124 C321.8 160 293.1 228 284 264 C274.8 300 271.1 314.3 265.6 340 C260.1 365.7 262.6 390 251 418Z" class="line under"/><path d="M251 418 C239.4 446 210.1 486 196 508 C182 530 174.3 536.7 166.7 550 C159.1 563.3 158.2 581 150.2 588 C142.3 595 133.1 601.3 119.1 592 C105 582.7 79.4 553.7 66 532 C52.5 510.3 35.7 490 38.5 462 C41.2 434 68.4 402.7 82.4 364 C96.5 325.3 106 274 122.7 230 C139.5 186 157.6 130.3 183.2 100 C208.9 69.7 253.7 44 276.6 48 C299.5 52 319.4 88 320.6 124 C321.8 160 293.1 228 284 264 C274.8 300 271.1 314.3 265.6 340 C260.1 365.7 262.6 390 251 418Z" class="line"/><g class="leaf"><animateMotion dur="18s" repeatCount="indefinite" rotate="auto" path="M251 418 C239.4 446 210.1 486 196 508 C182 530 174.3 536.7 166.7 550 C159.1 563.3 158.2 581 150.2 588 C142.3 595 133.1 601.3 119.1 592 C105 582.7 79.4 553.7 66 532 C52.5 510.3 35.7 490 38.5 462 C41.2 434 68.4 402.7 82.4 364 C96.5 325.3 106 274 122.7 230 C139.5 186 157.6 130.3 183.2 100 C208.9 69.7 253.7 44 276.6 48 C299.5 52 319.4 88 320.6 124 C321.8 160 293.1 228 284 264 C274.8 300 271.1 314.3 265.6 340 C260.1 365.7 262.6 390 251 418Z"/><path d="M-16 0C-9 -13 9 -13 18 0C9 13 -9 13 -16 0Z" fill="#a5e082" stroke="#1f5d2a" stroke-width="1.6"/><path d="M-15 0L16 0" stroke="#1f5d2a" stroke-width="1.4"/></g><g class="leaf still" transform="translate(320.6 124) rotate(75)"><path d="M-16 0C-9 -13 9 -13 18 0C9 13 -9 13 -16 0Z" fill="#a5e082" stroke="#1f5d2a" stroke-width="1.6"/><path d="M-15 0L16 0" stroke="#1f5d2a" stroke-width="1.4"/></g></svg>';

  function renderRoute(route, path) {
    return '<dd class="route"><div class="sea"><div class="map">' + ROUTE_MAP +
      "<ul>" + route.stops.map((stop, index) => {
        const stopPath = `${path}.stops.${index}`;
        const row = (tag, key) => (stop[key] ? "<p>" + editableText(tag, `${stopPath}.${key}`, stop[key]) + "</p>" : "");
        return `<li class="s${index}"><i></i><div><p>` + editableText("b", stopPath + ".city", stop.city) +
          editableText("span", stopPath + ".day", stop.day) + "</p>" + row("span", "name") + row("em", "status") + "</div></li>";
      }).join("") + "</ul></div></div>" + editableText("p", path + ".cap", route.cap, 'class="cap"') + "</dd>";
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
            editableText("dd", itemPath + ".dd", item.dd) +
            (item.route ? renderRoute(item.route, itemPath + ".route") : "") + "</div>";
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
    const styleTag = inline ? "<style>\n" + inline.css + "\n</style>" : `<link rel="stylesheet" href="style.css?v=${story.rev}">`;
    const seed = JSON.stringify(story).replace(/</g, "\\u003c");
    const scriptTag = inline ? "<script>\n" + inline.js + "\n<\/script>" : `<script src="app.js?v=${story.rev}"><\/script>`;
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
