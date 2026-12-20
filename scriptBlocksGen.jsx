// Random Blocks Grid + corner "+" marks, with random opacity and gradient bias
// Run: File > Scripts > Other Script... > pick this file

(function () {
    var doc = app.documents.length ? app.activeDocument : app.documents.add();

    // ---------- Dialog ----------
    var dlg = new Window("dialog", "Random Blocks Grid");
    dlg.orientation = "column";
    dlg.alignChildren = "fill";

    function addField(parent, label, value) {
        var g = parent.add("group");
        var st = g.add("statictext", undefined, label);
        st.preferredSize.width = 150;
        var et = g.add("edittext", undefined, String(value));
        et.preferredSize.width = 70;
        return et;
    }

    var pGrid = dlg.add("panel", undefined, "Grid");
    pGrid.alignChildren = "left";
    var fCols = addField(pGrid, "Columns", 12);
    var fRows = addField(pGrid, "Rows", 8);
    var fSize = addField(pGrid, "Cell size (px)", 60);
    var fLine = addField(pGrid, "Grid line width (px)", 0.5);

    var pOp = dlg.add("panel", undefined, "Opacity");
    pOp.alignChildren = "left";
    var fMin = addField(pOp, "Min opacity (%)", 0);
    var fMax = addField(pOp, "Max opacity (%)", 90);
    var fEmpty = addField(pOp, "Empty cells chance (%)", 35);

    var pGr = dlg.add("panel", undefined, "Gradient");
    pGr.alignChildren = "left";
    var gDir = pGr.add("group");
    gDir.add("statictext", undefined, "Direction").preferredSize.width = 150;
    var ddDir = gDir.add("dropdownlist", undefined, [
        "None (pure random)",
        "Left > Right",
        "Right > Left",
        "Top > Bottom",
        "Bottom > Top",
        "Diagonal (TL > BR)",
        "Radial (center > edge)",
        "Radial (edge > center)"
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
    gPC.add("statictext", undefined, "Plus color").preferredSize.width = 150;
    var ddPC = gPC.add("dropdownlist", undefined, ["White", "Black"]);
    ddPC.selection = 0;

    var pBg = dlg.add("panel", undefined, "Background");
    pBg.alignChildren = "left";
    var cBg = pBg.add("checkbox", undefined, "Gray background (like reference)");
    cBg.value = true;
    var fBg = addField(pBg, "Background gray (0-100, 0=black)", 52);

    var gb = dlg.add("group");
    gb.alignment = "right";
    gb.add("button", undefined, "Generate", { name: "ok" });
    gb.add("button", undefined, "Cancel", { name: "cancel" });

    if (dlg.show() != 1) return;

    // ---------- Read values ----------
    function num(f, def) {
        var v = parseFloat(f.text);
        return isNaN(v) ? def : v;
    }
    var cols = Math.max(1, Math.round(num(fCols, 12)));
    var rows = Math.max(1, Math.round(num(fRows, 8)));
    var size = Math.max(1, num(fSize, 60));
    var lineW = Math.max(0, num(fLine, 0.5));
    var opMin = Math.max(0, Math.min(100, num(fMin, 0)));
    var opMax = Math.max(0, Math.min(100, num(fMax, 90)));
    if (opMin > opMax) { var tmp = opMin; opMin = opMax; opMax = tmp; }
    var emptyChance = Math.max(0, Math.min(100, num(fEmpty, 35))) / 100;
    var dirIdx = ddDir.selection.index;
    var randAmt = Math.max(0, Math.min(100, num(fRand, 40))) / 100;
    var plusArm = Math.max(1, num(fPlusSize, 6));
    var plusW = Math.max(0.1, num(fPlusW, 1));
    var plusWhite = ddPC.selection.index == 0;
    var bgGray = Math.max(0, Math.min(100, num(fBg, 52)));

    function gray(v) { // v: 0 = black, 100 = white (works in RGB and CMYK docs)
        var c = new GrayColor();
        c.gray = 100 - v; // GrayColor: 0 = white, 100 = black
        return c;
    }
    var BLACK = gray(0), WHITE = gray(100);

    // gradient factor 0..1 for a normalized position (u, v in 0..1)
    function gradT(u, v) {
        switch (dirIdx) {
            case 1: return u;
            case 2: return 1 - u;
            case 3: return v;
            case 4: return 1 - v;
            case 5: return (u + v) / 2;
            case 6:
            case 7:
                var dx = u - 0.5, dy = v - 0.5;
                var d = Math.sqrt(dx * dx + dy * dy) / 0.7071; // 0 center .. 1 corner
                d = Math.min(1, d);
                return dirIdx == 6 ? d : 1 - d;
            default: return 0.5;
        }
    }

    // blend gradient with randomness -> opacity in [opMin, opMax]
    function pickOpacity(u, v) {
        var t = (dirIdx == 0) ? Math.random()
                              : gradT(u, v) * (1 - randAmt) + Math.random() * randAmt;
        t = Math.max(0, Math.min(1, t));
        return opMin + t * (opMax - opMin);
    }

    // ---------- Build ----------
    var ab = doc.artboards[doc.artboards.getActiveArtboardIndex()].artboardRect; // [l, t, r, b]
    var gridW = cols * size, gridH = rows * size;
    var left = ab[0] + ((ab[2] - ab[0]) - gridW) / 2;
    var top = ab[1] - ((ab[1] - ab[3]) - gridH) / 2;

    var layer = doc.layers.add();
    layer.name = "Random Blocks Grid";
    var root = layer.groupItems.add();
    root.name = "Blocks Grid";

    if (cBg.value) {
        var bg = root.pathItems.rectangle(top, left, gridW, gridH);
        bg.filled = true; bg.fillColor = gray(bgGray);
        bg.stroked = false;
        bg.name = "Background";
    }

    var blocks = root.groupItems.add();
    blocks.name = "Blocks";
    var r, c;
    for (r = 0; r < rows; r++) {
        for (c = 0; c < cols; c++) {
            var u = (c + 0.5) / cols, v = (r + 0.5) / rows;
            var rect = blocks.pathItems.rectangle(top - r * size, left + c * size, size, size);
            rect.filled = true;
            rect.fillColor = BLACK;
            rect.stroked = lineW > 0;
            if (rect.stroked) {
                rect.strokeColor = BLACK;
                rect.strokeWidth = lineW;
            }
            // "empty" cells stay transparent so the background shows through
            rect.opacity = (Math.random() < emptyChance) ? 0 : pickOpacity(u, v);
            // keep the thin grid line visible even on empty cells
            if (rect.opacity === 0 && rect.stroked) {
                rect.filled = false;
                rect.opacity = 40;
            }
            rect.name = "Block " + (r + 1) + "-" + (c + 1);
        }
    }

    if (cPlus.value) {
        var plusGroup = root.groupItems.add();
        plusGroup.name = "Plus Marks";
        for (r = 0; r <= rows; r++) {
            for (c = 0; c <= cols; c++) {
                var x = left + c * size;
                var y = top - r * size;
                var pu = c / cols, pv = r / rows;
                var g = plusGroup.groupItems.add();
                var h = g.pathItems.add();
                h.setEntirePath([[x - plusArm, y], [x + plusArm, y]]);
                var vv = g.pathItems.add();
                vv.setEntirePath([[x, y - plusArm], [x, y + plusArm]]);
                var items = [h, vv], i;
                for (i = 0; i < 2; i++) {
                    items[i].filled = false;
                    items[i].stroked = true;
                    items[i].strokeWidth = plusW;
                    items[i].strokeColor = plusWhite ? WHITE : BLACK;
                }
                g.opacity = Math.max(5, pickOpacity(pu, pv));
                g.name = "Plus " + r + "-" + c;
            }
        }
    }

    app.redraw();
})();