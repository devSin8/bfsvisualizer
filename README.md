# BFS Visualizer

An interactive, animated Breadth-First Search (BFS) algorithm visualizer built with vanilla HTML, CSS, and JavaScript. No frameworks, no dependencies — just open `index.html` in your browser and go.

---

## Getting Started

1. Download all four files into the same folder:
   - `index.html`
   - `style.css`
   - `script.js`
   - `README.md`
2. Open `index.html` in any modern browser (Chrome, Firefox, Edge, Safari).
3. Click any node on the graph to begin BFS from that node.

> An internet connection is required on first load to fetch the Google Fonts (Orbitron & Share Tech Mono). The app works offline if fonts are already cached.

---

## Features

### Graph
- **3 preset sizes** — Simple (6 nodes), Medium (9 nodes), Complex (12 nodes)
- **Draggable nodes** — click and drag any node to reposition it
- **Randomize layout** — shuffles node positions while keeping the same graph structure
- **Switch presets** — swap between graph sizes at any time via the dropdown

### BFS Controls
| Control | Action |
|---|---|
| Click a node | Set as BFS start and begin |
| **PLAY / PAUSE** | Auto-run or pause the algorithm |
| **STEP** | Advance one step at a time |
| **RESET** | Clear BFS state and start over |
| Speed slider | Adjust playback speed (1×–10×) |

### Keyboard Shortcuts
| Key | Action |
|---|---|
| `Space` | Play / Pause |
| `→` (Arrow Right) | Step forward |
| `R` | Reset |

### Animations
- **Node pulse** — nodes expand with a glow burst when queued or dequeued
- **Edge sweep** — edges animate as BFS traverses them
- **Ripple rings** — expanding rings on each BFS event (coral for dequeue, green for enqueue)
- **Color state transitions** — nodes change color to reflect their current BFS state

### Node States
| Color | State |
|---|---|
| 🟤 Warm beige | Unvisited |
| 🟢 Soft green | In Queue |
| 🟠 Coral | Currently Processing |
| 🔵 Sky blue | Visited |

### Info Panels
- **Queue State** — live FIFO queue display with animated entries
- **Visited Set** — nodes pop in as they are marked visited
- **Step Log** — plain-English explanation of every BFS action
- **Pseudocode sidebar** — active lines highlight as each step executes (visible on wider screens)

---

## How BFS Works

Breadth-First Search explores a graph level by level, starting from a chosen node:

```
BFS(G, start):
  queue ← [start]
  visited ← {start}
  while queue ≠ ∅:
    node ← queue.dequeue()
    for each neighbor of node:
      if neighbor ∉ visited:
        visited.add(neighbor)
        queue.enqueue(neighbor)
```

**Key properties:**
- Uses a **FIFO queue** — nodes are processed in the order they were discovered
- Guarantees the **shortest path** (in terms of number of edges) in an unweighted graph
- **Time complexity:** O(V + E) — V = vertices, E = edges
- **Space complexity:** O(V) for the queue and visited set

---

## File Structure

```
bfs-visualizer/
├── index.html   — App layout and HTML structure
├── style.css    — Warm light theme, animations, responsive layout
├── script.js    — Graph engine, BFS logic, canvas rendering
└── README.md    — This file
```

---

## Browser Support

Works in all modern browsers that support the HTML5 Canvas API:
- Chrome 80+
- Firefox 75+
- Edge 80+
- Safari 13+

---

## Design

The UI uses a **warm paper & ink** aesthetic — cream backgrounds, slate typography, and muted accent colors (coral, forest green, sky blue) to clearly distinguish algorithm states. The layout is built around a HUD-style grid with a live canvas, side panels, and a controls bar.

Fonts used: [Orbitron](https://fonts.google.com/specimen/Orbitron) and [Share Tech Mono](https://fonts.google.com/specimen/Share+Tech+Mono) via Google Fonts.
