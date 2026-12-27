import React from 'react';
import renderer, {act} from 'react-test-renderer';
import FlicksEntry from '../src/screens/home/components/FlicksEntry';

jest.mock('../src/components/tv', () => ({
  TVFocusable: (props: any) => require('react').createElement('MockButton', props),
}));
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => 'MockIcon');

it('lists Flicks as an experimental Home entry and opens only on press', () => {
  const onPress = jest.fn();
  let tree!: renderer.ReactTestRenderer;
  act(() => {tree = renderer.create(<FlicksEntry onPress={onPress} />);});
  const button = tree.root.findByType('MockButton' as any);
  expect(button.props.accessibilityLabel).toBe('Open Flicks, experimental');
  expect(JSON.stringify(tree.toJSON())).toContain('Experimental features');
  expect(JSON.stringify(tree.toJSON())).toContain('BETA');
  expect(onPress).not.toHaveBeenCalled();
  act(() => button.props.onPress());
  expect(onPress).toHaveBeenCalledTimes(1);
  act(() => tree.unmount());
});
