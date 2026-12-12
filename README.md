# MermaidLab 0.1.0

Independent browser laboratory for scientific visualization, developed on
Steen2023 and hosted on Mahakea-mini. No MediaWiki or SimpleMermaid
modifications, npm installation, or build step required.

Developed on December 11, 2026, to evaluate Mermaid releases independently
of production installations and investigate new visualization capabilities
relevant to scientific and mathematical modeling.

## Run

Serve this directory over HTTP(S), e.g.
`python3 -m http.server 8765 --bind 127.0.0.1`.

On Mahakea use https://mahakea-mini.local/mermaidlab/.

Select an example, edit its source if desired, choose a theme, then
Render comparison. Run gallery tests all upstream candidates sequentially,
with three engines running in parallel.

Export report saves JSON including sources, errors, structured warnings,
timing, browser identification and pinned versions. Save SVG exports the
last successful rendering per engine. Upload a revised MediaWiki gallery
using Load gallery.

The gallery is derived from the December 11 visualization repertoire,
with the three successful whitespace-minimized replacements. The five
independent scientific renderers are excluded from upstream tests.
Six optional source examples are experimental, not known-good regressions;
ZenUML requires a separate registration in older engines and is not
ported to the tested v13 beta.

Source headings label candidates. NBSP normalization is opt-in; default
preserves these characters for diagnosis.

A successful SVG render does not establish geometric or semantic fidelity.

## Architecture

`laboratory.js` coordinates independent iframe contexts with versioned,
request-ID messages; `renderer.js` loads each engine lazily and uses
initialize, render and optional bindFunctions like SimpleMermaid.

It reports loading, initialization, rendering, insertion, binding and
transport errors separately. Timeout recreates the affected frame.

The frames isolate library state, not security privileges: run trusted
diagram sources only on this local lab. Strict engine security mode is
requested. No optional plugins are registered.

The three currently configured engine versions are:

- 11.17.2
- 12.4.1
- 13.0.0-beta.6

The initial comparison used 13.0.0-beta.5.

Engine versions are declared in `laboratory.js`, `renderer.js` and
the report table in `index.html`. Update all three when changing
the comparison engines.

All engines use the jsDelivr ESM distribution path; actual imports
and lazy chunks require network access in the visiting browser.

Structured warning objects returned by the engine are preserved in
the exported JSON report. Earlier implementations converted warnings
into strings, losing the diagnostic contents of Mermaid 13 warnings.

Mermaid 13 remains experimental and is not a production recommendation.
See https://mermaid.js.org/intro/v13-alpha.html.

## Initial compatibility results

Live Safari testing on December 11, 2026, evaluated 36 native Mermaid
examples across three pinned releases.

| Engine | Established examples | All native examples |
|---|---:|---:|
| 11.17.2 | 30/30 | 32/36 |
| 12.4.1 | 30/30 | 34/36 |
| 13.0.0-beta.5 | 30/30 | 35/36 |

All examples successfully rendered by Mermaid 11 also rendered
successfully in the tested Mermaid 12 and Mermaid 13 beta.5 releases.

Mermaid 12 added successful rendering of use case and Agentflow examples.
Mermaid 13 additionally rendered the experimental JSON example.

The ZenUML example failed in all three tested configurations.

These figures measure rendering success, not necessarily correct
interpretation of the requested layout or diagram semantics.

A complete gallery comparison has not yet been repeated with beta.6.

## Explicit grid positioning

Explicit node positioning is particularly important for scientific
visualization because spatial coordinates may encode theoretical
information independently of graph connectivity.

The following example represents a two-dimensional binary state space:

```mermaid
---
config:
  layout: grid
---
flowchart TB
  A["(0,0)"]@{ row: 2, column: 1 }
  B["(1,0)"]@{ row: 2, column: 2 }
  C["(0,1)"]@{ row: 1, column: 1 }
  D["(1,1)"]@{ row: 1, column: 2 }
  A --- B
  A --- C
  B --- D
  C --- D
```

The intended geometry is a rectangle, with (0,1) at the upper left
and (1,0) at the lower right.

| Engine | Geometry | Warning |
|---|---|---|
| 11.17.2 | Automatic layered layout | None |
| 12.4.1 | Correct rectangular grid | None |
| 13.0.0-beta.5 | Correct rectangular grid | None |
| 13.0.0-beta.6 | Automatic layered layout | GRID_NOT_INSTALLED |

All four configurations produce a valid SVG. Only Mermaid 12.4.1
and beta.5 preserve the explicitly authored geometry in the
tested environments.

The beta.6 behavior was reproduced independently in MermaidLab
and in the SimpleMermaid MediaWiki extension.

Improved structured warning capture revealed the cause:

```json
{
  "code": "GRID_NOT_INSTALLED",
  "message": "Layout \"grid\" needs @mermaid-js/layout-grid, which is not registered; using the built-in layered engine."
}
```

This identifies a missing component registration in the tested
environment, rather than demonstrating a defect in the grid
layout algorithm itself.

The Mermaid 13 architecture is still evolving. Optional component
registration and beta-specific integration work are deferred until
the architecture stabilizes.

## Scientific visualization implications

The distinction between topological and geometric fidelity is
fundamental to scientific modeling.

Automatic graph layouts preserve relationships between nodes.
Explicit grid positioning additionally allows the positions themselves
to carry meaning.

Native grid layouts provide a useful mechanism for representing
discrete state spaces and regulatory trajectories. Continuous
trajectories, quantitative distances, multidimensional projections,
vector fields and viable regions remain candidates for specialized
scientific renderers.

Mermaid 13's native JSON rendering also provides a descriptive
visualization mechanism for structured model parameters.

Its emerging modular architecture may eventually support independently
maintained scientific rendering components, selectively assembled
rendering environments and locally archived distributions.

## Timing and diagnostics

Timing excludes initial module import and initialization, includes
render and lazy chunk loads, and is not a controlled benchmark.

Repeat tests for warm comparisons. Light/dark runs are separate
and each report replaces the previous one; export before starting
another run.

A CDN failure is an infrastructure result, not evidence of
unsupported syntax.

Inspect rendered geometry and structured warnings as well as the
success or failure indicator.

## Related SimpleMermaid development

MermaidLab testing motivated a configurable Mermaid engine URL
in the SimpleMermaid MediaWiki extension.

Upstream contribution:
https://github.com/jmnote/SimpleMermaid/pull/7

The configuration mechanism was independently tested and integrated
into the scientific extension branch:

- Upstream functional contribution: 929bf21
- Scientific branch integration: 3f8ed01
- Scientific release: scientific-v0.2.1

Both MediaWiki installations successfully passed ordinary and
custom scientific diagram tests with Mermaid 12.4.1.

The current deployment strategy is:

| Environment | Engine |
|---|---|
| Cortona production MediaWiki | 12.4.1 |
| Mahakea experimental MediaWiki | 13.0.0-beta.5 |
| MermaidLab | 11.17.2, 12.4.1, 13.0.0-beta.6 |

MermaidLab remains independent of SimpleMermaid and can test
new engine releases without modifying either MediaWiki installation.

## Deploy from Steen2023

From ~/software/MermaidLab:

```sh
rsync ./ m:/data/wikis/mermaidlab/ -avzn --exclude='.git/' --exclude='.DS_Store'

rsync ./ m:/data/wikis/mermaidlab/ -avz --exclude='.git/' --exclude='.DS_Store'
```

Keep the local Git repository authoritative. No deletion or root
access required. Commit after live testing. Do not place Git
metadata in the served directory.

The eventual local distribution archive must include dynamically
loaded chunks, licenses and checksums; pinning CDN versions alone
is not offline reproducibility.

## Validation status

- JavaScript syntax checks passed.
- Gallery extraction tests passed.
- Live Safari rendering on Mahakea verified.
- Independent rendering-frame orchestration verified.
- All 108 initial batch comparisons completed.
- JSON report export verified.
- Structured warning preservation verified.
- Explicit grid geometry visually inspected.
- Beta.6 missing grid registration independently reproduced.

SVG export, dedicated dark-theme regression testing, additional
browsers and controlled warm-cache performance comparisons
remain to be systematically verified.

Known interface limitations include residual Mermaid error graphics
after unsuccessful renders and excessive whitespace in some
comparison panels.

## Future work

### Laboratory infrastructure

- Clear residual error graphics between rendering operations.
- Improve diagram zooming and adaptive panel sizing.
- Make engine selection configurable without editing three files.
- Preserve and compare complete structured diagnostic information.
- Add visual regression captures.
- Develop controlled performance benchmarks.
- Archive complete local engine distributions.
- Investigate optional component registration after Mermaid 13 stabilizes.

### Scientific visualization

- Independent scientific renderer integration.
- Phase-space navigation.
- Hypercube projections.
- General Jacobian ellipsoids.
- Attentional simplices.
- Coupled dynamical systems.
- Animated radar diagrams.
- Linked and coordinated visualizations.

The long-term objective is a portable, independently maintainable
computational environment for exploring scientific models,
including multidimensional homeostatic regulatory spaces.
