import { useEditor } from './EditorContext';

/**
 * Groups typing into one undo step per focus session (see `typingFrom` in reducer.ts).
 * Spread the returned handlers on a container of inputs.
 */
export function useEditSession() {
	const { dispatch } = useEditor();
	return {
		onFocus: () => dispatch({ type: 'startTyping' }),
		onBlur: () => dispatch({ type: 'stopTyping' }),
	};
}
