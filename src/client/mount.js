import { createApp, defineComponent, h, reactive } from 'vue';
import Story from './components/Story.js';
import Variant from './components/Variant.js';
import { CONTEXT } from './injectionKeys.js';
import { PLAYGROUND_TITLE } from '../shared/variants.js';

function playgroundStory(component) {
  return defineComponent({
    name: 'PlaygroundStory',
    render: () =>
      h(Story, null, () => h(Variant, { title: PLAYGROUND_TITLE, component })),
  });
}

export function mount({ module, element, context }) {
  const app = createApp(
    context.isAuto ? playgroundStory(module.default) : module.default
  );
  const controller = {};
  const globals = reactive({ ...context.globals.get() });
  const stopGlobals = context.globals.subscribe(next => {
    Object.assign(globals, next);
  });

  app.provide(CONTEXT, { ...context, controller });
  app.component('Story', Story);
  app.component('Variant', Variant);
  app.config.errorHandler = context.reportError;
  context.setup.setupVue3?.({
    app,
    story: { id: context.storyId },
    variant: null,
    globals,
  });
  app.mount(element);

  return {
    unmount() {
      stopGlobals();
      app.unmount();
    },
    setState(variantId, key, value) {
      controller.setState?.(variantId, key, value);
    },
    resetState(variantId) {
      controller.resetState?.(variantId);
    },
  };
}
