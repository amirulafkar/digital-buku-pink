/** Shared styles for the R1 record forms (kept small and in the app's existing tokens). */
export const FORM_STYLES = `
  fieldset { border: 0; padding: 0; margin: 0; min-width: 0; display: grid; gap: .5rem; }
  .panel { padding: 1.25rem; border: 1px solid var(--card-edge); border-radius: var(--r-3); background: var(--surface); box-shadow: var(--neu-raised); display: grid; gap: .9rem; }
  h2 { margin: 0; font-family: var(--font-head); font-size: 1.2rem; }
  h3 { margin: .5rem 0 0; font-size: 1rem; }
  .row { display: grid; gap: .25rem .9rem; grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr)); align-items: start; }
  .row mat-form-field { width: 100%; }
  .wide { grid-column: 1 / -1; }
  .facts { display: flex; flex-wrap: wrap; gap: .5rem 1.25rem; margin: 0; color: var(--muted); }
  .facts b { color: var(--text); }
  .acts { display: flex; gap: .5rem; flex-wrap: wrap; align-items: center; }
  .acts button { min-height: 44px; }
  button i { margin-right: .35rem; }
  .msg { min-height: 1.4rem; margin: 0; font-weight: 600; }
  .msg.bad { color: var(--danger-ink); }
  .flag { color: var(--danger-ink); font-weight: 700; }
  .muted { color: var(--muted); margin: 0; }
  table { width: 100%; border-collapse: collapse; font-size: .92rem; }
  th, td { text-align: left; padding: .45rem .5rem; border-bottom: 1px solid var(--line); vertical-align: top; }
  th { color: var(--muted); font-weight: 600; }
  .scroll { overflow-x: auto; }
  .list { list-style: none; margin: 0; padding: 0; display: grid; gap: .5rem; }
  .item { border: 1px solid var(--line); border-radius: var(--r-2); padding: .75rem; display: grid; gap: .5rem; }
  .checks { display: grid; gap: .25rem; grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr)); }
  .checks label { display: flex; gap: .5rem; align-items: center; min-height: 36px; }
  .chip { display: inline-block; padding: .15rem .6rem; border-radius: 999px; font-weight: 700; border: 1px solid var(--line); }
  .c-red { background: #d32f2f; color: #fff; } .c-yellow { background: #fbc02d; color: #1a1a1a; }
  .c-green { background: #2e7d32; color: #fff; } .c-white { background: #fff; color: #1a1a1a; }
`;
