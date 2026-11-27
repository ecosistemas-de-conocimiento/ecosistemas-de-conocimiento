<script lang="ts">
  /**
   * Which ecosistema am I in — and, if I belong to several, switch.
   *
   * 🔴 IT LIVES IN THE PRIMARY NAV BAR, ON EVERY PAGE. The selection is
   * app-wide: the library, the graph, the review queue and the chat all read
   * it (`eco_selected`). It used to sit at the top of the chat's sidebar, so
   * outside the chat nobody could see or change it, and `/biblioteca/995`
   * answered "No encontramos esta publicación" for a document `/revision` had
   * just listed under another ecosistema (dev, 2026-11-26).
   *
   * One membership ⇒ a plain label, never a chooser with one option. Several ⇒
   * a button with a listbox. `ecosystemPickerView` decides which; the hint of
   * the "none"/"unavailable" states goes in `title` (UX backlog #33: no
   * explainer lines).
   *
   * The safety behaviour lives elsewhere and is untouched: the selection is
   * re-validated server-side against real memberships (`$lib/server/ecosystem`,
   * `resolveEcosystemSelection`), switching blanks ecosistema-scoped state
   * before new data lands (`app.switchEcosystem`), and an unreadable list shows
   * `No disponible` rather than claiming zero memberships.
   */
  import { invalidate } from '$app/navigation';
  import { app } from '$lib/stores/app.svelte';
  import { ECOSYSTEM_DEPENDENCY, ecosystemPickerView } from '$lib/ecosystems';

  let open = $state(false);

  const current = $derived(app.ecosystem);
  const name = $derived(current?.name ?? '');
  const view = $derived(
    ecosystemPickerView({
      ready: app.ecosystemsReady,
      unavailable: app.ecosystemsUnavailable,
      current,
      count: app.ecosystems.length,
    }),
  );

  async function choose(id: string) {
    open = false;
    if (id === app.ecosystemId) return;
    // Re-run server loads scoped to the selection (e.g. `/revision`).
    if (await app.switchEcosystem(id)) await invalidate(ECOSYSTEM_DEPENDENCY);
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === 'Escape') open = false;
  }}
  onclick={(e) => {
    if (open && !(e.target as HTMLElement)?.closest?.('[data-ecosystem-picker]')) open = false;
  }}
/>

<div class="picker" data-ecosystem-picker>
  <span class="label" id="eco-picker-label">Ecosistema</span>

  {#if view.interactive}
    <button
      type="button"
      class="value chooser"
      onclick={() => (open = !open)}
      disabled={app.switchingEcosystem}
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-labelledby="eco-picker-label"
      title={name}
      data-testid="ecosystem-chooser"
    >
      <span class="name">{view.value}</span>
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M6 9l6 6 6-6" />
      </svg>
    </button>

    {#if open}
      <ul class="menu" role="listbox" aria-label="Elige un ecosistema">
        {#each app.ecosystems as eco (eco.id)}
          {@const isCurrent = eco.id === app.ecosystemId}
          <li>
            <button
              type="button"
              class="option"
              class:current={isCurrent}
              role="option"
              aria-selected={isCurrent}
              onclick={() => choose(eco.id)}
            >
              <span class="check">{isCurrent ? '✓' : ''}</span>
              <span class="name">{eco.name}</span>
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  {:else}
    <!-- 🔴 NOT A DISABLED DROPDOWN: a label showing a value, nothing to press. -->
    <div
      class="value"
      class:muted={view.mode !== 'single'}
      aria-labelledby="eco-picker-label"
      title={view.mode === 'single' ? name : view.hint || view.value}
    >
      <span class="name">{view.value}</span>
    </div>
  {/if}

  {#if app.switchingEcosystem}
    <span class="sr-only" role="status">Cambiando de ecosistema…</span>
  {/if}
</div>

<style>
  .picker {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.45rem;
    min-width: 0;
    padding: 0 0.5rem;
  }
  .label {
    flex: none;
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--edc-color-ink-soft);
  }
  .value {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    min-width: 0;
    max-width: 16rem;
    color: var(--edc-color-ink);
    font-family: var(--edc-font-display);
    font-size: 0.95rem;
    font-weight: 700;
  }
  .value.muted {
    color: var(--edc-color-ink-soft);
    font-weight: 400;
  }
  .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .chooser {
    min-height: 2.25rem;
    padding: 0.3rem 0.55rem;
    border: 1px solid var(--edc-color-line);
    border-radius: var(--edc-radius-1);
    background: var(--edc-color-surface-soft);
    cursor: pointer;
    text-align: left;
  }
  .chooser:hover:not(:disabled) {
    background: var(--edc-color-surface-accent);
  }
  .chooser:focus-visible {
    outline: 2px solid var(--edc-color-brand-outline);
    outline-offset: 1px;
  }
  .chooser:disabled {
    opacity: 0.6;
    cursor: default;
  }
  .menu {
    position: absolute;
    z-index: 30;
    top: calc(100% + 0.25rem);
    right: 0.5rem;
    min-width: 14rem;
    max-width: 20rem;
    max-height: 16rem;
    overflow-y: auto;
    margin: 0;
    padding: 0.25rem 0;
    list-style: none;
    border: 1px solid var(--edc-color-line);
    border-radius: var(--edc-radius-2);
    background: var(--edc-color-surface);
    box-shadow: 0 8px 24px color-mix(in srgb, var(--edc-color-ink) 18%, transparent);
  }
  .option {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    width: 100%;
    padding: 0.4rem 0.65rem;
    border: 0;
    background: none;
    color: var(--edc-color-ink-soft);
    font-size: 0.9rem;
    text-align: left;
    cursor: pointer;
  }
  .option:hover {
    background: var(--edc-color-surface-soft);
    color: var(--edc-color-ink);
  }
  .option.current {
    background: var(--edc-color-surface-accent);
    color: var(--edc-color-ink);
  }
  .check {
    width: 0.75rem;
    flex: none;
    text-align: center;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  /* Phone: the value keeps the room; the word "Ecosistema" goes. */
  @media (max-width: 40rem) {
    .label {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
    }
    .value {
      max-width: 9rem;
    }
  }
</style>
