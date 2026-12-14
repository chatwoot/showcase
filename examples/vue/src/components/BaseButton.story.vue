<script setup>
import BaseButton from './BaseButton.vue';
import { logEvent } from '@chatwoot/showcase/client';

const VARIANTS = ['solid', 'outline', 'ghost'];
const SIZES = ['Small', 'Medium', 'Large'];
</script>

<template>
  <Story title="Components/Button" :layout="{ type: 'grid', width: 360 }">
    <Variant title="Playground" :component="BaseButton" />

    <Variant title="Variants">
      <div class="flex flex-wrap gap-2 p-4.5">
        <BaseButton
          v-for="variant in VARIANTS"
          :key="variant"
          :label="variant"
          :variant="variant"
          @click="logEvent('click', variant)"
        />
      </div>
    </Variant>

    <Variant
      title="With state"
      :init-state="{ label: 'Delete', color: 'danger', disabled: false }"
      :controls="{ color: ['brand', 'danger'] }"
    >
      <template #default="{ state }">
        <div class="p-4 rtl:text-right">
          <BaseButton v-bind="state" />
        </div>
      </template>
    </Variant>

    <Variant v-for="size in SIZES" :key="size" :title="`Size ${size}`">
      <div class="p-4 rtl:text-right">
        <BaseButton :label="size" />
      </div>
    </Variant>
  </Story>
</template>

<docs lang="md">
# Button

Use a button for the **main action** in a view.

- `solid` for the primary action
- `outline` and `ghost` for secondary actions

```html
<BaseButton label="Save" variant="solid" />
```
</docs>
