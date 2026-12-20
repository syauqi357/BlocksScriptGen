// Random Blocks Grid v2
// 1) Draw a rectangle   2) Select it   3) File > Scripts > Other Script...   4) Tweak with live preview, press Generate

(function () {
  if (!app.documents.length) {
    alert("Open a document and draw a rectangle first.");
    return;
  }
  var doc = app.activeDocument;

  if (
    !doc.selection ||
    doc.selection.length === 0 ||
    doc.selection[0].typename !== "PathItem"
  ) {
    alert(
      "Select a rectangle first.\n\n1. Draw a rectangle (M)\n2. Keep it selected\n3. Run this script again",
    );
    return;
  }
  var src = doc.selection[0];
  var gb = src.geometricBounds; // [left, top, right, bottom]
  var AL = gb[0],
    AT = gb[1],
    AW = gb[2] - gb[0],
    AH = gb[1] - gb[3];
  var targetLayer = src.layer;

  // ---------- Dialog ----------
  var dlg = new Window("dialog", "Random Blocks Grid");
  dlg.orientation = "column";
  dlg.alignChildren = "fill";

  var pv = dlg.add("checkbox", undefined, "Live preview");
  pv.value = true;

  function addField(parent, label, value) {
    var g = parent.add("group");
    g.add("statictext", undefined, label).preferredSize.width = 170;
    var et = g.add("edittext", undefined, String(value));
    et.preferredSize.width = 70;
    return et;
  }

  var pGrid = dlg.add("panel", undefined, "Grid");
  pGrid.alignChildren = "left";
  var fCols = addField(pGrid, "Columns", 12);
  var cSquare = pGrid.add(
    "checkbox",
    undefined,
    "Square cells (rows auto from rectangle)",
  );
  cSquare.value = true;
  var fRows = addField(pGrid, "Rows (if not square)", 8);
  var fLine = addField(pGrid, "Grid line width (px)", 0.5);

  var pOp = dlg.add("panel", undefined, "Opacity");
  pOp.alignChildren = "left";
  var fMin = addField(pOp, "Min opacity (%)", 0);
  var fMax = addField(pOp, "Max opacity (%)", 90);
  var fEmpty = addField(pOp, "Empty cells chance (%)", 35);

  var pGr = dlg.add("panel", undefined, "Gradient");
  pGr.alignChildren = "left";
  var gDir = pGr.add("group");
  gDir.add("statictext", undefined, "Direction").preferredSize.width = 170;
  var ddDir = gDir.add("dropdownlist", undefined, [
    "None (pure random)",
    "Left > Right",
    "Right > Left",
    "Top > Bottom",
    "Bottom > Top",
    "Diagonal (TL > BR)",
    "Radial (center > edge)",
    "Radial (edge > center)",
  ]);
  ddDir.selection = 1;
  var fRand = addField(pGr, "Randomness (0-100)", 40);

  var pPlus = dlg.add("panel", undefined, "Plus (+) marks");
  pPlus.alignChildren = "left";
  var cPlus = pPlus.add("checkbox", undefined, "Add + on every corner");
  cPlus.value = true;
  var fPlusSize = addField(pPlus, "Plus arm length (px)", 6);
  var fPlusW = addField(pPlus, "Plus stroke (px)", 1);
  var gPC = pPlus.add("group");
  gPC.add("statictext", undefined, "Plus color").preferredSize.width = 170;
  var ddPC = gPC.add("dropdownlist", undefined, ["White", "Black"]);
  ddPC.selection = 0;

  var pBg = dlg.add("panel", undefined, "Background");
  pBg.alignChildren = "left";
  var cBg = pBg.add("checkbox", undefined, "Gray background");
  cBg.value = true;
  var fBg = addField(pBg, "Gray (0-100, 0 = black)", 52);

  var pSeed = dlg.add("panel", undefined, "Randomness seed");
  var gSeed = pSeed.add("group");
  var fSeed = gSeed.add(
    "edittext",
    undefined,
    String(Math.floor(Math.random() * 99999)),
  );
  fSeed.preferredSize.width = 80;
  var bRoll = gSeed.add("button", undefined, "Re-roll");

  var gb2 = dlg.add("group");
  gb2.alignment = "right";
  gb2.add("button", undefined, "Generate", { name: "ok" });
  gb2.add("button", undefined, "Cancel", { name: "cancel" });

  // ---------- Helpers ----------
  function num(f, def) {
    var v = parseFloat(f.text);
    return isNaN(v) ? def : v;
  }
  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }
  function gray(v) {
    var c = new GrayColor();
    c.gray = 100 - v;
    return c;
  } // v: 0 black .. 100 white
  var BLACK = gray(0),
    WHITE = gray(100);

  // seeded random (LCG) so the preview doesn't reshuffle when you change unrelated settings
  var state = 1;
  function seedRand(s) {
    state = Math.abs(Math.floor(s)) % 4294967296 || 1;
  }
  function rnd() {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  }

  function gradT(dirIdx, u, v) {
    switch (dirIdx) {
      case 1:
        return u;
      case 2:
        return 1 - u;
      case 3:
        return v;
      case 4:
        return 1 - v;
      case 5:
        return (u + v) / 2;
      case 6:
      case 7:
        var dx = u - 0.5,
          dy = v - 0.5;
        var d = Math.min(1, Math.sqrt(dx * dx + dy * dy) / 0.7071);
        return dirIdx == 6 ? d : 1 - d;
      default:
        return 0.5;
    }
  }

  // ---------- Build ----------
  var current = null;
  function clearCurrent() {
    if (current) {
      try {
        current.remove();
      } catch (e) {}
      current = null;
    }
  }

  function build() {
    clearCurrent();

    var cols = Math.max(1, Math.round(num(fCols, 12)));
    var cellW = AW / cols;
    var rows = cSquare.value
      ? Math.max(1, Math.round(AH / cellW))
      : Math.max(1, Math.round(num(fRows, 8)));
    var cellH = AH / rows;
    var lineW = Math.max(0, num(fLine, 0.5));
    var opMin = clamp(num(fMin, 0), 0, 100),
      opMax = clamp(num(fMax, 90), 0, 100);
    if (opMin > opMax) {
      var t0 = opMin;
      opMin = opMax;
      opMax = t0;
    }
    var emptyChance = clamp(num(fEmpty, 35), 0, 100) / 100;
    var dirIdx = ddDir.selection.index;
    var randAmt = clamp(num(fRand, 40), 0, 100) / 100;
    var arm = Math.max(1, num(fPlusSize, 6));
    var plusW = Math.max(0.1, num(fPlusW, 1));
    var plusWhite = ddPC.selection.index == 0;
    var bgGray = clamp(num(fBg, 52), 0, 100);

    seedRand(num(fSeed, 1));

    var root = targetLayer.groupItems.add();
    root.name = "Random Blocks Grid";
    current = root;

    if (cBg.value) {
      var bg = root.pathItems.rectangle(AT, AL, AW, AH);
      bg.filled = true;
      bg.fillColor = gray(bgGray);
      bg.stroked = false;
      bg.name = "Background";
    }

    function pickOpacity(u, v, r) {
      var t =
        dirIdx == 0 ? r : gradT(dirIdx, u, v) * (1 - randAmt) + r * randAmt;
      return opMin + clamp(t, 0, 1) * (opMax - opMin);
    }

    var blocks = root.groupItems.add();
    blocks.name = "Blocks";
    var r, c;
    for (r = 0; r < rows; r++) {
      for (c = 0; c < cols; c++) {
        // always draw both randoms so settings changes don't reshuffle everything
        var rEmpty = rnd(),
          rOp = rnd();
        var u = (c + 0.5) / cols,
          v = (r + 0.5) / rows;
        var rect = blocks.pathItems.rectangle(
          AT - r * cellH,
          AL + c * cellW,
          cellW,
          cellH,
        );
        rect.filled = true;
        rect.fillColor = BLACK;
        rect.stroked = lineW > 0;
        if (rect.stroked) {
          rect.strokeColor = BLACK;
          rect.strokeWidth = lineW;
        }
        if (rEmpty < emptyChance) {
          rect.filled = false; // keep only the thin grid line
          rect.opacity = 40;
        } else {
          rect.opacity = pickOpacity(u, v, rOp);
        }
        rect.name = "Block " + (r + 1) + "-" + (c + 1);
      }
    }

    if (cPlus.value) {
      var pg = root.groupItems.add();
      pg.name = "Plus Marks";
      for (r = 0; r <= rows; r++) {
        for (c = 0; c <= cols; c++) {
          var rp = rnd();
          var x = AL + c * cellW,
            y = AT - r * cellH;
          var g = pg.groupItems.add();
          var h = g.pathItems.add();
          h.setEntirePath([
            [x - arm, y],
            [x + arm, y],
          ]);
          var vl = g.pathItems.add();
          vl.setEntirePath([
            [x, y - arm],
            [x, y + arm],
          ]);
          var arr = [h, vl],
            i;
          for (i = 0; i < 2; i++) {
            arr[i].filled = false;
            arr[i].stroked = true;
            arr[i].strokeWidth = plusW;
            arr[i].strokeColor = plusWhite ? WHITE : BLACK;
          }
          g.opacity = Math.max(5, pickOpacity(c / cols, r / rows, rp));
          g.name = "Plus " + r + "-" + c;
        }
      }
    }
    app.redraw();
  }

  function update() {
    if (pv.value) build();
    else {
      clearCurrent();
      app.redraw();
    }
  }

  // ---------- Live preview wiring ----------
  var edits = [
      fCols,
      fRows,
      fLine,
      fMin,
      fMax,
      fEmpty,
      fRand,
      fPlusSize,
      fPlusW,
      fBg,
      fSeed,
    ],
    i;
  for (i = 0; i < edits.length; i++) edits[i].onChanging = update;
  var checks = [pv, cSquare, cPlus, cBg];
  for (i = 0; i < checks.length; i++) checks[i].onClick = update;
  ddDir.onChange = update;
  ddPC.onChange = update;
  bRoll.onClick = function () {
    fSeed.text = String(Math.floor(Math.random() * 99999));
    update();
  };

  if (pv.value) build();

  var result = dlg.show();
  if (result == 1) {
    if (!current) build(); // preview was off: build the final result now
  } else {
    clearCurrent(); // cancelled: remove the preview
    app.redraw();
  }
})();
