import {
  defineComponent,
  getCurrentInstance,
  h,
  nextTick,
  onErrorCaptured,
  onMounted,
  onUpdated,
  shallowRef,
  watch,
} from 'vue';
import { titleFromName } from '../../shared/slug.js';
import { componentName } from '../componentMeta.js';

function openerOf(instance) {
  if (!instance) return null;
  if (typeof instance.open === 'function') return () => instance.open();
  const holder = Object.keys(instance.$.exposed ?? {})
    .map(name => instance[name])
    .find(value => typeof value?.open === 'function');
  return holder ? () => holder.open() : null;
}

export default defineComponent({
  name: 'GeneratedPlayground',
  props: {
    component: { type: [Object, Function], required: true },
    properties: { type: Array, required: true },
    state: { type: Object, required: true },
    listeners: { type: Object, required: true },
  },
  setup(props) {
    const instance = getCurrentInstance();
    const failure = shallowRef(null);
    const target = shallowRef(null);
    const hasPlaceholder = shallowRef(false);
    let hasSettled = false;

    const frame = () => instance.proxy.$el.parentElement;
    const isFrameEmpty = () =>
      ![...frame().children].some(
        child => child.getBoundingClientRect().height > 0
      );

    onMounted(() => {
      hasSettled = true;
      nextTick(() => {
        if (failure.value || !isFrameEmpty()) return;
        const open = openerOf(target.value);
        if (!open) {
          hasPlaceholder.value = true;
          return;
        }
        open();
        frame().setAttribute('opened', '');
      });
    });
    onUpdated(() => {
      hasSettled = true;
    });
    onErrorCaptured(error => {
      if (hasSettled) return true;
      if (!failure.value) failure.value = error;
      return false;
    });
    watch(
      () => ({ ...props.state }),
      () => {
        hasSettled = false;
        failure.value = null;
      }
    );

    return () => {
      if (failure.value) {
        return h('showcase-notice', {
          detail: String(failure.value.message ?? failure.value),
          needs: props.properties
            .filter(property => property.required)
            .map(property => `${property.key}:${property.types.join('/')}`)
            .join(','),
        });
      }
      const name = componentName(props.component) ?? 'Content';
      return h(
        props.component,
        { ...props.state, ...props.listeners, ref: target },
        hasPlaceholder.value ? { default: () => titleFromName(name) } : null
      );
    };
  },
});
