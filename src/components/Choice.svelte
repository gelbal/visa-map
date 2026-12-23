<!--
ABOUTME: One question with a few answers next to each other, of which exactly one is chosen.
ABOUTME: Plain radio buttons underneath, so arrow keys and screen readers work as they do in any form.
-->
<script lang="ts" generics="Value extends string">
  interface Option {
    value: Value;
    label: string;
  }

  interface Props {
    question: string;
    options: Option[];
    value: Value | undefined;
    /** Also when the reader presses the answer that is chosen already. Arrow keys count as a press too. */
    onchoose: (value: Value) => void;
  }

  let { question, options, value, onchoose }: Props = $props();

  const id = $props.id();
</script>

<fieldset>
  <legend>{question}</legend>
  <div>
    {#each options as option (option.value)}
      <label>
        <input
          type="radio"
          name={id}
          value={option.value}
          checked={option.value === value}
          onclick={() => onchoose(option.value)}
        />
        <span>{option.label}</span>
      </label>
    {/each}
  </div>
</fieldset>

<style>
  fieldset {
    min-width: 0;
    margin: 0 0 1.1rem;
    padding: 0;
    border: 0;
  }

  legend {
    padding: 0 0 0.35rem;
    font-weight: 700;
  }

  div {
    display: flex;
    flex-wrap: wrap;
    gap: 2px;
  }

  label {
    position: relative;
    flex: 0 1 auto;
  }

  input {
    position: absolute;
    inset: 0;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }

  span {
    display: block;
    padding: 0.75rem 0.7rem 0.6rem;
    background: var(--hover);
    font-size: 0.95rem;
    line-height: 1.2;
  }

  @media (hover: hover) {
    label:hover span {
      background: var(--line);
    }
  }

  input:checked + span {
    background: var(--ink);
    color: var(--paper);
    forced-color-adjust: none;
  }

  input:focus-visible + span {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
</style>
