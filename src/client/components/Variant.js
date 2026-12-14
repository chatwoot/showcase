import {
  computed,
  defineComponent,
  getCurrentInstance,
  h,
  inject,
  onBeforeUnmount,
  reactive,
} from 'vue';
import {
  componentSource,
  defaultsOf,
  describeProps,
  emitListeners,
} from '../componentMeta.js';
import { buildControls, placeholderState } from '../controls.js';
import { CONTEXT, STORY } from '../injectionKeys.js';
import { cardStyle } from '../layout.js';
import GeneratedPlayground from './GeneratedPlayground.js';

export default defineComponent({
  name: 'Variant',
  inheritAttrs: false,
  props: {
    title: { type: String, default: undefined },
    initState: { type: [Function, Object], default: undefined },
    component: { type: [Object, Function], default: undefined },
    controls: { type: Object, default: undefined },
    setupApp: { type: Function, default: undefined },
  },
  setup(props, { slots }) {
    const story = inject(STORY);
    const context = inject(CONTEXT);
    const properties = describeProps(props.component);
    const defaults = defaultsOf(properties);
    const state = reactive({});

    const initialState = () => ({
      ...defaultsOf(properties),
      ...(context.isAuto ? placeholderState(properties) : null),
      ...(typeof props.initState === 'function'
        ? props.initState()
        : props.initState),
    });
    Object.assign(state, initialState());

    const entry = {
      get title() {
        return props.title;
      },
      state,
      controls: () => buildControls(state, properties, props.controls),
      source: () =>
        props.component && !slots.default
          ? componentSource(props.component, state, defaults)
          : '',
      reset() {
        Object.keys(state).forEach(key => delete state[key]);
        Object.assign(state, initialState());
      },
    };
    story.entries.push(entry);
    onBeforeUnmount(() => {
      story.entries.splice(story.entries.indexOf(entry), 1);
    });

    const id = computed(() => story.ids.value.get(entry));
    const isSelected = computed(() => story.selectedId.value === id.value);
    const isSolo = computed(() => story.mode.value === 'solo');
    const listeners = emitListeners(props.component, state);

    props.setupApp?.({
      app: getCurrentInstance().appContext.app,
      story: { id: context.storyId },
      variant: { title: props.title },
    });

    function renderContent() {
      const { component } = props;
      if (slots.default) return slots.default({ state });
      if (!component) return null;
      if (!context.isAuto) return h(component, { ...state, ...listeners });
      return h(GeneratedPlayground, {
        component,
        properties,
        state,
        listeners,
      });
    }

    return () => {
      if (isSolo.value && !isSelected.value) return null;
      return h(
        'showcase-variant',
        {
          'variant-id': id.value,
          label: props.title ?? id.value,
          selected: isSelected.value ? '' : undefined,
          solo: isSolo.value ? '' : undefined,
          padded: props.component && !slots.default ? '' : undefined,
          style: isSolo.value ? undefined : cardStyle(story.layout.value),
        },
        renderContent()
      );
    };
  },
});
