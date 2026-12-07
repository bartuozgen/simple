# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Analog and RF IC designers who already know Cadence Virtuoso and ADE. They use ohmbench for daily design work: long sessions drawing schematics, setting up simulations, and reading results. Eye comfort and information density matter more than first impressions.

## Product Purpose
ohmbench is a local, browser-based analog circuit workbench. It reads and writes xschem `.sch`/`.sym` files and simulates with ngspice. An AI assistant can edit the open schematic and the simulator setup.

## Positioning
A Cadence-style design flow (library > cell > view, a separate simulator view, familiar bindkeys) on open tools (xschem format, ngspice), with an assistant that edits the design in place.

## Operating Context
- Views per cell: schematic, symbol, testbench, simulator, layout. The left Library Manager picks lib > cell > view.
- The simulator view is ADE-like. It holds the testbench choice, analyses picked from forms (op, dc, ac, tran, noise, tf, pz, sens, disto, sp, pss, fft, fourier, parametric sweep, iip3), design variables, model lines, and outputs with specs and pass/fail.
- Hierarchical schematics. Descend into a block, Ctrl+E returns to the parent.
- Right-click a net or instance to probe it or to add it to the simulator outputs.
- Results show in a bottom dock: waveforms, run log, tool log.
- A local Node server on loopback serves the UI.

## Capabilities and Constraints
- Dark interface (confirmed requirement).
- Cadence bindkeys and the lib > cell > view structure stay as they are (confirmed requirement).
- No theme switcher: there is one look.
- Purple is not a binding brand color.

## Brand Commitments
Name: ohmbench. No logo or brand assets beyond the name.

## Evidence on Hand
Example designs in `examples/`: rc_lowpass, common_source, diff_pair, two_stage_ota, and the `rf_demo/` hierarchical RF receiver (LNA, mixer, oscillator, IF amplifier, flash ADC) at transistor level. No users, testimonials or benchmarks exist; do not invent them.

## Product Principles
- The circuit and its numbers are the content. Chrome recedes.
- Comfortable for hours: low glare, calm contrast, nothing that competes with waveforms.
- Familiar to Cadence users. Do not make them relearn keys or the library flow.
- No typing of SPICE syntax for common work. Forms and probes produce it.
