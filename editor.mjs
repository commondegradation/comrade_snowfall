import { autocompletion } from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap, indentWithTab, redo, undo } from "@codemirror/commands";
import { css } from "@codemirror/lang-css";
import { cpp } from "@codemirror/lang-cpp";
import { html } from "@codemirror/lang-html";
import { javascript } from "@codemirror/lang-javascript";
import { json } from "@codemirror/lang-json";
import { markdown } from "@codemirror/lang-markdown";
import { python } from "@codemirror/lang-python";
import { bracketMatching, HighlightStyle, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { tags } from "@lezer/highlight";
import { searchKeymap } from "@codemirror/search";
import { Compartment, EditorState, RangeSet, StateEffect, StateField } from "@codemirror/state";
import {
  drawSelection,
  EditorView,
  GutterMarker,
  gutter,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers
} from "@codemirror/view";

const languageByExtension = new Map([
  ["c", () => cpp()],
  ["cc", () => cpp()],
  ["cpp", () => cpp()],
  ["cxx", () => cpp()],
  ["css", () => css()],
  ["h", () => cpp()],
  ["hpp", () => cpp()],
  ["html", () => html()],
  ["htm", () => html()],
  ["js", () => javascript()],
  ["jsx", () => javascript({ jsx: true })],
  ["json", () => json()],
  ["md", () => markdown()],
  ["markdown", () => markdown()],
  ["mjs", () => javascript()],
  ["py", () => python()],
  ["ts", () => javascript({ typescript: true })],
  ["tsx", () => javascript({ typescript: true, jsx: true })]
]);

const syntaxStyle = HighlightStyle.define([
  { tag: tags.keyword, color: "var(--syntax-keyword)" },
  { tag: [tags.string, tags.special(tags.string)], color: "var(--syntax-string)" },
  { tag: tags.number, color: "var(--syntax-number)" },
  { tag: tags.comment, color: "var(--syntax-comment)", fontStyle: "italic" },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: "var(--syntax-function)" },
  { tag: [tags.typeName, tags.className, tags.namespace], color: "var(--syntax-type)" },
  { tag: [tags.propertyName, tags.attributeName], color: "var(--syntax-property)" },
  { tag: [tags.operator, tags.punctuation, tags.bracket], color: "var(--syntax-punctuation)" },
  { tag: tags.bool, color: "var(--syntax-bool)" },
  { tag: tags.invalid, color: "#ef4444", textDecoration: "underline wavy" }
]);

const breakpointEffect = StateEffect.define();
let breakpointChangeHandler = () => {};
const breakpointField = StateField.define({
  create: () => new Set(),
  update(value, transaction) {
    for (const effect of transaction.effects) {
      if (effect.is(breakpointEffect)) value = effect.value;
    }
    return value;
  },
  provide: (field) => gutter({
    class: "cm-breakpoint-gutter",
    markers: (view) => RangeSet.of(
      [...view.state.field(field)]
        .sort((a, b) => a - b)
        .map((lineNumber) => BreakpointMarker.range(view.state.doc.line(Math.min(lineNumber, view.state.doc.lines)).from)),
      true
    ),
    domEventHandlers: {
      mousedown(view, line) {
        breakpointChangeHandler(view.state.doc.lineAt(line.from).number);
        return true;
      }
    }
  })
});

class BreakpointMarker extends GutterMarker {
  toDOM() {
    const marker = document.createElement("span");
    marker.className = "cm-breakpoint-marker";
    marker.textContent = "●";
    return marker;
  }
}

const editorTheme = EditorView.theme({
  "&": { height: "100%", color: "var(--editor-ink)", backgroundColor: "var(--editor-surface)" },
  ".cm-scroller": { overflow: "auto", fontFamily: "var(--mono)", fontSize: "12px", lineHeight: "1.65" },
  ".cm-content": { caretColor: "var(--editor-cursor)", padding: "14px 0" },
  ".cm-line": { padding: "0 14px" },
  ".cm-gutters": { color: "var(--muted)", backgroundColor: "var(--editor-gutter)", borderRight: "1px solid var(--panel-border)" },
  ".cm-gutter": { minWidth: "42px" },
  ".cm-breakpoint-gutter": { width: "14px", color: "#ef4444", cursor: "pointer" },
  ".cm-breakpoint-gutter .cm-gutterElement": { padding: "0 0 0 1px" },
  ".cm-breakpoint-marker": { fontSize: "9px" },
  ".cm-lineNumbers .cm-gutterElement": { padding: "0 10px 0 5px" },
  ".cm-activeLineGutter": { color: "var(--editor-ink)", backgroundColor: "var(--editor-active-gutter)" },
  ".cm-activeLine": { backgroundColor: "var(--editor-active-line)" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": { backgroundColor: "var(--editor-selection) !important" },
  "&.cm-focused": { outline: "none" },
  ".cm-cursor": { borderLeftColor: "var(--editor-cursor)" },
  ".cm-tooltip": { color: "var(--editor-ink)", backgroundColor: "var(--panel-raised)", border: "1px solid var(--panel-border)" },
  ".cm-tooltip-autocomplete ul li[aria-selected]": { color: "var(--text)", backgroundColor: "var(--accent)" }
}, { dark: true });

export function createCodeEditor(host, { initialDoc = "", onChange = () => {}, onBreakpointChange = () => {} } = {}) {
  const languageCompartment = new Compartment();
  breakpointChangeHandler = onBreakpointChange;
  const view = new EditorView({
    parent: host,
    state: EditorState.create({
      doc: initialDoc,
      extensions: [
        lineNumbers(),
        breakpointField,
        highlightActiveLineGutter(),
        highlightActiveLine(),
        drawSelection(),
        history(),
        indentUnit.of("  "),
        languageCompartment.of([]),
        syntaxHighlighting(syntaxStyle),
        bracketMatching(),
        autocompletion(),
        keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap, indentWithTab]),
        editorTheme,
        EditorView.lineWrapping,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) onChange(update.state.doc.toString());
        })
      ]
    })
  });

  Object.defineProperties(host, {
    value: {
      get: () => view.state.doc.toString(),
      set: (value) => {
        const doc = String(value ?? "");
        view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: doc } });
      }
    },
    selectionStart: { get: () => view.state.selection.main.from },
    selectionEnd: { get: () => view.state.selection.main.to },
    scrollTop: {
      get: () => view.scrollDOM.scrollTop,
      set: (value) => { view.scrollDOM.scrollTop = value; }
    }
  });

  host.setRangeText = (replacement, start, end, selectionMode = "preserve") => {
    const text = String(replacement);
    const selection = selectionMode === "end"
      ? { anchor: start + text.length }
      : { anchor: start };
    view.dispatch({ changes: { from: start, to: end, insert: text }, selection });
  };
  host.setSelectionRange = (start, end = start) => {
    view.dispatch({ selection: { anchor: start, head: end } });
  };
  const select = () => view.dispatch({ selection: { anchor: 0, head: view.state.doc.length } });
  host.select = select;
  host.focus = () => view.focus();
  host.undo = () => undo(view);
  host.redo = () => redo(view);
  host.editorView = view;
  host.setLanguage = (filePath) => {
    const extension = filePath.split(".").at(-1)?.toLowerCase();
    const languageSupport = languageByExtension.get(extension)?.();
    view.dispatch({ effects: languageCompartment.reconfigure(languageSupport || []) });
  };
  host.setBreakpoints = (lines) => {
    const validLines = [...new Set(lines.filter((line) => Number.isInteger(line) && line > 0 && line <= view.state.doc.lines))];
    view.dispatch({ effects: breakpointEffect.of(new Set(validLines)) });
  };
  host.revealLine = (lineNumber) => {
    const line = view.state.doc.line(Math.max(1, Math.min(lineNumber, view.state.doc.lines)));
    view.dispatch({ selection: { anchor: line.from }, effects: EditorView.scrollIntoView(line.from, { y: "center" }) });
    view.focus();
  };

  return { view, host };
}
