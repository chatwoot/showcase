import { describe, expect, it } from 'vitest';
import {
  buildControls,
  optionsFromValidator,
  placeholderState,
} from '../controls.js';

describe('optionsFromValidator', () => {
  it('reads the allowed values from an inline list', () => {
    const validator = value => ['solid', 'outline', 'ghost'].includes(value);
    expect(optionsFromValidator(validator)).toEqual([
      'solid',
      'outline',
      'ghost',
    ]);
  });

  it('returns nothing when the values live in a constant', () => {
    const OPTIONS = ['a', 'b'];
    const validator = value => OPTIONS.includes(value);
    expect(optionsFromValidator(validator)).toBeNull();
  });
});

describe('buildControls', () => {
  it('picks a control from each value', () => {
    const controls = buildControls({
      label: 'Save',
      count: 2,
      disabled: false,
      items: ['a'],
      onClick: () => {},
    });

    expect(controls.map(control => [control.key, control.type])).toEqual([
      ['label', 'text'],
      ['count', 'number'],
      ['disabled', 'boolean'],
      ['items', 'json'],
    ]);
  });

  it('lists declared props that have no value yet, by their declared type', () => {
    const controls = buildControls({}, [
      { key: 'title', types: ['String'] },
      { key: 'open', types: ['Boolean'] },
      { key: 'onClose', types: ['Function'] },
      { key: 'anything', types: [] },
    ]);

    expect(controls.map(control => [control.key, control.type])).toEqual([
      ['title', 'text'],
      ['open', 'boolean'],
      ['anything', 'text'],
    ]);
  });

  it('offers a choice when a prop declares its options', () => {
    const [control] = buildControls({ variant: 'solid' }, [
      {
        key: 'variant',
        types: ['String'],
        options: ['solid', 'ghost'],
        required: true,
      },
    ]);

    expect(control).toMatchObject({
      key: 'variant',
      type: 'select',
      options: ['solid', 'ghost'],
      required: true,
    });
  });

  it('lets a story override the control', () => {
    const controls = buildControls({ color: 'blue', size: 'sm' }, [], {
      color: ['blue', 'ruby'],
      size: { type: 'select', options: ['sm', 'lg'] },
    });

    expect(controls).toMatchObject([
      { key: 'color', type: 'select', options: ['blue', 'ruby'] },
      { key: 'size', type: 'select', options: ['sm', 'lg'] },
    ]);
  });
});

describe('placeholderState', () => {
  it('gives each required prop a value of its declared type', () => {
    const state = placeholderState([
      { key: 'buttonLabel', types: ['String'], required: true },
      { key: 'count', types: ['Number'], required: true },
      { key: 'isOpen', types: ['Boolean'], required: true },
      { key: 'items', types: ['Array'], required: true },
      { key: 'contact', types: ['Object'], required: true },
    ]);

    expect(state).toEqual({
      buttonLabel: 'Button Label',
      count: 1,
      isOpen: false,
      items: [],
      contact: {},
    });
  });

  it('picks the first allowed value when a prop declares its options', () => {
    const state = placeholderState([
      {
        key: 'variant',
        types: ['String'],
        required: true,
        options: ['solid', 'ghost'],
      },
    ]);

    expect(state).toEqual({ variant: 'solid' });
  });

  it('gives a required callback a function', () => {
    const state = placeholderState([
      { key: 'onSend', types: ['Function'], required: true },
    ]);

    expect(state.onSend()).toBeUndefined();
  });

  it('uses the first declared type that it knows', () => {
    const state = placeholderState([
      { key: 'id', types: ['Number', 'String'], required: true },
    ]);

    expect(state).toEqual({ id: 1 });
  });

  it('leaves optional props, props with a default and untyped props alone', () => {
    const state = placeholderState([
      { key: 'title', types: ['String'], required: false },
      { key: 'size', types: ['Number'], required: true, defaultValue: 4 },
      { key: 'payload', types: [], required: true },
    ]);

    expect(state).toEqual({});
  });
});
