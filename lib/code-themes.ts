const rule = (scope: string[], foreground: string) => ({
  scope,
  settings: { foreground },
})

/** Code is dark in both themes, so there is one set of colours for it. */
const ink = {
  name: "linea-ink",
  type: "dark" as const,
  colors: { "editor.background": "#17120f", "editor.foreground": "#f4ece0" },
  tokenColors: [
    rule(["comment", "punctuation.definition.comment"], "#a39588"),
    rule(["string", "string.quoted"], "#a8d99a"),
    rule(
      [
        "constant",
        "constant.numeric",
        "constant.language",
        "variable.other.constant",
      ],
      "#ffc46b"
    ),
    rule(["keyword", "storage", "storage.type", "storage.modifier"], "#ff9166"),
    rule(["keyword.operator"], "#d3c5b5"),
    rule(
      ["entity.name.function", "support.function", "entity.name.type"],
      "#8cc8f2"
    ),
    rule(
      [
        "meta.object-literal.key",
        "support.type.property-name",
        "support.type.property-name.json punctuation",
      ],
      "#e6c9ff"
    ),
    rule(["variable"], "#f4ece0"),
    rule(["punctuation", "meta.brace"], "#c4b6a6"),
  ],
}

export const codeThemes = { light: ink, dark: ink }
