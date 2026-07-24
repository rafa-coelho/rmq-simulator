[🇧🇷 Português](./LEIAME.md) | [🇺🇸 English](./README.md)

# RMQ Simulator

**A visual RabbitMQ simulator that runs entirely in your browser — drag, drop, publish, and watch your messages find their way (or fail spectacularly trying).**

Live demo: **[rmq.racoelho.com.br](https://rmq.racoelho.com.br)**

## About

RMQ Simulator is an educational playground for message-driven architectures. You build a topology on a canvas — producers, exchanges, queues, and consumers — wire them together with bindings, and publish messages that travel through the system as animated dots, routed in real time by the same rules a real RabbitMQ broker would apply.

There is no backend, no Docker, no broker to install. Everything runs client-side, which makes it useless for production (on purpose) and great for two things:

- **Learning** how AMQP routing actually works — direct vs. fanout vs. topic vs. headers stops being an abstract table in the docs the moment you *see* a message skip a queue because the routing key didn't match.
- **Sketching** a messaging topology before committing to it, then exporting it as JSON to share with your team.

## Features

### Faithful AMQP routing
- **All four exchange types**: `direct` (exact routing key match), `fanout` (broadcast to every bound queue), `topic` (pattern matching with `*` for exactly one word and `#` for zero or more), and `headers` (all binding headers must match the message headers — `x-match: all` semantics).
- **Unroutable messages**: publish with a key nobody is bound to and the message is flagged unroutable and counted as rejected — the same silent message drop that has humbled many a developer in production, except here you can see it.
- **Ack modes per consumer**: auto-ack (the message leaves the queue immediately at delivery — risky, and labeled as such) or manual ack, where messages stay in the queue as *in-flight* until acknowledged.
- **Prefetch and backpressure**: with manual ack, a consumer at its prefetch limit simply stops receiving. You can watch the queue back up — backpressure made visible.

### An editor that respects your time
- **Canvas UX**: drag-and-drop nodes, pan, wheel zoom, marquee (rubber-band) multi-selection, context menus.
- **Undo/redo** with up to 50 history steps (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z` or `Ctrl/Cmd+Y`).
- **Keyboard shortcuts**: `1`–`4` add a producer/exchange/queue/consumer at the viewport center, `Ctrl/Cmd+A` selects all, `Ctrl/Cmd+D` duplicates, `Delete` removes, `Esc` clears the selection. A shortcuts panel lists everything in-app.
- **Export/Import**: save any topology as versioned JSON and load it back later.
- **Live stats**: counters for sent, routed, consumed, rejected, and currently queued messages.

### Learning built in
- **5 ready-made examples** mirroring the official RabbitMQ tutorials: Simple Queue, Work Queues (competing consumers), Publish/Subscribe, Routing, and Topics.
- **`/learn` page** with guided explanations of the core concepts.
- **i18n**: English, Portuguese (pt-BR), and Spanish, with automatic browser language detection.

## Architecture

React 19 + TypeScript on Vite 7. All simulation state lives in a single Zustand store; a `requestAnimationFrame` loop advances in-flight messages and triggers routing decisions the moment each one arrives at a node.

```mermaid
flowchart TD
    subgraph Pages["Routing (react-router-dom)"]
        Home["/ — HomePage (simulator)"]
        Learn["/learn — LearnPage (concept guides)"]
    end

    subgraph UI["UI layer"]
        Toolbar["Toolbar / FloatingToolbar<br/>examples, export/import JSON"]
        Canvas["SimulatorCanvas<br/>pan, zoom, marquee selection"]
        NodesUI["Node components<br/>Producer, Exchange, Queue, Consumer"]
        Panels["Panels<br/>Properties, Messages, Stats, Shortcuts"]
    end

    subgraph Engine["Simulation engine"]
        Store["Zustand store — simulatorStore<br/>nodes, connections, messages,<br/>stats, undo/redo history"]
        Router["useMessageRouter<br/>requestAnimationFrame loop"]
    end

    I18N["i18next<br/>en / pt / es"]

    Home --> UI
    UI -->|actions| Store
    Store -->|state| UI
    Router -->|"advances traveling messages,<br/>routes on arrival, drives consumption"| Store
    UI -.-> I18N
    Learn -.-> I18N
```

Key modules:

| Path | Role |
|---|---|
| `src/store/simulatorStore.ts` | Single source of truth: nodes, connections, messages, stats, undo/redo history, export/import |
| `src/hooks/useMessageRouter.ts` | The engine: animation loop, exchange routing logic (including the topic `*`/`#` matcher), consumption cycle |
| `src/components/canvas/` | Canvas, connection lines, traveling-message animation, context menu |
| `src/components/nodes/` | Visual node components with inline controls (e.g. the manual ACK button on consumers) |
| `src/utils/examples.ts` | The 5 preset topologies |
| `src/i18n/` | Locale resources (en/pt/es) |

## How it works — the life of a message

1. **Publish.** You hit send on a producer, choosing content, routing key, and optional headers. The store creates the message and spawns a *traveling message* along the producer's binding. A producer bound to nothing produces an instantly unroutable message.
2. **Travel.** The `requestAnimationFrame` loop advances every traveling message's progress each frame; the canvas renders it moving along the connection line.
3. **Route.** On arrival at an exchange, the routing logic evaluates every binding according to the exchange type. Zero matches: the message is flagged `unroutable`. N matches: N traveling messages fan out, one per matched queue.
4. **Queue.** On arrival at a queue, the message is enqueued and the queue's counter updates.
5. **Consume.** A periodic cycle offers queued messages to bound consumers. A consumer that is busy — or at its prefetch limit in manual-ack mode — is skipped, and messages pile up.
6. **Acknowledge.** With auto-ack the message already left the queue at delivery. With manual ack it stays in-flight until acknowledged — there is an ACK button on the consumer node, and the simulator also auto-acknowledges shortly after processing to keep demos flowing. Every step feeds the stats panel.

## Getting Started

Requirements: [Node.js](https://nodejs.org) 20.19+ or 22.12+ (required by Vite 7) and npm.

```bash
git clone https://github.com/rafa-coelho/rmq-simulator.git
cd rmq-simulator
npm install
npm run dev
```

Open `http://localhost:5173` and start dragging.

Other scripts:

```bash
npm run build     # type-check (tsc -b) + production build
npm run preview   # serve the production build locally
npm run lint      # ESLint
```

### Stack

React 19 · TypeScript 5.9 · Vite 7 · Zustand 5 · Tailwind CSS 4 · react-router-dom 7 · i18next · lucide-react

## Roadmap

An honest list — none of these exist yet:

- **Dead Letter Exchanges (DLX)** — rejected and unroutable messages currently just die; they deserve an afterlife.
- **TTL and max-length enforcement** — the queue data model already carries `messageTtl` and `maxLength` fields, but the engine does not enforce them yet.
- **Shareable URLs** — encode a topology into the link so a diagram can be shared without passing a JSON file around.
- **Headers `x-match: any`** — the headers exchange currently implements `all` semantics only.

Suggestions and PRs are welcome — open an [issue](https://github.com/rafa-coelho/rmq-simulator/issues).

## Contributing translations

Adding a language is a one-file affair: copy `src/i18n/locales/en.json`, translate it, register the locale in `src/i18n/index.ts`, and open a PR.

## License

MIT. Learn freely, break things freely.
