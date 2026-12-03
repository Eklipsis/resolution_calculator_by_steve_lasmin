// Resolution Calculator by Steve Lasmin — Live In-Node Output Preview
// https://boosty.to/stevelasmin

import { app } from "../../scripts/app.js";

const NODE_NAME = "Resolution_Calculator_by_Steve_Lasmin";
const VALID_MULTIPLIERS = new Set([16, 32, 64]);
const VALID_MODES = new Set(["Nearest", "Floor", "Ceil"]);

function snapRational(numerator, denominator, multiplier, mode) {
    const stepDen = denominator * multiplier;
    let units;
    if (mode === "Floor") {
        units = Math.floor(numerator / stepDen);
    } else if (mode === "Ceil") {
        units = Math.floor((numerator + stepDen - 1) / stepDen);
    } else {
        // Nearest (standard half-up rounding, exact match with Python)
        units = Math.floor((2 * numerator + stepDen) / (2 * stepDen));
    }
    return Math.max(1, units) * multiplier;
}

function computeResolution({ resolution, aspect_preset, width_ratio, height_ratio, multiplier, rounding_mode }) {
    let wRatio;
    let hRatio;

    if (aspect_preset && aspect_preset !== "custom" && String(aspect_preset).includes(":")) {
        const [wStr, hStr] = String(aspect_preset).split(":");
        wRatio = Math.max(1, parseInt(wStr, 10) || 1);
        hRatio = Math.max(1, parseInt(hStr, 10) || 1);
    } else {
        wRatio = Math.max(1, parseInt(width_ratio, 10) || 1);
        hRatio = Math.max(1, parseInt(height_ratio, 10) || 1);
    }

    const parsedMult = parseInt(String(multiplier).trim(), 10);
    const mult = VALID_MULTIPLIERS.has(parsedMult) ? parsedMult : 32;
    const res = Math.max(1, parseInt(resolution, 10) || 1024);

    const rawMode = String(rounding_mode || "Nearest").trim();
    const normMode = rawMode.charAt(0).toUpperCase() + rawMode.slice(1).toLowerCase();
    const mode = VALID_MODES.has(normMode) ? normMode : "Nearest";

    let width;
    let height;
    if (wRatio >= hRatio) {
        width = snapRational(res, 1, mult, mode);
        height = snapRational(width * hRatio, wRatio, mult, mode);
    } else {
        height = snapRational(res, 1, mult, mode);
        width = snapRational(height * wRatio, hRatio, mult, mode);
    }

    if (wRatio > hRatio && height > width) {
        height = width;
    } else if (hRatio > wRatio && width > height) {
        width = height;
    }

    return { width, height, wRatio, hRatio, mult, mode };
}

function getWidget(node, name) {
    return node.widgets?.find((w) => w.name === name) ?? null;
}

function hasLinkedCalcInputs(node) {
    if (!Array.isArray(node.inputs)) return false;
    const tracked = new Set([
        "resolution",
        "aspect_preset",
        "width_ratio",
        "height_ratio",
        "multiplier",
        "rounding_mode",
    ]);
    return node.inputs.some((inp) => tracked.has(inp.name) && inp.link != null);
}

function createPreviewElement() {
    const container = document.createElement("div");
    container.style.cssText = [
        "box-sizing: border-box",
        "width: 100%",
        "padding: 8px 10px",
        "border-radius: 6px",
        "background: var(--comfy-input-bg, rgba(20, 22, 28, 0.85))",
        "border: 1px solid var(--border-color, rgba(255, 255, 255, 0.14))",
        "color: var(--input-text, #e6e8ef)",
        "font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
        "display: flex",
        "align-items: center",
        "gap: 10px",
        "overflow: hidden",
        "user-select: text",
    ].join(";");

    // Mini proportional aspect-ratio frame
    const boxWrap = document.createElement("div");
    boxWrap.style.cssText = [
        "flex: 0 0 44px",
        "width: 44px",
        "height: 44px",
        "display: flex",
        "align-items: center",
        "justify-content: center",
        "background: rgba(255, 255, 255, 0.04)",
        "border-radius: 4px",
        "border: 1px dashed rgba(255, 255, 255, 0.15)",
    ].join(";");

    const aspectBox = document.createElement("div");
    aspectBox.style.cssText = [
        "background: rgba(96, 165, 250, 0.25)",
        "border: 1.5px solid #60a5fa",
        "border-radius: 2px",
        "transition: width 120ms ease, height 120ms ease",
    ].join(";");
    boxWrap.appendChild(aspectBox);

    // Text column
    const infoCol = document.createElement("div");
    infoCol.style.cssText = [
        "flex: 1 1 auto",
        "min-width: 0",
        "display: flex",
        "flex-direction: column",
        "gap: 3px",
        "line-height: 1.25",
    ].join(";");

    const dimsRow = document.createElement("div");
    dimsRow.style.cssText = [
        "font-size: 14px",
        "font-weight: 700",
        "letter-spacing: 0.2px",
        "color: #ffffff",
        "white-space: nowrap",
        "overflow: hidden",
        "text-overflow: ellipsis",
    ].join(";");

    const metaRow = document.createElement("div");
    metaRow.style.cssText = [
        "font-size: 11px",
        "color: rgba(230, 232, 239, 0.78)",
        "white-space: nowrap",
        "overflow: hidden",
        "text-overflow: ellipsis",
    ].join(";");

    const subRow = document.createElement("div");
    subRow.style.cssText = [
        "font-size: 10px",
        "color: rgba(148, 163, 184, 0.9)",
        "white-space: nowrap",
        "overflow: hidden",
        "text-overflow: ellipsis",
    ].join(";");

    infoCol.appendChild(dimsRow);
    infoCol.appendChild(metaRow);
    infoCol.appendChild(subRow);

    container.appendChild(boxWrap);
    container.appendChild(infoCol);

    return { container, aspectBox, dimsRow, metaRow, subRow };
}

function renderPreview(els, data, sourceLabel) {
    const { width, height, aspectLabel, mult, mode } = data;
    const mp = ((width * height) / 1_000_000).toFixed(2);
    const actualRatio = (width / height).toFixed(2);

    // Fit proportional frame inside 36x36 px
    const maxBox = 36;
    let boxW;
    let boxH;
    if (width >= height) {
        boxW = maxBox;
        boxH = Math.max(8, Math.round((height / width) * maxBox));
    } else {
        boxH = maxBox;
        boxW = Math.max(8, Math.round((width / height) * maxBox));
    }

    els.aspectBox.style.width = `${boxW}px`;
    els.aspectBox.style.height = `${boxH}px`;
    els.dimsRow.textContent = `${width} × ${height} px`;
    els.metaRow.textContent = `Ratio ${aspectLabel} (${actualRatio}:1) · ×${mult} · ${mode}`;
    els.subRow.textContent = `${mp} MP · ${sourceLabel}`;
}

app.registerExtension({
    name: "SteveLasmin.ResolutionCalculatorPreview",

    async beforeRegisterNodeDef(nodeType, nodeData) {
        if (nodeData.name !== NODE_NAME) {
            return;
        }

        const origOnNodeCreated = nodeType.prototype.onNodeCreated;
        nodeType.prototype.onNodeCreated = function () {
            const result = origOnNodeCreated?.apply(this, arguments);

            const els = createPreviewElement();
            this._rcPreviewEls = els;
            this._rcLastExecuted = null;

            const previewWidget = this.addDOMWidget("resolution_preview", "preview", els.container, {
                serialize: false,
                hideOnZoom: false,
                getValue() {
                    return "";
                },
                setValue() {},
            });

            previewWidget.computeSize = (width) => [Math.max(width || 240, 240), 74];

            const updateLivePreview = () => {
                if (hasLinkedCalcInputs(this)) {
                    if (this._rcLastExecuted) {
                        renderPreview(els, this._rcLastExecuted, "Last run (linked input)");
                    } else {
                        els.aspectBox.style.width = "24px";
                        els.aspectBox.style.height = "24px";
                        els.dimsRow.textContent = "Linked input";
                        els.metaRow.textContent = "Run workflow to compute";
                        els.subRow.textContent = "Waiting for upstream value";
                    }
                    return;
                }

                const resolution = getWidget(this, "resolution")?.value ?? 1024;
                const aspect_preset = getWidget(this, "aspect_preset")?.value ?? "custom";
                const width_ratio = getWidget(this, "width_ratio")?.value ?? 2;
                const height_ratio = getWidget(this, "height_ratio")?.value ?? 3;
                const multiplier = getWidget(this, "multiplier")?.value ?? "32";
                const rounding_mode = getWidget(this, "rounding_mode")?.value ?? "Nearest";

                const calc = computeResolution({
                    resolution,
                    aspect_preset,
                    width_ratio,
                    height_ratio,
                    multiplier,
                    rounding_mode,
                });

                const sourceLabel = aspect_preset !== "custom" ? `Preset ${aspect_preset}` : "Custom ratio";
                renderPreview(
                    els,
                    {
                        width: calc.width,
                        height: calc.height,
                        aspectLabel: `${calc.wRatio}:${calc.hRatio}`,
                        mult: calc.mult,
                        mode: calc.mode,
                    },
                    sourceLabel
                );
            };

            this._rcUpdateLivePreview = updateLivePreview;

            // Wrap callbacks on all relevant input widgets
            const watchedNames = [
                "resolution",
                "aspect_preset",
                "width_ratio",
                "height_ratio",
                "multiplier",
                "rounding_mode",
            ];
            for (const name of watchedNames) {
                const w = getWidget(this, name);
                if (!w || w._rcHooked) continue;
                w._rcHooked = true;
                const origCb = w.callback;
                w.callback = function () {
                    const cbRes = origCb?.apply(this, arguments);
                    updateLivePreview();
                    return cbRes;
                };
            }

            // Ensure node height fits the preview cleanly
            const minSize = this.computeSize();
            this.setSize([Math.max(this.size[0], minSize[0], 290), Math.max(this.size[1], minSize[1])]);

            updateLivePreview();
            return result;
        };

        const origOnConfigure = nodeType.prototype.onConfigure;
        nodeType.prototype.onConfigure = function () {
            const result = origOnConfigure?.apply(this, arguments);
            // Update once saved widgets_values are applied
            requestAnimationFrame(() => {
                this._rcUpdateLivePreview?.();
            });
            return result;
        };

        const origOnConnectionsChange = nodeType.prototype.onConnectionsChange;
        nodeType.prototype.onConnectionsChange = function () {
            const result = origOnConnectionsChange?.apply(this, arguments);
            this._rcUpdateLivePreview?.();
            return result;
        };

        const origOnExecuted = nodeType.prototype.onExecuted;
        nodeType.prototype.onExecuted = function (message) {
            const result = origOnExecuted?.apply(this, arguments);
            if (message && this._rcPreviewEls) {
                const width = Number(message.width?.[0]);
                const height = Number(message.height?.[0]);
                if (Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0) {
                    const execData = {
                        width,
                        height,
                        aspectLabel: String(message.aspect?.[0] ?? ""),
                        mult: Number(message.multiplier?.[0] ?? 32),
                        mode: String(message.rounding_mode?.[0] ?? "Nearest"),
                    };
                    this._rcLastExecuted = execData;
                    renderPreview(this._rcPreviewEls, execData, "Executed");
                }
            }
            return result;
        };
    },
});
