/** The second monitor: a VS Code window with a template file. Edit CODE to change what is on screen. */
const CODE = `# portfolio.py
from dataclasses import dataclass, field

@dataclass
class Developer:
    name: str = "Deepak Kumar"
    role: str = "CSE Undergraduate"
    os: str = "Arch Linux"
    stack: list = field(default_factory=lambda: [
        "Python", "C++", "Java", "JavaScript",
    ])

    def build(self, idea: str) -> str:
        for step in ("learn", "code", "ship"):
            print(f"{step}: {idea}")
        return "done"

if __name__ == "__main__":
    me = Developer()
    me.build("something useful")`.split('\n');

const TOKENS = /(#.*$)|(f?"[^"]*")|\b(from|import|class|def|for|in|return|if|lambda)\b|\b(str|list|print|field|dataclass|Developer)\b|(\w+)(?=\()|(@\w+)/g;
const COLOURS = ['#6a9955', '#ce9178', '#c586c0', '#4ec9b0', '#dcdcaa', '#dcdcaa'];

export function drawVsCode(g: CanvasRenderingContext2D, w: number, h: number) {
  const box = (x: number, y: number, bw: number, bh: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, bw, bh); };
  const text = (t: string, x: number, y: number, c: string, size = 15, font = 'sans-serif') => { g.fillStyle = c; g.font = `${size}px ${font}`; g.fillText(t, x, y); };
  g.textBaseline = 'middle';
  box(0, 0, w, h, '#1e1e1e');

  // title bar
  box(0, 0, w, 30, '#323233');
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(18 + i * 20, 15, 6, 0, Math.PI * 2); g.fill(); });
  g.textAlign = 'center'; text('portfolio.py - workstation - Visual Studio Code', w / 2, 16, '#cccccc', 14); g.textAlign = 'left';

  // activity bar
  box(0, 30, 52, h - 56, '#333333'); box(0, 40, 3, 36, '#ffffff');
  [0, 1, 2, 3, 4].forEach((i) => { g.strokeStyle = i ? '#858585' : '#ffffff'; g.lineWidth = 2.5; g.strokeRect(16, 47 + i * 48, 20, 22); });

  // explorer
  box(52, 30, 190, h - 56, '#252526');
  text('EXPLORER', 68, 50, '#bbbbbb', 13); text('\u2304 WORKSTATION', 62, 78, '#cccccc', 13);
  box(52, 116, 190, 24, '#37373d');
  [['\u203a  src', '#cccccc'], ['\u203a  public', '#cccccc'], ['   portfolio.py', '#4fc1ff'], ['   app.ts', '#519aba'], ['   styles.css', '#c586c0'], ['   package.json', '#cbcb41'], ['   README.md', '#cccccc']].forEach(([n, c], i) => text(n, 70, 104 + i * 24, c, 14));

  // tabs
  box(242, 30, w - 242, 34, '#2d2d2d'); box(242, 30, 156, 34, '#1e1e1e'); box(242, 30, 156, 2, '#007acc');
  text('portfolio.py', 264, 48, '#ffffff'); text('\u00d7', 374, 47, '#cccccc'); text('app.ts', 420, 48, '#969696');

  // code, with line numbers
  CODE.forEach((line, i) => {
    const y = 80 + i * 21.5;
    g.textAlign = 'right'; text(String(i + 1), 280, y, '#858585', 15, 'monospace'); g.textAlign = 'left';
    g.font = '16px monospace';
    let x = 298, at = 0;
    const put = (t: string, c: string) => { g.fillStyle = c; g.fillText(t, x, y); x += g.measureText(t).width; };
    for (const m of line.matchAll(TOKENS)) {
      put(line.slice(at, m.index), '#d4d4d4');
      put(m[0], COLOURS[m.slice(1).findIndex(Boolean)]);
      at = m.index! + m[0].length;
    }
    put(line.slice(at), '#d4d4d4');
  });

  // status bar
  box(0, h - 26, w, 26, '#007acc');
  text('\u2387 main    \u2297 0  \u26a0 0', 12, h - 13, '#ffffff', 13);
  g.textAlign = 'right'; text('Ln 20, Col 35    Spaces: 4    UTF-8    Python', w - 12, h - 13, '#ffffff', 13); g.textAlign = 'left';
}
