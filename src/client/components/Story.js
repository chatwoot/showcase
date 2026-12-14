import {
  computed,
  defineComponent,
  getCurrentInstance,
  h,
  inject,
  onBeforeUnmount,
  provide,
  shallowReactive,
  shallowRef,
  watchEffect,
} from 'vue';
import { IMPLICIT_VARIANT_TITLE, variantSlug } from '../../shared/variants.js';
import { toPlain } from '../bridge.js';
import { CONTEXT, STORY } from '../injectionKeys.js';
import { cardStyle, resolveMode, resolveSelectedId } from '../layout.js';

const IMPLICIT_VARIANT = {
  id: IMPLICIT_VARIANT_TITLE,
  title: IMPLICIT_VARIANT_TITLE,
};

function useStore(store) {
  const value = shallowRef(store.get());
  const stop = store.subscribe(next => {
    value.value = next;
  });
  onBeforeUnmount(stop);
  return value;
}

export default defineComponent({
  name: 'Story',
  inheritAttrs: false,
  props: {
    title: { type: String, default: undefined },
    layout: { type: Object, default: undefined },
    setupApp: { type: Function, default: undefined },
  },
  setup(props, { slots }) {
    const context = inject(CONTEXT);
    const view = useStore(context.view);
    const entries = shallowReactive([]);

    const layout = computed(() => ({
      ...context.config.defaultLayout,
      ...props.layout,
    }));
    const mode = computed(() => resolveMode(view.value.mode, layout.value));
    const ids = computed(() => {
      const taken = new Set();
      return new Map(
        entries.map((entry, index) => [
          entry,
          variantSlug(entry.title, index, taken),
        ])
      );
    });
    const selectedId = computed(() =>
      resolveSelectedId(
        context.isImplicit ? [IMPLICIT_VARIANT.id] : [...ids.value.values()],
        view.value.variantId,
        mode.value
      )
    );

    const findEntry = variantId =>
      entries.find(entry => ids.value.get(entry) === variantId);
    context.controller.setState = (variantId, key, value) => {
      const entry = findEntry(variantId);
      if (entry) entry.state[key] = value;
    };
    context.controller.resetState = variantId => findEntry(variantId)?.reset();

    provide(STORY, { entries, ids, layout, mode, selectedId });
    props.setupApp?.({
      app: getCurrentInstance().appContext.app,
      story: { id: context.storyId },
      variant: null,
    });

    watchEffect(
      () => {
        const variants = entries.map(entry => ({
          id: ids.value.get(entry),
          title: entry.title ?? ids.value.get(entry),
          controls: entry.controls(),
          state: toPlain(entry.state),
          source: entry.source(),
        }));
        const implicit = { ...IMPLICIT_VARIANT, controls: [], state: {} };
        context.reportStory({
          mode: mode.value,
          selectedId: selectedId.value,
          variants: context.isImplicit ? [implicit] : variants,
        });
      },
      { flush: 'post' }
    );

    function renderImplicitVariant() {
      const isSolo = mode.value === 'solo';
      return h(
        'showcase-variant',
        {
          'variant-id': IMPLICIT_VARIANT.id,
          label: props.title?.split('/').pop().trim(),
          selected: selectedId.value ? '' : undefined,
          solo: isSolo ? '' : undefined,
          style: isSolo ? undefined : cardStyle(layout.value),
        },
        slots.default?.()
      );
    }

    return () =>
      h(
        'showcase-story',
        { mode: mode.value },
        context.isImplicit ? renderImplicitVariant() : slots.default?.()
      );
  },
});
