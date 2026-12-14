<script setup>
import { computed, ref, watch } from 'vue';
import BaseIcon from './BaseIcon.vue';

const props = defineProps({
  control: { type: Object, required: true },
  value: { type: null, default: undefined },
});

const emit = defineEmits(['change']);

const MAX_SEGMENTS = 4;
const MAX_SEGMENT_CHARACTERS = 26;
const INPUT_CLASS =
  'w-full rounded-lg border border-transparent bg-raised px-2.5 py-1.5 text-ui text-ink transition-colors placeholder:text-ink-3 hover:border-line-strong focus:border-accent focus:bg-surface focus:outline-none';

function toText(value) {
  if (props.control.type === 'json') {
    return value === undefined ? '' : JSON.stringify(value, null, 2);
  }
  return value ?? '';
}

const draft = ref(toText(props.value));
const isEditing = ref(false);
const isInvalid = ref(false);

const isSegmented = computed(() => {
  const options = props.control.options ?? [];
  return (
    options.length <= MAX_SEGMENTS &&
    options.join('').length <= MAX_SEGMENT_CHARACTERS
  );
});

const isUnset = computed(
  () => props.value === null || props.value === undefined
);

function onText(event) {
  draft.value = event.target.value;
  emit('change', draft.value);
}

function onNumber(event) {
  draft.value = event.target.value;
  emit('change', draft.value === '' ? undefined : Number(draft.value));
}

function onJson(event) {
  draft.value = event.target.value;
  try {
    emit('change', JSON.parse(draft.value));
    isInvalid.value = false;
  } catch {
    isInvalid.value = true;
  }
}

function onBlur() {
  isEditing.value = false;
  isInvalid.value = false;
  draft.value = toText(props.value);
}

watch(
  () => props.value,
  value => {
    if (!isEditing.value) draft.value = toText(value);
  }
);
</script>

<template>
  <div
    class="grid grid-cols-[7rem_minmax(0,1fr)] items-start gap-3 px-3.5 py-1.5"
  >
    <label
      class="truncate pt-2 font-mono text-xs text-ink-2"
      :for="`control-${control.key}`"
      :title="control.declared.join(' | ')"
    >
      <span>{{ control.key }}</span>
      <template v-if="control.required">
        <span class="text-danger" title="Required">*</span>
      </template>
    </label>

    <button
      v-if="control.type === 'boolean'"
      :id="`control-${control.key}`"
      type="button"
      role="switch"
      class="relative mt-1.5 h-5 w-9 rounded-full transition-colors"
      :class="value ? 'bg-accent' : 'bg-line-strong'"
      :aria-checked="Boolean(value)"
      @click="emit('change', !value)"
    >
      <span
        class="absolute top-0.5 size-4 rounded-full bg-on-accent shadow-xs transition-[inset-inline-start]"
        :class="value ? 'start-4.5' : 'start-0.5'"
      />
    </button>

    <div
      v-else-if="control.type === 'select' && isSegmented"
      role="radiogroup"
      class="flex w-fit max-w-full flex-wrap rounded-lg bg-raised p-0.5"
      :aria-label="control.key"
    >
      <button
        v-for="option in control.options"
        :key="option"
        type="button"
        role="radio"
        class="h-7 rounded-md px-2.5 text-xs transition-colors"
        :class="
          value === option
            ? 'bg-surface font-medium text-ink shadow-xs'
            : 'text-ink-2 hover:text-ink'
        "
        :aria-checked="value === option"
        @click="emit('change', option)"
      >
        {{ option }}
      </button>
    </div>

    <div v-else-if="control.type === 'select'" class="relative">
      <select
        :id="`control-${control.key}`"
        class="appearance-none pe-8"
        :class="INPUT_CLASS"
        :value="isUnset ? '' : value"
        @change="emit('change', $event.target.value)"
      >
        <option v-if="isUnset" value="" disabled>Not set</option>
        <option v-for="option in control.options" :key="option" :value="option">
          {{ option }}
        </option>
      </select>
      <BaseIcon
        name="chevron"
        class="pointer-events-none absolute end-2.5 top-2.5 size-3.5 rotate-90 text-ink-3"
      />
    </div>

    <input
      v-else-if="control.type === 'number'"
      :id="`control-${control.key}`"
      type="number"
      :class="INPUT_CLASS"
      :value="draft"
      @focus="isEditing = true"
      @blur="onBlur"
      @input="onNumber"
    />

    <div v-else-if="control.type === 'json'">
      <textarea
        :id="`control-${control.key}`"
        rows="4"
        spellcheck="false"
        class="font-mono text-xs"
        :class="[
          INPUT_CLASS,
          isInvalid ? 'border-danger focus:border-danger' : '',
        ]"
        :value="draft"
        :aria-invalid="isInvalid"
        @focus="isEditing = true"
        @blur="onBlur"
        @input="onJson"
      />
      <p v-if="isInvalid" class="mt-1 text-xs text-danger">
        Not valid JSON yet. The preview keeps the last valid value.
      </p>
    </div>

    <input
      v-else
      :id="`control-${control.key}`"
      type="text"
      autocomplete="off"
      spellcheck="false"
      :class="INPUT_CLASS"
      :value="draft"
      @focus="isEditing = true"
      @blur="onBlur"
      @input="onText"
    />
  </div>
</template>
