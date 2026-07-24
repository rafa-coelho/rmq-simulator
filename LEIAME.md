[🇧🇷 Português](./LEIAME.md) | [🇺🇸 English](./README.md)

# RMQ Simulator

**Um simulador visual do RabbitMQ que roda inteiro no seu navegador — arraste, solte, publique e veja suas mensagens encontrarem o caminho (ou falharem espetacularmente tentando).**

Demo ao vivo: **[rmq.racoelho.com.br](https://rmq.racoelho.com.br)**

## Sobre

O RMQ Simulator é um playground educacional para arquiteturas orientadas a mensagens. Você monta uma topologia no canvas — producers, exchanges, queues e consumers —, liga tudo com bindings e publica mensagens que atravessam o sistema como pontos animados, roteadas em tempo real pelas mesmas regras que um broker RabbitMQ de verdade aplicaria.

Não tem backend, não tem Docker, não tem broker para instalar. Tudo roda no client, o que o torna inútil para produção (de propósito) e ótimo para duas coisas:

- **Aprender** como o roteamento AMQP funciona de verdade — direct vs. fanout vs. topic vs. headers deixa de ser uma tabela abstrata na documentação no momento em que você *vê* uma mensagem ignorar uma fila porque a routing key não bateu.
- **Rascunhar** uma topologia de mensageria antes de se comprometer com ela, e depois exportá-la como JSON para compartilhar com o time.

## Funcionalidades

### Roteamento AMQP fiel
- **Os quatro tipos de exchange**: `direct` (match exato da routing key), `fanout` (broadcast para todas as filas vinculadas), `topic` (padrões com `*` para exatamente uma palavra e `#` para zero ou mais) e `headers` (todos os headers do binding precisam bater com os da mensagem — semântica `x-match: all`).
- **Mensagens unroutable**: publique com uma key que ninguém escuta e a mensagem é marcada como unroutable e contada como rejeitada — o mesmo descarte silencioso que já humilhou muito desenvolvedor em produção, só que aqui dá para ver.
- **Modos de ack por consumer**: auto-ack (a mensagem sai da fila imediatamente na entrega — arriscado, e sinalizado como tal) ou ack manual, em que as mensagens ficam na fila como *in-flight* até serem confirmadas.
- **Prefetch e backpressure**: com ack manual, um consumer no limite de prefetch simplesmente para de receber. Dá para assistir a fila crescer — backpressure visível a olho nu.

### Um editor que respeita o seu tempo
- **UX de canvas**: nós com drag-and-drop, pan, zoom com o scroll, seleção múltipla por marquee (retângulo de seleção), menus de contexto.
- **Undo/redo** com até 50 passos de histórico (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z` ou `Ctrl/Cmd+Y`).
- **Atalhos de teclado**: `1`–`4` adicionam producer/exchange/queue/consumer no centro da tela, `Ctrl/Cmd+A` seleciona tudo, `Ctrl/Cmd+D` duplica, `Delete` remove, `Esc` limpa a seleção. Um painel de atalhos lista tudo dentro do app.
- **Exportar/Importar**: salve qualquer topologia como JSON versionado e carregue de volta depois.
- **Estatísticas ao vivo**: contadores de mensagens enviadas, roteadas, consumidas, rejeitadas e enfileiradas no momento.

### Aprendizado embutido
- **5 exemplos prontos** espelhando os tutoriais oficiais do RabbitMQ: Fila Simples, Work Queues (consumers competindo), Publish/Subscribe, Routing e Topics.
- **Página `/learn`** com explicações guiadas dos conceitos fundamentais.
- **i18n**: inglês, português (pt-BR) e espanhol, com detecção automática do idioma do navegador.

## Arquitetura

React 19 + TypeScript sobre Vite 7. Todo o estado da simulação vive em uma única store Zustand; um loop de `requestAnimationFrame` avança as mensagens em trânsito e dispara as decisões de roteamento no instante em que cada uma chega a um nó.

```mermaid
flowchart TD
    subgraph Pages["Rotas (react-router-dom)"]
        Home["/ — HomePage (simulador)"]
        Learn["/learn — LearnPage (guias de conceitos)"]
    end

    subgraph UI["Camada de UI"]
        Toolbar["Toolbar / FloatingToolbar<br/>exemplos, exportar/importar JSON"]
        Canvas["SimulatorCanvas<br/>pan, zoom, seleção por marquee"]
        NodesUI["Componentes de nó<br/>Producer, Exchange, Queue, Consumer"]
        Panels["Painéis<br/>Properties, Messages, Stats, Shortcuts"]
    end

    subgraph Engine["Motor de simulação"]
        Store["Store Zustand — simulatorStore<br/>nós, conexões, mensagens,<br/>stats, histórico de undo/redo"]
        Router["useMessageRouter<br/>loop de requestAnimationFrame"]
    end

    I18N["i18next<br/>en / pt / es"]

    Home --> UI
    UI -->|ações| Store
    Store -->|estado| UI
    Router -->|"avança mensagens em trânsito,<br/>roteia na chegada, dirige o consumo"| Store
    UI -.-> I18N
    Learn -.-> I18N
```

Módulos principais:

| Caminho | Papel |
|---|---|
| `src/store/simulatorStore.ts` | Fonte única da verdade: nós, conexões, mensagens, stats, histórico de undo/redo, exportar/importar |
| `src/hooks/useMessageRouter.ts` | O motor: loop de animação, lógica de roteamento das exchanges (incluindo o matcher de topic `*`/`#`), ciclo de consumo |
| `src/components/canvas/` | Canvas, linhas de conexão, animação das mensagens em trânsito, menu de contexto |
| `src/components/nodes/` | Componentes visuais dos nós com controles embutidos (como o botão de ACK manual nos consumers) |
| `src/utils/examples.ts` | As 5 topologias de exemplo |
| `src/i18n/` | Recursos de idioma (en/pt/es) |

## Como funciona — a vida de uma mensagem

1. **Publicação.** Você clica em enviar num producer, escolhendo conteúdo, routing key e headers opcionais. A store cria a mensagem e dispara uma *traveling message* pelo binding do producer. Producer sem binding gera uma mensagem instantaneamente unroutable.
2. **Trânsito.** O loop de `requestAnimationFrame` avança o progresso de cada mensagem em trânsito a cada frame; o canvas a renderiza percorrendo a linha de conexão.
3. **Roteamento.** Ao chegar numa exchange, a lógica de roteamento avalia cada binding conforme o tipo da exchange. Zero matches: a mensagem vira `unroutable`. N matches: N mensagens em trânsito se espalham, uma para cada fila que casou.
4. **Enfileiramento.** Ao chegar numa fila, a mensagem é enfileirada e o contador da fila atualiza.
5. **Consumo.** Um ciclo periódico oferece as mensagens enfileiradas aos consumers vinculados. Consumer ocupado — ou no limite de prefetch em modo de ack manual — é pulado, e as mensagens se acumulam.
6. **Confirmação.** Com auto-ack, a mensagem já saiu da fila na entrega. Com ack manual, ela fica in-flight até ser confirmada — há um botão de ACK no nó do consumer, e o simulador também confirma automaticamente pouco depois do processamento para manter as demos fluindo. Cada etapa alimenta o painel de estatísticas.

## Começando

Requisitos: [Node.js](https://nodejs.org) 20.19+ ou 22.12+ (exigência do Vite 7) e npm.

```bash
git clone https://github.com/rafa-coelho/rmq-simulator.git
cd rmq-simulator
npm install
npm run dev
```

Abra `http://localhost:5173` e comece a arrastar.

Outros scripts:

```bash
npm run build     # checagem de tipos (tsc -b) + build de produção
npm run preview   # serve o build de produção localmente
npm run lint      # ESLint
```

### Stack

React 19 · TypeScript 5.9 · Vite 7 · Zustand 5 · Tailwind CSS 4 · react-router-dom 7 · i18next · lucide-react

## Roadmap

Lista honesta — nada disso existe ainda:

- **Dead Letter Exchanges (DLX)** — hoje, mensagens rejeitadas e unroutable simplesmente morrem; elas merecem uma vida após a morte.
- **Aplicação de TTL e max-length** — o modelo de dados das filas já carrega os campos `messageTtl` e `maxLength`, mas o motor ainda não os aplica.
- **URLs compartilháveis** — codificar a topologia no link para compartilhar um diagrama sem ficar passando arquivo JSON adiante.
- **Headers com `x-match: any`** — a exchange de headers hoje implementa apenas a semântica `all`.

Sugestões e PRs são bem-vindos — abra uma [issue](https://github.com/rafa-coelho/rmq-simulator/issues).

## Contribuindo com traduções

Adicionar um idioma é coisa de um arquivo só: copie `src/i18n/locales/en.json`, traduza, registre o locale em `src/i18n/index.ts` e abra um PR.

## Licença

MIT. Aprenda à vontade, quebre à vontade.
