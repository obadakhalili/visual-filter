module.exports = {
  content: ["src/**/*.{vue,tsx}"],
  safelist: [
    {
      pattern:
        /(bg|text|border)-(red|green|blue|yellow|gray|pink|purple|indigo|emerald)-(100|200|300|400|500|600|700|800|900)/,
    },
    {
      pattern: /(rounded|px|py|cursor|font|border|hover):?.*/,
    },
  ],
}
